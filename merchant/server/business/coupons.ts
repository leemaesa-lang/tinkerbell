import { and, count, desc, eq, gt, gte, inArray, isNull, lte, or, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  businessAccountMembers, businessAccounts, consumerProfiles, couponClaims, couponRedemptions, coupons, idempotencyKeys,
  storeAssets, storeMembers, storeMemberships, storePinAttempts, storePins, stores,
} from "../../drizzle/schema";
import { protectedProcedure, router } from "../_core/trpc";
import { requireDatabase, requireStoreAccess } from "./access";
import { writeAuditEvent } from "./audit";
import { getIdempotentResource } from "./idempotency";
import { distanceInKm, isValidTargetRegionCode, matchesTargetRegions } from "./regions";
import { hashPin, hashRequestPayload, newPublicId, verifyPin } from "./security";
import { assertConsumerCouponClaimEligibility } from "./consumerEligibility";

const idempotencyKey = z.string().trim().min(8).max(128);
const publicId = z.string().uuid();
const couponInput = z.object({
  storePublicId: publicId,
  idempotencyKey,
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(4000).default(""),
  couponType: z.enum(["special", "discount", "trial", "hq_free", "meetup"]),
  discountMode: z.enum(["rate", "amount", "service"]),
  discountValue: z.number().int().min(0).max(10_000_000).default(0),
  originalPrice: z.number().int().min(0).max(100_000_000).default(0),
  serviceGift: z.string().trim().max(255).default(""),
  startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  quantity: z.number().int().min(1).max(1_000_000),
  distributionMultiplier: z.number().int().min(3).max(5).default(3),
  targetRegions: z.array(z.string().trim().min(1).max(32)).max(100).default([]),
  targetGender: z.enum(["all", "female", "male"]).default("all"),
  targetAges: z.array(z.string().trim().min(1).max(16)).max(20).default([]),
  radiusKm: z.number().int().min(1).max(50).default(5),
  mediaAssetPublicIds: z.array(publicId).max(20).default([]),
});

const couponColumns = {
  publicId: coupons.publicId,
  storePublicId: stores.publicId,
  title: coupons.title,
  description: coupons.description,
  couponType: coupons.couponType,
  discountMode: coupons.discountMode,
  discountValue: coupons.discountValue,
  originalPrice: coupons.originalPrice,
  serviceGift: coupons.serviceGift,
  startsOn: coupons.startsOn,
  endsOn: coupons.endsOn,
  quantity: coupons.quantity,
  distributionMultiplier: coupons.distributionMultiplier,
  issuedCount: coupons.issuedCount,
  remaining: coupons.remaining,
  targetRegions: coupons.targetRegions,
  targetGender: coupons.targetGender,
  targetAges: coupons.targetAges,
  radiusKm: coupons.radiusKm,
  mediaAssetPublicIds: coupons.mediaAssetPublicIds,
  status: coupons.status,
  createdAt: coupons.createdAt,
  updatedAt: coupons.updatedAt,
};

function seoulDateParts(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return { year: values.year ?? "", month: values.month ?? "", day: values.day ?? "" };
}
function seoulDateKey(now = new Date()) {
  const { year, month, day } = seoulDateParts(now);
  return `${year}-${month}-${day}`;
}
function seoulMonthKey(now = new Date()) {
  const { year, month } = seoulDateParts(now);
  return `${year}-${month}`;
}

