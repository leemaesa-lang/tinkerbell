import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import { PHONE_IDENTITY_CONSENT_VERSION } from "@shared/phoneIdentity";
import { TRPCError } from "@trpc/server";
import { eq, lt } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import {
  businessAccountMembers,
  businessAccounts,
  businessPhoneIdentities,
  businessPhoneIdentityAttempts,
  users,
} from "../../drizzle/schema";
import { getSessionCookieOptions } from "../../../server/_core/cookies";
import type { TrpcContext } from "../../../server/_core/context";
import { sdk } from "../../../server/_core/sdk";
import { publicProcedure, router } from "../../../server/_core/trpc";
import * as db from "../db";
import { writeAuditEvent } from "./audit";
import { getPhoneSignupPublicConfig, getPhoneSignupServerConfig, isPhoneSignupBizRequest } from "./phoneSignupConfig";
import { decidePhoneIdentityMember, defaultPhoneSignupBusinessAccount } from "./phoneSignupFlow";
import { fetchVerifiedPhoneIdentity } from "./phoneSignupProvider";
import { newPublicId } from "./security";
import {
  createIdentityAttemptNonce,
  createIdentityVerificationId,
  encryptPhoneIdentityField,
  getTrustedClientAddress,
  hmacPhoneIdentity,
  secureHexEqual,
} from "./phoneSignupSecurity";

const attemptInput = z.object({
  identityVerificationId: z.string().regex(/^tbm[a-f0-9]{32}$/),
  nonce: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
});
const prepareInput = z.object({ consentVersion: z.literal(PHONE_IDENTITY_CONSENT_VERSION) });
type MemberStatus = "new" | "existing";

const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const attemptLifetimeMs = 10 * 60 * 1000;
const maximumProviderFetches = 3;

function publicUnavailable(): never {
  throw new TRPCError({ code: "FORBIDDEN", message: "본인확인을 시작할 수 없습니다." });
}
const bizPhoneSignupProcedure = publicProcedure.use(({ ctx, next }) => {
  if (!isPhoneSignupBizRequest(ctx.req.headers.host, ctx.req.headers.origin)) {
    throw new TRPCError({ code: "NOT_FOUND", message: "요청한 API를 찾을 수 없습니다." });
  }
  return next();
});


async function requireDatabase() {
  const database = await db.getDb();
  if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "요청을 처리할 수 없습니다." });
  return database;
}

function disableCaching(ctx: Pick<TrpcContext, "res">) {
  ctx.res.setHeader("Cache-Control", "private, no-store, max-age=0");
  ctx.res.setHeader("Pragma", "no-cache");
}

function enforceRateLimit(
  req: { socket: { remoteAddress?: string }; headers: Record<string, unknown> },
  purpose: string,
  hashKey: string,
) {
  const socketAddress = getTrustedClientAddress(req.socket.remoteAddress, req.headers["x-real-ip"]);
  const userAgent = typeof req.headers["user-agent"] === "string" ? req.headers["user-agent"] : "unknown";
  const bucketKey = hmacPhoneIdentity("client-rate", `${purpose}\0${socketAddress}\0${userAgent}`, hashKey);
  const now = Date.now();
  const limit = purpose === "prepare" ? { count: 5, windowMs: 60 * 60 * 1000 } : { count: 10, windowMs: 10 * 60 * 1000 };
  const current = rateBuckets.get(bucketKey);
  if (!current || current.resetAt <= now) {
    rateBuckets.set(bucketKey, { count: 1, resetAt: now + limit.windowMs });
  } else if (current.count >= limit.count) {
    throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "잠시 후 다시 시도해 주세요." });
  } else {
    current.count += 1;
  }
  if (rateBuckets.size > 5_000) {
    for (const [key, value] of rateBuckets) if (value.resetAt <= now) rateBuckets.delete(key);
  }
}

function requireAttemptNonce(
  attempt: typeof businessPhoneIdentityAttempts.$inferSelect,
  nonce: string,
  hashKey: string,
) {
  const expected = hmacPhoneIdentity("nonce", nonce, hashKey);
  if (!secureHexEqual(attempt.nonceHmac, expected) ||
      attempt.consentVersion !== PHONE_IDENTITY_CONSENT_VERSION || !attempt.consentedAt) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "본인확인을 다시 시작해 주세요." });
  }
  if (attempt.expiresAt.getTime() <= Date.now()) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "본인확인 시간이 만료되었습니다. 다시 시작해 주세요." });
  }
}

