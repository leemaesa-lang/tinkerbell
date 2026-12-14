import { and, asc, desc, eq, gt, inArray, lte, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { adminBenefitGrants, membershipSubscriptions, users, businessWalletBalances, businessAccounts, consumerProfiles, stores, storeSubscriptions } from "../drizzle/schema";
import { adminProcedure, isSameOriginBrowserRequest, router } from "../../server/_core/trpc";

const adminBenefitProcedure = adminProcedure.use(({ ctx, next }) => {
  if (!isSameOriginBrowserRequest(ctx.req)) {
    throw new TRPCError({ code: "FORBIDDEN", message: "관리자 동일 출처 요청만 허용됩니다." });
  }
  return next({ ctx });
});
import { getCurrentMembershipPaymentEnvironment } from "../../server/membership";
import { requireDatabase } from "./business/access";
import { writeAuditEvent } from "./business/audit";
import { decryptField } from "./business/security";

const recipientKey = z.string().trim().min(3).max(100);
const idempotencyKey = z.string().trim().min(8).max(128);
const MAX_CREDIT_KRW = 2_000_000;
const ERROR_NOT_FOUND = "지급 대상을 찾을 수 없습니다.";

function maskPhone(ciphertext: string | null | undefined): string | null {
  if (!ciphertext) return null;
  try {
    const decrypted = decryptField(ciphertext);
    if (typeof decrypted !== "string") return null;
    const phone = decrypted.replace(/\D/g, "");
    if (phone.length < 7) return null;
    return `${phone.slice(0, 3)}-****-${phone.slice(-4)}`;
  } catch {
    return null;
  }
}

function addMonths(date: Date, months: number): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + months;
  const day = date.getUTCDate();
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, lastDay), date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds(), date.getUTCMilliseconds()));
}

function asIso(value: Date | null | undefined): string | null {
  return value instanceof Date && Number.isFinite(value.getTime()) ? value.toISOString() : null;
}

function assertReasonHasNoContactData(reason: string) {
  const hasEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(reason);
  const hasPhone = /(?:\+?82[- ]?)?0?1[016789][- ]?\d{3,4}[- ]?\d{4}/.test(reason);
  const hasIdentityNumber = /\b\d{6}[- ]?[1-4]\d{6}\b/.test(reason);
  if (hasEmail || hasPhone || hasIdentityNumber) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "지급 사유에 전화번호·이메일·개인식별번호를 입력할 수 없습니다." });
  }
}

function validateReplay(existing: typeof adminBenefitGrants.$inferSelect, input: { ownerApp: "consumer" | "merchant"; recipientKey: string; kind: "credit" | "free_subscription"; months: number | null; amountKrw: number | null; reason: string }) {
  const expectedConsumerId = input.ownerApp === "consumer" ? Number(input.recipientKey.slice("consumer:".length)) : null;
  if (existing.ownerApp !== input.ownerApp || existing.kind !== input.kind || existing.months !== input.months || existing.amountKrw !== input.amountKrw || existing.reason !== input.reason
  || (input.ownerApp === "consumer" && existing.consumerUserId !== expectedConsumerId)
    || (input.ownerApp === "merchant" && existing.storePublicId !== input.recipientKey.slice("merchant:".length))) {
    throw new TRPCError({ code: "CONFLICT", message: "같은 idempotency key가 다른 지급 요청에 사용되었습니다." });
  }
  return { publicId: existing.publicId, replayed: true as const };
}