export const couponsRouter = router({
  list: protectedProcedure.input(z.object({ storePublicId: publicId }).optional()).query(async ({ ctx, input }) => {
    const db = await requireDatabase();
    if (input?.storePublicId) {
      const access = await requireStoreAccess(ctx.user.id, input.storePublicId, "read");
      return db.select(couponColumns).from(coupons).innerJoin(stores, eq(coupons.storeId, stores.id))
        .where(eq(coupons.storeId, access.storeId));
    }
    const accountMemberships = await db.select().from(businessAccountMembers).where(eq(businessAccountMembers.userId, ctx.user.id));
    const wideIds = accountMemberships.filter(item => item.role === "owner" || item.role === "admin").map(item => item.accountId);
    const memberships = await db.select().from(storeMembers).where(eq(storeMembers.userId, ctx.user.id));
    const storeIds = memberships.map(item => item.storeId);
    const filters = [];
    if (wideIds.length) filters.push(inArray(stores.accountId, wideIds));
    if (storeIds.length) filters.push(inArray(stores.id, storeIds));
    if (filters.length === 0) return [];
    const condition = filters.length === 1 ? filters[0] : or(...filters);
    if (!condition) return [];
    return db.select(couponColumns).from(coupons).innerJoin(stores, eq(coupons.storeId, stores.id))
      .where(inArray(coupons.storeId, db.select({ id: stores.id }).from(stores).where(condition)));
  }),

  create: protectedProcedure.input(couponInput).mutation(async ({ ctx, input }) => {
    if (input.endsOn < input.startsOn) throw new TRPCError({ code: "BAD_REQUEST", message: "쿠폰 종료일은 시작일보다 빠를 수 없습니다." });
    if (input.targetRegions.some(region => !isValidTargetRegionCode(region))) throw new TRPCError({ code: "BAD_REQUEST", message: "유효하지 않은 행정구역이 포함되어 있습니다." });
    const access = await requireStoreAccess(ctx.user.id, input.storePublicId, "write");
    const { storePublicId, idempotencyKey: key, ...payload } = input;
    const request = { storePublicId, ...payload };
    const replay = await getIdempotentResource(access.db, ctx.user.id, "coupon.create", key, request);
    if (replay) return { publicId: replay.resourceId, replayed: true };
    if (input.mediaAssetPublicIds.length) {
      const assets = await access.db.select({ publicId: storeAssets.publicId }).from(storeAssets).where(and(
        eq(storeAssets.accountId, access.accountId), eq(storeAssets.storeId, access.storeId),
        inArray(storeAssets.publicId, input.mediaAssetPublicIds), isNull(storeAssets.deletedAt),
      ));
      if (assets.length !== new Set(input.mediaAssetPublicIds).size) throw new TRPCError({ code: "FORBIDDEN", message: "현재 매장에서 사용할 수 없는 미디어가 포함되어 있습니다." });
    }
    const couponPublicId = newPublicId();
    await access.db.transaction(async tx => {
      await tx.insert(coupons).values({
        publicId: couponPublicId, accountId: access.accountId, storeId: access.storeId,
        title: input.title, description: input.description, couponType: input.couponType,
        discountMode: input.discountMode, discountValue: input.discountValue, originalPrice: input.originalPrice,
        serviceGift: input.serviceGift, startsOn: new Date(`${input.startsOn}T00:00:00.000Z`), endsOn: new Date(`${input.endsOn}T00:00:00.000Z`),
        quantity: input.quantity, distributionMultiplier: input.distributionMultiplier, issuedCount: 0, remaining: input.quantity, targetRegions: input.targetRegions,
        targetGender: input.targetGender, targetAges: input.targetAges, radiusKm: input.radiusKm,
        mediaAssetPublicIds: input.mediaAssetPublicIds, status: "draft", createdByUserId: ctx.user.id, updatedByUserId: ctx.user.id,
      });
      await tx.insert(idempotencyKeys).values({ actorUserId: ctx.user.id, scope: "coupon.create", key, requestHash: hashRequestPayload(request), resourceType: "coupon", resourceId: couponPublicId });
      await writeAuditEvent(tx as never, ctx.user.id, access.accountId, access.storeId, "coupon.created", "coupon", couponPublicId, { status: "draft" });
    });
    return { publicId: couponPublicId, replayed: false };
  }),

  setStatus: protectedProcedure.input(z.object({ storePublicId: publicId, couponPublicId: publicId, status: z.enum(["active", "paused", "ended", "closed"]) })).mutation(async ({ ctx, input }) => {
    const access = await requireStoreAccess(ctx.user.id, input.storePublicId, "write");
    if (input.status === "active" && access.verificationStatus !== "verified") {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "사업자 인증이 완료된 뒤 쿠폰을 발행할 수 있습니다." });
    }
    const [coupon] = await access.db.select().from(coupons).where(and(eq(coupons.publicId, input.couponPublicId), eq(coupons.storeId, access.storeId))).limit(1);
    if (!coupon) throw new TRPCError({ code: "NOT_FOUND", message: "쿠폰을 찾을 수 없습니다." });
    if (input.status === "active" && coupon.couponType === "meetup") {
      const now = new Date();
      const [membership] = await access.db.select({ id: storeMemberships.id }).from(storeMemberships).where(and(
        eq(storeMemberships.storeId, access.storeId), eq(storeMemberships.status, "active"), lte(storeMemberships.startsAt, now),
        or(isNull(storeMemberships.endsAt), gt(storeMemberships.endsAt, now)),
      )).limit(1);
      if (!membership) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "모임 상시 노출은 월 정회원 구독이 활성화된 매장만 이용할 수 있습니다." });
    }
    const allowed: Record<string, readonly string[]> = {
      draft: ["active", "paused", "closed"], active: ["paused", "ended", "closed"],
      paused: ["active", "ended", "closed"], ended: [], closed: [],
    };
    if (!(allowed[coupon.status] ?? []).includes(input.status)) throw new TRPCError({ code: "CONFLICT", message: `현재 상태에서 ${input.status} 상태로 변경할 수 없습니다.` });
    if (input.status === "active" && (coupon.endsOn.toISOString().slice(0, 10) < seoulDateKey() || coupon.remaining < 1)) {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "종료됐거나 남은 수량이 없는 쿠폰은 활성화할 수 없습니다." });
    }
    const [updated] = await access.db.update(coupons).set({ status: input.status, updatedByUserId: ctx.user.id })
      .where(and(eq(coupons.id, coupon.id), eq(coupons.status, coupon.status)));
    if (updated.affectedRows !== 1) throw new TRPCError({ code: "CONFLICT", message: "쿠폰 상태가 바뀌었습니다. 새로고침 후 다시 시도해 주세요." });
    await writeAuditEvent(access.db, ctx.user.id, access.accountId, access.storeId, "coupon.status_changed", "coupon", coupon.publicId, { from: coupon.status, to: input.status });
    return { ok: true, status: input.status };
  }),

  claim: protectedProcedure.input(z.object({ couponPublicId: publicId, idempotencyKey })).mutation(async ({ ctx, input }) => {
    const db = await requireDatabase();
    const [record] = await db.select({ coupon: coupons, store: stores, verificationStatus: businessAccounts.verificationStatus }).from(coupons)
      .innerJoin(stores, eq(coupons.storeId, stores.id)).innerJoin(businessAccounts, eq(stores.accountId, businessAccounts.id))
      .where(eq(coupons.publicId, input.couponPublicId)).limit(1);
    if (!record) throw new TRPCError({ code: "NOT_FOUND", message: "쿠폰을 찾을 수 없습니다." });
    const { coupon, store } = record;
    if (record.verificationStatus !== "verified") throw new TRPCError({ code: "PRECONDITION_FAILED", message: "사업자 인증을 완료한 매장의 쿠폰만 받을 수 있습니다." });
    if (coupon.couponType === "meetup") {
      const now = new Date();
      const [membership] = await db.select({ id: storeMemberships.id }).from(storeMemberships).where(and(
        eq(storeMemberships.storeId, store.id), eq(storeMemberships.status, "active"), lte(storeMemberships.startsAt, now),
        or(isNull(storeMemberships.endsAt), gt(storeMemberships.endsAt, now)),
      )).limit(1);
      if (!membership) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "월 정회원 구독이 유효하지 않아 모임 상시 노출 쿠폰을 받을 수 없습니다." });
    }
    const [sameKey] = await db.select().from(couponClaims).where(and(eq(couponClaims.consumerUserId, ctx.user.id), eq(couponClaims.idempotencyKey, input.idempotencyKey))).limit(1);
    if (sameKey) {
      if (sameKey.couponId !== coupon.id) throw new TRPCError({ code: "CONFLICT", message: "같은 요청 키가 다른 쿠폰에 사용되었습니다." });
      return { publicId: sameKey.publicId, status: sameKey.status, replayed: true };
    }
    if (coupon.status !== "active" || coupon.startsOn.toISOString().slice(0, 10) > seoulDateKey() || coupon.endsOn.toISOString().slice(0, 10) < seoulDateKey() || coupon.remaining < 1) {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "현재 받을 수 없는 쿠폰입니다." });
    }
    const [profile] = await db.select().from(consumerProfiles).where(eq(consumerProfiles.userId, ctx.user.id)).limit(1);
    if (!profile) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "쿠폰을 받기 전에 성별·연령대·행정동 정보를 등록해 주세요." });
    const [businessMembership] = await db.select({ id: businessAccountMembers.id }).from(businessAccountMembers).where(and(
      eq(businessAccountMembers.accountId, coupon.accountId), eq(businessAccountMembers.userId, ctx.user.id),
    )).limit(1);
    assertConsumerCouponClaimEligibility(profile, Boolean(businessMembership));
    if (coupon.targetGender !== "all" && profile.gender !== coupon.targetGender) throw new TRPCError({ code: "FORBIDDEN", message: "이 쿠폰은 선택하신 성별 조건에 해당하지 않습니다." });
    const targetAges = (coupon.targetAges ?? []) as string[];
    if (targetAges.length > 0 && !targetAges.includes("all") && !targetAges.includes(profile.ageBand)) throw new TRPCError({ code: "FORBIDDEN", message: "이 쿠폰은 선택하신 연령대 조건에 해당하지 않습니다." });
    const targetRegions = (coupon.targetRegions ?? []) as string[];
    if (!matchesTargetRegions(targetRegions, profile.regionCode)) throw new TRPCError({ code: "FORBIDDEN", message: "이 쿠폰은 선택하신 지역 대상이 아닙니다." });
    const storeLatitude = store.latitude === null ? NaN : Number(store.latitude);
    const storeLongitude = store.longitude === null ? NaN : Number(store.longitude);
    const consumerLatitude = profile.latitude === null ? NaN : Number(profile.latitude);
    const consumerLongitude = profile.longitude === null ? NaN : Number(profile.longitude);
    if (![storeLatitude, storeLongitude, consumerLatitude, consumerLongitude].every(Number.isFinite)) {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "매장과 소비자의 위치 좌표가 확인되어야 반경 내 쿠폰을 받을 수 있습니다." });
    }
    if (distanceInKm(storeLatitude, storeLongitude, consumerLatitude, consumerLongitude) > coupon.radiusKm) {
      throw new TRPCError({ code: "FORBIDDEN", message: "현재 위치가 쿠폰 제공 반경을 벗어났습니다." });
    }
    const monthKey = seoulMonthKey();
    const [monthlyClaim] = await db.select().from(couponClaims).where(and(eq(couponClaims.couponId, coupon.id), eq(couponClaims.consumerUserId, ctx.user.id), eq(couponClaims.monthKey, monthKey))).limit(1);
    if (monthlyClaim) throw new TRPCError({ code: "CONFLICT", message: "같은 매장의 동일 쿠폰은 이번 달에 이미 받았습니다." });
    const claimPublicId = newPublicId();
    const distributionLimit = coupon.quantity * coupon.distributionMultiplier;
    try {
      await db.transaction(async tx => {
        const [issued] = await tx.update(coupons).set({ issuedCount: sql`${coupons.issuedCount} + 1` }).where(and(
          eq(coupons.id, coupon.id), eq(coupons.status, "active"), gte(coupons.remaining, 1),
          sql`${coupons.issuedCount} < ${distributionLimit}`,
        ));
        if (issued.affectedRows !== 1) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "쿠폰 배포 목표 수량에 도달했습니다." });
        await tx.insert(couponClaims).values({ publicId: claimPublicId, couponId: coupon.id, storeId: coupon.storeId, consumerUserId: ctx.user.id, monthKey, status: "available", idempotencyKey: input.idempotencyKey });
        await writeAuditEvent(tx as never, ctx.user.id, coupon.accountId, coupon.storeId, "coupon.claimed", "coupon_claim", claimPublicId);
      });
    } catch (error) {
      if ((error as { code?: string }).code === "ER_DUP_ENTRY") {
        const [replay] = await db.select().from(couponClaims).where(and(eq(couponClaims.consumerUserId, ctx.user.id), eq(couponClaims.idempotencyKey, input.idempotencyKey))).limit(1);
        if (replay && replay.couponId === coupon.id) return { publicId: replay.publicId, status: replay.status, replayed: true };
        throw new TRPCError({ code: "CONFLICT", message: "같은 쿠폰은 월 1회만 받을 수 있거나 요청 키가 이미 사용되었습니다." });
      }
      throw error;
    }
    return { publicId: claimPublicId, status: "available", replayed: false };
  }),

  redeem: protectedProcedure.input(z.object({ storePublicId: publicId, claimPublicId: publicId, pin: z.string().regex(/^\d{4,6}$/), idempotencyKey })).mutation(async ({ ctx, input }) => {
    const access = await requireStoreAccess(ctx.user.id, input.storePublicId, "write");
    const [prior] = await access.db.select().from(couponRedemptions).where(and(eq(couponRedemptions.storeId, access.storeId), eq(couponRedemptions.idempotencyKey, input.idempotencyKey))).limit(1);
    if (prior) {
      if (prior.redeemedByUserId !== ctx.user.id) throw new TRPCError({ code: "CONFLICT", message: "같은 요청 키가 다른 사용자에 의해 사용되었습니다." });
      const [priorClaim] = await access.db.select({ id: couponClaims.id }).from(couponClaims).where(eq(couponClaims.publicId, input.claimPublicId)).limit(1);
      if (prior.claimId !== priorClaim?.id) throw new TRPCError({ code: "CONFLICT", message: "같은 요청 키가 다른 쿠폰 사용에 재사용되었습니다." });
      return { publicId: prior.publicId, replayed: true };
    }
    const attemptsSince = new Date(Date.now() - 15 * 60 * 1000);
    const [actorFailures] = await access.db.select({ total: count() }).from(storePinAttempts).where(and(
      eq(storePinAttempts.storeId, access.storeId), eq(storePinAttempts.actorUserId, ctx.user.id),
      eq(storePinAttempts.succeeded, false), gte(storePinAttempts.createdAt, attemptsSince),
    ));
    const [storeFailures] = await access.db.select({ total: count() }).from(storePinAttempts).where(and(
      eq(storePinAttempts.storeId, access.storeId), eq(storePinAttempts.succeeded, false), gte(storePinAttempts.createdAt, attemptsSince),
    ));
    if (Number(actorFailures?.total ?? 0) >= 5 || Number(storeFailures?.total ?? 0) >= 20) {
      throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "PIN 오류 횟수가 많습니다. 15분 뒤 다시 시도해 주세요." });
    }
    const [pinRow] = await access.db.select().from(storePins).where(eq(storePins.storeId, access.storeId)).limit(1);
    const pinIsValid = Boolean(pinRow && await verifyPin(input.pin, pinRow.pinHash));
    await access.db.insert(storePinAttempts).values({ storeId: access.storeId, actorUserId: ctx.user.id, succeeded: pinIsValid });
    if (!pinIsValid) throw new TRPCError({ code: "FORBIDDEN", message: "매장 PIN이 일치하지 않습니다." });
    const [claim] = await access.db.select().from(couponClaims).where(and(eq(couponClaims.publicId, input.claimPublicId), eq(couponClaims.storeId, access.storeId))).limit(1);
    if (!claim) throw new TRPCError({ code: "NOT_FOUND", message: "이 매장에서 사용할 쿠폰을 찾을 수 없습니다." });
    if (claim.status !== "available") throw new TRPCError({ code: "CONFLICT", message: "이미 사용됐거나 사용할 수 없는 쿠폰입니다." });
    const [coupon] = await access.db.select().from(coupons).where(eq(coupons.id, claim.couponId)).limit(1);
    if (!coupon || coupon.status !== "active" || coupon.startsOn.toISOString().slice(0, 10) > seoulDateKey() || coupon.endsOn.toISOString().slice(0, 10) < seoulDateKey()) {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "쿠폰이 활성 상태가 아니거나 사용 기간이 아닙니다." });
    }
    const redemptionPublicId = newPublicId();
    await access.db.transaction(async tx => {
      const [claimUpdate] = await tx.update(couponClaims).set({ status: "redeemed" }).where(and(eq(couponClaims.id, claim.id), eq(couponClaims.status, "available")));
      if (claimUpdate.affectedRows !== 1) throw new TRPCError({ code: "CONFLICT", message: "쿠폰이 이미 처리되었습니다." });
      const [couponUpdate] = await tx.update(coupons).set({
        remaining: sql`${coupons.remaining} - 1`,
        status: sql<"active" | "closed">`CASE WHEN ${coupons.remaining} <= 1 THEN 'closed' ELSE 'active' END`,
        updatedByUserId: ctx.user.id,
      }).where(and(eq(coupons.id, coupon.id), eq(coupons.status, "active"), gte(coupons.remaining, 1)));
      if (couponUpdate.affectedRows !== 1) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "남은 사용 수량이 없습니다." });
      await tx.insert(couponRedemptions).values({ publicId: redemptionPublicId, couponId: coupon.id, claimId: claim.id, storeId: access.storeId, redeemedByUserId: ctx.user.id, idempotencyKey: input.idempotencyKey, benefitAmount: coupon.discountValue });
      await writeAuditEvent(tx as never, ctx.user.id, access.accountId, access.storeId, "coupon.redeemed", "coupon_redemption", redemptionPublicId, { couponPublicId: coupon.publicId });
    });
    return { publicId: redemptionPublicId, replayed: false };
  }),

  setPin: protectedProcedure.input(z.object({ storePublicId: publicId, pin: z.string().regex(/^\d{4,6}$/) })).mutation(async ({ ctx, input }) => {
    const access = await requireStoreAccess(ctx.user.id, input.storePublicId, "manage");
    const pinHash = await hashPin(input.pin);
    await access.db.insert(storePins).values({ storeId: access.storeId, pinHash, updatedByUserId: ctx.user.id })
      .onDuplicateKeyUpdate({ set: { pinHash, updatedByUserId: ctx.user.id, updatedAt: new Date() } });
    await writeAuditEvent(access.db, ctx.user.id, access.accountId, access.storeId, "store.pin_updated", "store_pin", input.storePublicId);
    return { ok: true };
  }),

  pinStatus: protectedProcedure.input(z.object({ storePublicId: publicId })).query(async ({ ctx, input }) => {
    const access = await requireStoreAccess(ctx.user.id, input.storePublicId, "manage");
    const [pin] = await access.db.select({ updatedAt: storePins.updatedAt }).from(storePins).where(eq(storePins.storeId, access.storeId)).limit(1);
    return { isSet: Boolean(pin), updatedAt: pin?.updatedAt ?? null };
  }),

  redemptionHistory: protectedProcedure.input(z.object({ storePublicId: publicId })).query(async ({ ctx, input }) => {
    const access = await requireStoreAccess(ctx.user.id, input.storePublicId, "read");
    return access.db.select({ publicId: couponRedemptions.publicId, couponPublicId: coupons.publicId, couponTitle: coupons.title, benefitAmount: couponRedemptions.benefitAmount, redeemedAt: couponRedemptions.createdAt })
      .from(couponRedemptions).innerJoin(coupons, eq(couponRedemptions.couponId, coupons.id))
      .where(eq(couponRedemptions.storeId, access.storeId)).orderBy(desc(couponRedemptions.createdAt));
  }),

  claimsForStore: protectedProcedure.input(z.object({
    storePublicId: publicId,
    status: z.enum(["available", "redeemed", "expired", "closed"]).default("available"),
    limit: z.number().int().min(1).max(200).default(100),
  })).query(async ({ ctx, input }) => {
    const access = await requireStoreAccess(ctx.user.id, input.storePublicId, "read");
    return access.db.select({
      publicId: couponClaims.publicId,
      couponPublicId: coupons.publicId,
      couponTitle: coupons.title,
      couponStatus: coupons.status,
      status: couponClaims.status,
      claimedAt: couponClaims.createdAt,
      startsOn: coupons.startsOn,
      endsOn: coupons.endsOn,
    }).from(couponClaims).innerJoin(coupons, eq(couponClaims.couponId, coupons.id))
      .where(and(eq(couponClaims.storeId, access.storeId), eq(couponClaims.status, input.status)))
      .orderBy(desc(couponClaims.createdAt)).limit(input.limit);
  }),
});