async function loadUserById(database: Awaited<ReturnType<typeof db.getDb>>, userId: number) {
  if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "요청을 처리할 수 없습니다." });
  const rows = await database.select().from(users).where(eq(users.id, userId)).limit(1);
  return rows[0] ?? null;
}

async function issueAppSession(ctx: Pick<TrpcContext, "req" | "res">, user: typeof users.$inferSelect) {
  const token = await sdk.createSessionToken(user.openId, { name: user.name ?? "사업자", expiresInMs: ONE_YEAR_MS });
  ctx.res.cookie(COOKIE_NAME, token, { ...getSessionCookieOptions(ctx.req), maxAge: ONE_YEAR_MS });
  return token;
}

function isDuplicateEntryError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const value = error as { code?: unknown; errno?: unknown };
  return value.code === "ER_DUP_ENTRY" || value.errno === 1062;
}

async function createDefaultBusinessAccount(
  tx: Parameters<Parameters<NonNullable<Awaited<ReturnType<typeof db.getDb>>>["transaction"]>[0]>[0],
  user: typeof users.$inferSelect,
  phoneCiphertext: string,
  legalNameCiphertext: string,
) {
  const accountPublicId = newPublicId();
  await tx.insert(businessAccounts).values({
    publicId: accountPublicId,
    ...defaultPhoneSignupBusinessAccount(phoneCiphertext, legalNameCiphertext),
    createdByUserId: user.id,
  });
  const accounts = await tx.select().from(businessAccounts).where(eq(businessAccounts.publicId, accountPublicId)).limit(1);
  const account = accounts[0];
  if (!account) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "사업자 계정을 만들지 못했습니다." });
  await tx.insert(businessAccountMembers).values({ accountId: account.id, userId: user.id, role: "owner" });
  await writeAuditEvent(tx as never, user.id, account.id, null, "account.created", "business_account", accountPublicId, {
    source: "phone_signup",
  });
}

async function completeIdentity(
  database: NonNullable<Awaited<ReturnType<typeof db.getDb>>>,
  identityVerificationId: string,
  nonce: string,
  config: NonNullable<ReturnType<typeof getPhoneSignupServerConfig>>,
  identity: NonNullable<Awaited<ReturnType<typeof fetchVerifiedPhoneIdentity>>>,
) {
  const ciHmac = hmacPhoneIdentity("ci", identity.ci, config.hashKey);
  const diHmac = hmacPhoneIdentity("di", identity.di, config.hashKey);
  const phoneCiphertext = encryptPhoneIdentityField(identity.phoneNumber, config.encryptionKey);
  const legalNameCiphertext = encryptPhoneIdentityField(identity.legalName, config.encryptionKey);

  return database.transaction(async tx => {
    const attempts = await tx.select().from(businessPhoneIdentityAttempts)
      .where(eq(businessPhoneIdentityAttempts.identityVerificationId, identityVerificationId))
      .limit(1).for("update");
    const attempt = attempts[0];
    if (!attempt) throw new TRPCError({ code: "UNAUTHORIZED", message: "본인확인을 다시 시작해 주세요." });
    requireAttemptNonce(attempt, nonce, config.hashKey);
    if (attempt.status === "completed" && attempt.userId && attempt.memberStatus) {
      return { userId: attempt.userId, memberStatus: attempt.memberStatus as MemberStatus };
    }
    if (attempt.status !== "pending") {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "본인확인을 다시 시작해 주세요." });
    }

    const [ciMatches, diMatches] = await Promise.all([
      tx.select().from(businessPhoneIdentities).where(eq(businessPhoneIdentities.ciHmac, ciHmac)).limit(1),
      tx.select().from(businessPhoneIdentities).where(eq(businessPhoneIdentities.diHmac, diHmac)).limit(1),
    ]);
    const memberDecision = decidePhoneIdentityMember(ciMatches[0], diMatches[0]);
    if (memberDecision.kind === "conflict") {
      throw new TRPCError({ code: "CONFLICT", message: "본인확인 정보를 안전하게 연결할 수 없습니다. 고객센터에 문의해 주세요." });
    }

    let user: typeof users.$inferSelect;
    let memberStatus: MemberStatus;
    if (memberDecision.kind === "existing") {
      const matchedUsers = await tx.select().from(users).where(eq(users.id, memberDecision.userId)).limit(1);
      const matchedUser = matchedUsers[0];
      if (!matchedUser) throw new TRPCError({ code: "UNAUTHORIZED", message: "계정을 확인할 수 없습니다." });
      user = matchedUser;
      memberStatus = "existing";
      await tx.update(businessPhoneIdentities).set({
        phoneCiphertext,
        legalNameCiphertext,
        verifiedAt: new Date(),
      }).where(eq(businessPhoneIdentities.userId, user.id));

      const memberships = await tx.select({ accountId: businessAccountMembers.accountId })
        .from(businessAccountMembers).where(eq(businessAccountMembers.userId, user.id)).limit(1);
      if (memberships.length === 0) {
        await createDefaultBusinessAccount(tx, user, phoneCiphertext, legalNameCiphertext);
        memberStatus = "new";
      }
    } else {
      const openId = `phone_${ciHmac.slice(0, 48)}`;
      const priorUsers = await tx.select().from(users).where(eq(users.openId, openId)).limit(1);
      const priorUser = priorUsers[0];
      const now = new Date();
      if (priorUser) {
        user = priorUser;
        await tx.update(users).set({ lastSignedIn: now, name: user.name || "사업자" }).where(eq(users.id, user.id));
      } else {
        await tx.insert(users).values({
          openId,
          name: "사업자",
          email: null,
          loginMethod: "phone-kcp",
          role: "user",
          lastSignedIn: now,
        });
        const createdUsers = await tx.select().from(users).where(eq(users.openId, openId)).limit(1);
        const createdUser = createdUsers[0];
        if (!createdUser) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "가입을 완료하지 못했습니다." });
        user = createdUser;
      }

      const memberships = await tx.select({ accountId: businessAccountMembers.accountId })
        .from(businessAccountMembers).where(eq(businessAccountMembers.userId, user.id)).limit(1);
      if (memberships.length === 0) {
        await createDefaultBusinessAccount(tx, user, phoneCiphertext, legalNameCiphertext);
      }
      memberStatus = priorUser && memberships.length > 0 ? "existing" : "new";
      await tx.insert(businessPhoneIdentities).values({
        userId: user.id,
        ciHmac,
        diHmac,
        phoneCiphertext,
        legalNameCiphertext,
        verifiedAt: now,
      });
    }

    await tx.update(businessPhoneIdentityAttempts).set({
      status: "completed",
      userId: user.id,
      memberStatus,
      ciHmac: null,
      diHmac: null,
      phoneCiphertext: null,
      legalNameCiphertext: null,
    }).where(eq(businessPhoneIdentityAttempts.identityVerificationId, identityVerificationId));
    return { userId: user.id, memberStatus };
  });
}