export const memberBenefitsAdminRouter = router({
  recipients: adminBenefitProcedure.input(z.object({ limit: z.number().int().min(1).max(500).default(300) }).optional()).query(async ({ input }) => {
    const db = await requireDatabase();
    const limit = input?.limit ?? 300;
    const [consumerRows, merchantRows] = await Promise.all([
      db.select({ userId: users.id, openId: users.openId, name: users.name, phone: consumerProfiles.phoneCiphertext, regionCode: consumerProfiles.regionCode })
        .from(consumerProfiles).innerJoin(users, eq(users.id, consumerProfiles.userId)).orderBy(asc(users.id)).limit(limit),
      db.select({ storeId: stores.id, storePublicId: stores.publicId, storeName: stores.name, businessName: businessAccounts.businessName, phone: businessAccounts.phoneCiphertext, area: stores.dong })
        .from(stores).innerJoin(businessAccounts, eq(stores.accountId, businessAccounts.id)).orderBy(asc(stores.name)).limit(limit),
    ]);
    const now = new Date();
    const consumerOpenIds = consumerRows.map(row => row.openId);
    const consumerIds = consumerRows.map(row => row.userId);
    const storeIds = merchantRows.map(row => row.storeId);
    const [consumerCredits, paidRows, freeRows, walletRows, storeSubscriptionRows] = await Promise.all([
      consumerIds.length ? db.select({ userId: adminBenefitGrants.consumerUserId, total: sql<number>`COALESCE(SUM(${adminBenefitGrants.amountKrw}), 0)` })
        .from(adminBenefitGrants).where(and(eq(adminBenefitGrants.ownerApp, "consumer"), eq(adminBenefitGrants.kind, "credit"), inArray(adminBenefitGrants.consumerUserId, consumerIds)))
        .groupBy(adminBenefitGrants.consumerUserId) : Promise.resolve([]),
      consumerOpenIds.length ? db.select().from(membershipSubscriptions).where(and(
        inArray(membershipSubscriptions.userOpenId, consumerOpenIds), eq(membershipSubscriptions.paymentEnvironment, getCurrentMembershipPaymentEnvironment()),
      )).orderBy(desc(membershipSubscriptions.id)) : Promise.resolve([]),
      consumerIds.length ? db.select().from(adminBenefitGrants).where(and(
        eq(adminBenefitGrants.ownerApp, "consumer"), eq(adminBenefitGrants.kind, "free_subscription"), inArray(adminBenefitGrants.consumerUserId, consumerIds),
        lte(adminBenefitGrants.startsAt, now), gt(adminBenefitGrants.expiresAt, now),
      )).orderBy(desc(adminBenefitGrants.expiresAt)) : Promise.resolve([]),
      storeIds.length ? db.select().from(businessWalletBalances).where(inArray(businessWalletBalances.storeId, storeIds)) : Promise.resolve([]),
      storeIds.length ? db.select().from(storeSubscriptions).where(inArray(storeSubscriptions.storeId, storeIds)) : Promise.resolve([]),
    ]);
    const consumerCreditById = new Map(consumerCredits.map(row => [row.userId!, Number(row.total ?? 0)]));
    const latestPaidByOpenId = new Map<string, typeof membershipSubscriptions.$inferSelect>();
    for (const row of paidRows) if (!latestPaidByOpenId.has(row.userOpenId)) latestPaidByOpenId.set(row.userOpenId, row);
    const activeFreeByConsumerId = new Map<number, typeof adminBenefitGrants.$inferSelect>();
    for (const row of freeRows) if (row.consumerUserId !== null && !activeFreeByConsumerId.has(row.consumerUserId)) activeFreeByConsumerId.set(row.consumerUserId, row);
    const walletByStoreId = new Map(walletRows.map(row => [row.storeId, row]));
    const storeSubscriptionById = new Map(storeSubscriptionRows.map(row => [row.storeId, row]));
    const consumers = await Promise.all(consumerRows.map(async row => {
      const paid = latestPaidByOpenId.get(row.openId);
      const benefit = activeFreeByConsumerId.get(row.userId);
      const paidActive = paid?.status === "ACTIVE" && !!paid.periodEnd && paid.periodEnd > now;
      return {
        recipientKey: `consumer:${row.userId}`, ownerApp: "consumer" as const, ownerId: String(row.userId), storePublicId: null,
        displayName: row.name?.trim() || `소비자 회원 ${row.userId}`, phoneMasked: maskPhone(row.phone), areaLabel: row.regionCode,
        subscriptionStatus: paidActive || !!benefit ? "active" as const : paid?.status === "PAST_DUE" ? "past_due" as const : paid?.periodEnd && paid.periodEnd <= now ? "expired" as const : "not_subscribed" as const,
        subscriptionEndsOn: asIso(benefit?.expiresAt ?? (paidActive ? paid?.periodEnd : null)),
        creditBalanceKrw: consumerCreditById.get(row.userId) ?? 0,
      };
    }));
    const merchants = await Promise.all(merchantRows.map(async row => {
      const wallet = walletByStoreId.get(row.storeId);
      const subscription = storeSubscriptionById.get(row.storeId);
      const active = subscription?.status === "active" && !!subscription.currentPeriodEndsOn && subscription.currentPeriodEndsOn >= new Date(new Date().toISOString().slice(0, 10));
      return {
        recipientKey: `merchant:${row.storePublicId}`, ownerApp: "merchant" as const, ownerId: row.storePublicId, storePublicId: row.storePublicId,
        displayName: row.businessName ? `${row.businessName} · ${row.storeName}` : row.storeName,
        phoneMasked: maskPhone(row.phone), areaLabel: row.area, subscriptionStatus: active ? "active" as const : subscription?.status === "expired" ? "expired" as const : "not_subscribed" as const,
        subscriptionEndsOn: null, creditBalanceKrw: wallet?.availableBalance ?? 0,
      };
    }));
    return [...consumers, ...merchants];
  }),

  grants: adminBenefitProcedure.input(z.object({ limit: z.number().int().min(1).max(500).default(200) }).optional()).query(async ({ input }) => {
    const db = await requireDatabase();
    const rows = await db.select().from(adminBenefitGrants).orderBy(desc(adminBenefitGrants.issuedAt)).limit(input?.limit ?? 200);
    return rows.map(row => ({
      publicId: row.publicId,
      recipientKey: row.ownerApp === "consumer" ? `consumer:${row.consumerUserId}` : `merchant:${row.storePublicId}`,
      ownerApp: row.ownerApp, ownerId: row.consumerUserId ? String(row.consumerUserId) : row.storePublicId ?? "",
      storePublicId: row.storePublicId, displayName: row.ownerApp === "consumer" ? `소비자 회원 ${row.consumerUserId}` : row.storePublicId ?? "사업자 매장",
      kind: row.kind, months: row.months, amountKrw: row.amountKrw, source: "manual" as const,
      campaignPublicId: null, issuedAt: row.issuedAt.toISOString(), startsAt: row.startsAt.toISOString(), expiresOn: asIso(row.expiresAt),
      status: row.kind === "free_subscription" && row.expiresAt && row.expiresAt <= new Date() ? "expired" as const : "active" as const,
      processedBy: `관리자 #${row.createdByUserId}`, reason: row.reason,
    }));
  }),

  issue: adminBenefitProcedure.input(z.object({
    recipientKey, idempotencyKey, kind: z.enum(["credit", "free_subscription"]),
    months: z.number().int().min(1).max(24).nullable(), amountKrw: z.number().int().min(1).max(MAX_CREDIT_KRW).nullable(),
    reason: z.string().trim().min(3).max(500),
  }).strict()).mutation(async ({ ctx, input }) => {
    if ((input.kind === "credit" && (input.amountKrw === null || input.months !== null))
      || (input.kind === "free_subscription" && (input.months === null || input.amountKrw !== null))) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "혜택 유형에 맞는 금액 또는 기간을 입력해 주세요." });
    }
    const ownerApp = input.recipientKey.startsWith("consumer:") ? "consumer" : input.recipientKey.startsWith("merchant:") ? "merchant" : null;
    if (!ownerApp || (ownerApp === "merchant" && input.kind !== "credit")) throw new TRPCError({ code: "BAD_REQUEST", message: "지원하지 않는 지급 대상 또는 혜택 유형입니다." });
    assertReasonHasNoContactData(input.reason);
    const db = await requireDatabase();
    const existing = await db.select().from(adminBenefitGrants).where(eq(adminBenefitGrants.idempotencyKey, input.idempotencyKey)).limit(1);
    if (existing[0]) return validateReplay(existing[0], { ...input, ownerApp });
    const now = new Date();
    const grantPublicId = randomUUID();
    try {
      const result = await db.transaction(async tx => {
      if (ownerApp === "merchant") {
        const storePublicId = input.recipientKey.slice("merchant:".length);
        const [store] = await tx.select({ id: stores.id, accountId: stores.accountId, publicId: stores.publicId, name: stores.name })
          .from(stores).where(eq(stores.publicId, storePublicId)).limit(1).for("update");
        if (!store) throw new TRPCError({ code: "NOT_FOUND", message: ERROR_NOT_FOUND });
        await tx.insert(businessWalletBalances).values({ accountId: store.accountId, storeId: store.id, availableBalance: 0, lockedBalance: 0 })
          .onDuplicateKeyUpdate({ set: { updatedAt: now } });
        await tx.update(businessWalletBalances).set({ availableBalance: sql`${businessWalletBalances.availableBalance} + ${input.amountKrw}`, updatedAt: now })
          .where(eq(businessWalletBalances.storeId, store.id));
        await tx.insert(adminBenefitGrants).values({ publicId: grantPublicId, ownerApp, consumerUserId: null, storePublicId: store.publicId, kind: input.kind, months: null, amountKrw: input.amountKrw, reason: input.reason, source: "manual", idempotencyKey: input.idempotencyKey, createdByUserId: ctx.user.id, issuedAt: now, startsAt: now, expiresAt: null });
        await writeAuditEvent(tx as never, ctx.user.id, store.accountId, store.id, "benefit.admin_credit_granted", "admin_benefit_grant", grantPublicId, { amountKrw: input.amountKrw, reason: input.reason, idempotencyKey: input.idempotencyKey });
      } else {
        const consumerId = Number(input.recipientKey.slice("consumer:".length));
        if (!Number.isSafeInteger(consumerId) || consumerId < 1) throw new TRPCError({ code: "NOT_FOUND", message: ERROR_NOT_FOUND });
        const [consumer] = await tx.select({ id: users.id, openId: users.openId }).from(users).innerJoin(consumerProfiles, eq(consumerProfiles.userId, users.id)).where(eq(users.id, consumerId)).limit(1).for("update");
        if (!consumer) throw new TRPCError({ code: "NOT_FOUND", message: ERROR_NOT_FOUND });
        let startsAt = now;
        let expiresAt: Date | null = null;
        if (input.kind === "free_subscription") {
          const env = getCurrentMembershipPaymentEnvironment();
          const [paid] = await tx.select({ periodEnd: membershipSubscriptions.periodEnd }).from(membershipSubscriptions).where(and(
            eq(membershipSubscriptions.userOpenId, consumer.openId), eq(membershipSubscriptions.paymentEnvironment, env), eq(membershipSubscriptions.status, "ACTIVE"), gt(membershipSubscriptions.periodEnd, now),
          )).orderBy(desc(membershipSubscriptions.periodEnd)).limit(1);
          const [scheduled] = await tx.select({ expiresAt: adminBenefitGrants.expiresAt }).from(adminBenefitGrants).where(and(
            eq(adminBenefitGrants.ownerApp, "consumer"), eq(adminBenefitGrants.consumerUserId, consumer.id), eq(adminBenefitGrants.kind, "free_subscription"), gt(adminBenefitGrants.expiresAt, now),
          )).orderBy(desc(adminBenefitGrants.expiresAt)).limit(1);
          if (paid?.periodEnd && paid.periodEnd > startsAt) startsAt = paid.periodEnd;
          if (scheduled?.expiresAt && scheduled.expiresAt > startsAt) startsAt = scheduled.expiresAt;
          expiresAt = addMonths(startsAt, input.months!);
        }
        await tx.insert(adminBenefitGrants).values({ publicId: grantPublicId, ownerApp, consumerUserId: consumer.id, storePublicId: null, kind: input.kind, months: input.months, amountKrw: input.amountKrw, reason: input.reason, source: "manual", idempotencyKey: input.idempotencyKey, createdByUserId: ctx.user.id, issuedAt: now, startsAt, expiresAt });
      }
        return { publicId: grantPublicId, replayed: false as const };
      });
      return result;
    } catch (error) {
      if ((error as { code?: string } | null)?.code !== "ER_DUP_ENTRY") throw error;
      const [replay] = await db.select().from(adminBenefitGrants).where(eq(adminBenefitGrants.idempotencyKey, input.idempotencyKey)).limit(1);
      if (!replay) throw error;
      return validateReplay(replay, { ...input, ownerApp });
    }
  }),
});