async function attachConcurrentIdentity(
  database: NonNullable<Awaited<ReturnType<typeof db.getDb>>>,
  identityVerificationId: string,
  nonce: string,
  config: NonNullable<ReturnType<typeof getPhoneSignupServerConfig>>,
  identity: NonNullable<Awaited<ReturnType<typeof fetchVerifiedPhoneIdentity>>>,
) {
  const ciHmac = hmacPhoneIdentity("ci", identity.ci, config.hashKey);
  const diHmac = hmacPhoneIdentity("di", identity.di, config.hashKey);
  return database.transaction(async tx => {
    const attempts = await tx.select().from(businessPhoneIdentityAttempts)
      .where(eq(businessPhoneIdentityAttempts.identityVerificationId, identityVerificationId))
      .limit(1).for("update");
    const attempt = attempts[0];
    if (!attempt) throw new TRPCError({ code: "UNAUTHORIZED", message: "본인확인을 다시 시작해 주세요." });
    requireAttemptNonce(attempt, nonce, config.hashKey);
    if (attempt.status === "completed" && attempt.userId && attempt.memberStatus) {
      return { userId: attempt.userId, memberStatus: attempt.memberStatus as MemberStatus };
    }
    const [ciMatches, diMatches] = await Promise.all([
      tx.select().from(businessPhoneIdentities).where(eq(businessPhoneIdentities.ciHmac, ciHmac)).limit(1),
      tx.select().from(businessPhoneIdentities).where(eq(businessPhoneIdentities.diHmac, diHmac)).limit(1),
    ]);
    const decision = decidePhoneIdentityMember(ciMatches[0], diMatches[0]);
    if (decision.kind !== "existing") throw new TRPCError({ code: "CONFLICT", message: "본인확인 정보를 안전하게 연결할 수 없습니다." });
    const usersFound = await tx.select().from(users).where(eq(users.id, decision.userId)).limit(1);
    if (!usersFound[0]) throw new TRPCError({ code: "UNAUTHORIZED", message: "계정을 확인할 수 없습니다." });
    await tx.update(businessPhoneIdentityAttempts).set({
      status: "completed",
      userId: decision.userId,
      memberStatus: "existing",
      ciHmac: null,
      diHmac: null,
      phoneCiphertext: null,
      legalNameCiphertext: null,
    }).where(eq(businessPhoneIdentityAttempts.identityVerificationId, identityVerificationId));
    return { userId: decision.userId, memberStatus: "existing" as const };
  });
}

export const phoneSignupRouter = router({
  config: bizPhoneSignupProcedure.query(({ ctx }) => {
    disableCaching(ctx);
    return getPhoneSignupPublicConfig();
  }),

  prepare: bizPhoneSignupProcedure.input(prepareInput).mutation(async ({ ctx, input }) => {
    disableCaching(ctx);
    const config = getPhoneSignupServerConfig();
    if (!config) publicUnavailable();
    enforceRateLimit(ctx.req, "prepare", config.hashKey);
    const database = await requireDatabase();
    const now = new Date();
    await database.delete(businessPhoneIdentityAttempts).where(
      lt(businessPhoneIdentityAttempts.expiresAt, new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)),
    );

    const identityVerificationId = createIdentityVerificationId();
    const nonce = createIdentityAttemptNonce();
    const expiresAt = new Date(now.getTime() + attemptLifetimeMs);
    await database.insert(businessPhoneIdentityAttempts).values({
      identityVerificationId,
      nonceHmac: hmacPhoneIdentity("nonce", nonce, config.hashKey),
      consentVersion: input.consentVersion,
      consentedAt: now,
      status: "pending",
      providerFetchCount: 0,
      expiresAt,
    });
    return {
      identityVerificationId,
      nonce,
      expiresAt: expiresAt.toISOString(),
      storeId: config.storeId,
      channelKey: config.channelKey,
    };
  }),

  verify: bizPhoneSignupProcedure.input(attemptInput).mutation(async ({ ctx, input }) => {
    disableCaching(ctx);
    const config = getPhoneSignupServerConfig();
    if (!config) publicUnavailable();
    enforceRateLimit(ctx.req, "verify", config.hashKey);
    const database = await requireDatabase();
    const preflight = await database.transaction(async tx => {
      const rows = await tx.select().from(businessPhoneIdentityAttempts)
        .where(eq(businessPhoneIdentityAttempts.identityVerificationId, input.identityVerificationId))
        .limit(1).for("update");
      const attempt = rows[0];
      if (!attempt) throw new TRPCError({ code: "UNAUTHORIZED", message: "본인확인을 다시 시작해 주세요." });
      requireAttemptNonce(attempt, input.nonce, config.hashKey);
      if (attempt.status === "completed" && attempt.userId && attempt.memberStatus) {
        return { state: "completed" as const, userId: attempt.userId, memberStatus: attempt.memberStatus as MemberStatus };
      }
      if (attempt.status !== "pending") {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "본인확인을 다시 시작해 주세요." });
      }
      if (attempt.providerFetchCount >= maximumProviderFetches) {
        throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "인증 결과 확인 횟수를 초과했습니다. 다시 시작해 주세요." });
      }
      await tx.update(businessPhoneIdentityAttempts)
        .set({ providerFetchCount: attempt.providerFetchCount + 1 })
        .where(eq(businessPhoneIdentityAttempts.identityVerificationId, input.identityVerificationId));
      return { state: "pending" as const };
    });

    if (preflight.state === "completed") {
      const user = await loadUserById(database, preflight.userId);
      if (!user) throw new TRPCError({ code: "UNAUTHORIZED", message: "계정을 확인할 수 없습니다." });
      const sessionToken = await issueAppSession(ctx, user);
      return { status: "authenticated" as const, memberStatus: preflight.memberStatus, sessionToken };
    }

    let identity;
    try {
      identity = await fetchVerifiedPhoneIdentity(input.identityVerificationId, config);
    } catch {
      throw new TRPCError({ code: "BAD_GATEWAY", message: "인증 결과를 확인하지 못했어요. 같은 인증 결과로 다시 확인해 주세요." });
    }
    if (!identity) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "인증 결과를 확인할 수 없습니다. 본인확인을 다시 시작해 주세요." });
    }

    let completion: { userId: number; memberStatus: MemberStatus };
    try {
      completion = await completeIdentity(database, input.identityVerificationId, input.nonce, config, identity);
    } catch (error) {
      if (!isDuplicateEntryError(error)) throw error;
      completion = await attachConcurrentIdentity(database, input.identityVerificationId, input.nonce, config, identity);
    }

    const user = await loadUserById(database, completion.userId);
    if (!user) throw new TRPCError({ code: "UNAUTHORIZED", message: "계정을 확인할 수 없습니다." });
    const sessionToken = await issueAppSession(ctx, user);
    return { status: "authenticated" as const, memberStatus: completion.memberStatus, sessionToken };
  }),
});
