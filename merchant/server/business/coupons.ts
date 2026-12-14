import { and, count, desc, eq, gt, gte, inArray, isNull, lt, lte, or, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { isAdminRegionCode } from "@tinkerbell/region-picker/regions";
import { businessAccountMembers, businessAccounts, businessCouponReviews, businessCouponWalletLedger, businessWalletBalances, consumerAppNotifications, consumerPhoneIdentities, consumerProfiles, couponClaims, couponRedemptions, coupons, idempotencyKeys,
  storeAssets, storeMembers, storeMemberships, storePinAttempts, storePins, storeSubscriptions, stores, users,
} from "../../drizzle/schema";
import { protectedProcedure, router } from "../_core/trpc";
import { emitBusinessDomainEvent } from "../../../server/_core/domain-events";
import { requireCouponStoreAccess, requireDatabase, requireStoreAccess } from "./access";
import { writeAuditEvent } from "./audit";
import { getIdempotentResource } from "./idempotency";
import { businessCouponTargetLegacyCodes, businessCouponTargetMatchesClaim, createDongCouponTarget, decodeStoredBusinessCouponTarget, resolveBusinessCouponTarget } from "./coupon-target";
import { hashPin, hashRequestPayload, newPublicId, STORE_PIN_REGEX, verifyPin } from "./security";
import { assertConsumerCouponClaimEligibility } from "./consumerEligibility";
import { couponBelongsToScope, runScopedPinWorkflow } from "./coupon-scope";
import type { ScopedPinWorkflowActions, StoreTenantScope } from "./coupon-scope";
import { couponDistributionCapacity, couponRemainingIssueCapacity, hasCouponIssueCapacity } from "../../../shared/coupon-inventory";
import { calculateFreeCouponBenefitKrw, HQ_REVIEW_MINIMUM_BENEFIT_KRW, MONTHLY_SUBSCRIPTION_FREE_COUPON_LIMIT, SUBSCRIPTION_FREE_COUPON_BENEFIT_LIMIT_KRW } from "../../../shared/free-distribution-policy";
import { isAdultCouponReviewCategory, requiresAdultOnlyCouponReview, requiresHeadquartersCouponReview } from "../../../shared/coupon-moderation-policy";
import { CONTENT_POLICY_ERROR_MESSAGE, isAllowedUserContent } from "../../../shared/content-policy";
import { adultReviewDeadline, couponHoldShortfallKrw, couponIssueHoldKrw, couponRedemptionCanProceed, couponTerminalReleaseKrw, couponUnredeemedHoldKrw, deriveAdultRestricted } from "../../../shared/coupon-lifecycle";
import { getStagingModeForRequest } from "../../../server/staging/runtime";
import { isVerifiedAdultPhoneUser } from "../../../consumer/server/identity-verification";
import { isAdultCouponAllowedByStagingMode } from "../../../shared/staging-mode-policy";

const idempotencyKey = z.string().trim().min(8).max(128);
const publicId = z.string().uuid();
export const couponInput = z.object({
  storePublicId: publicId,
  idempotencyKey,
  title: z.string().trim().min(1).max(160).refine(isAllowedUserContent, CONTENT_POLICY_ERROR_MESSAGE),
  description: z.string().trim().max(4000).default(""),
  couponType: z.enum(["special", "discount", "trial", "hq_free", "meetup"]),
  freeDistributionMode: z.enum(["hq", "subscription", "hq_review"]).optional(),
  discountMode: z.enum(["rate", "amount", "service"]),
  discountValue: z.number().int().min(0).max(10_000_000).default(0),
  originalPrice: z.number().int().min(0).max(100_000_000).default(0),
  serviceGift: z.string().trim().max(255).default(""),
  startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  quantity: z.number().int().min(1).max(1_000_000),
  distributionMultiplier: z.number().int().min(3).max(5).default(3),
  targetRegions: z.array(z.string().trim().min(1).max(32)).max(100).optional(),
  targetRegionCodes: z.array(z.string().trim().min(1).max(32)).max(100).optional(),
  targetMode: z.enum(["region"]),
  targetScope: z.enum(["nationwide", "district", "dong", "none"]).nullable().optional(),
  targetAreaLevel: z.enum(["sido", "sigungu"]).nullable().optional(),
  targetDistrictCode: z.string().nullable().optional(),
  targetDongCodes: z.array(z.string()).optional(),
  targetGender: z.enum(["all", "female", "male"]).default("all"),
  targetAges: z.array(z.string().trim().min(1).max(16)).max(20).default([]),
  minorRestricted: z.boolean().default(false),
  isAdultOnly: z.boolean().default(false),
  mediaAssetPublicIds: z.array(publicId).max(20).default([]),
}).strict();

export const couponDraftUpdateInput = z.object({
  storePublicId: publicId,
  couponPublicId: publicId,
  idempotencyKey: idempotencyKey.optional(),
  title: z.string().trim().min(1).max(160).refine(isAllowedUserContent, CONTENT_POLICY_ERROR_MESSAGE),
  description: z.string().trim().max(4000).default(""),
  discountValue: z.number().int().min(0).max(10_000_000),
  originalPrice: z.number().int().min(0).max(100_000_000),
  serviceGift: z.string().trim().max(255).default(""),
  startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  quantity: z.number().int().min(1).max(1_000_000),
  distributionMultiplier: z.number().int().min(3).max(5).default(3),
  targetRegionCodes: z.array(z.string().trim().min(1).max(32)).max(100).optional(),
  targetGender: z.enum(["all", "female", "male"]).default("all"),
  targetAges: z.array(z.string().trim().min(1).max(16)).max(20).default([]),
}).strict();

export const couponStatusInput = z.object({
  storePublicId: publicId,
  couponPublicId: publicId,
  status: z.enum(["active", "paused", "ended", "closed"]),
}).strict();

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
  freeDistributionMode: coupons.freeDistributionMode,
  freeDistributionStatus: coupons.freeDistributionStatus,
  freeDistributionRejectionReason: coupons.freeDistributionRejectionReason,
  freeDistributionReviewedAt: coupons.freeDistributionReviewedAt,
  targetRegions: coupons.targetRegions,
  targetGender: coupons.targetGender,
  targetAges: coupons.targetAges,
  minorRestricted: coupons.minorRestricted,
  isAdultOnly: coupons.isAdultOnly,
  adultApprovalStatus: coupons.adultApprovalStatus,
  adultApprovalRejectionReason: coupons.adultApprovalRejectionReason,
  adultApprovalReviewedAt: coupons.adultApprovalReviewedAt,
  storeDongCode: stores.dongCode,
  mediaAssetPublicIds: coupons.mediaAssetPublicIds,
  status: coupons.status,
  createdAt: coupons.createdAt,
  updatedAt: coupons.updatedAt,
};

type RedemptionScopeSnapshot = {
  claim: typeof couponClaims.$inferSelect;
  coupon: typeof coupons.$inferSelect;
  store: StoreTenantScope;
  adultRestricted: boolean;
  businessAccountId: number;
};
type RedemptionResult = { publicId: string; replayed: boolean };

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
function seoulMonthBounds(now = new Date()) {
  const { year, month } = seoulDateParts(now);
  const yearNumber = Number(year);
  const monthNumber = Number(month);
  return {
    start: new Date(Date.UTC(yearNumber, monthNumber - 1, 1) - 9 * 60 * 60 * 1000),
    end: new Date(Date.UTC(yearNumber, monthNumber, 1) - 9 * 60 * 60 * 1000),
  };
}

async function hasActiveStoreSubscription(db: Awaited<ReturnType<typeof requireDatabase>>, storeId: number, now = new Date()) {
  const today = new Date(`${seoulDateKey(now)}T00:00:00.000Z`);
  const [subscription] = await db.select({ id: storeSubscriptions.id }).from(storeSubscriptions).where(and(
    eq(storeSubscriptions.storeId, storeId),
    eq(storeSubscriptions.status, "active"),
    lte(storeSubscriptions.currentPeriodStartedAt, now),
    gte(storeSubscriptions.currentPeriodEndsOn, today),
  )).limit(1);
  return Boolean(subscription);
}

function projectCouponTarget<T extends { targetRegions: unknown; storeDongCode?: unknown }>(row: T) {
  const target = decodeStoredBusinessCouponTarget(row.targetRegions, row.storeDongCode);
  return { ...row, ...target, targetRegionCodes: businessCouponTargetLegacyCodes(row.targetRegions, row.storeDongCode) };
}

export const couponsRouter = router({
  list: protectedProcedure.input(z.object({ storePublicId: publicId }).optional()).query(async ({ ctx, input }) => {
    const db = await requireDatabase();
    if (input?.storePublicId) {
      const access = await requireStoreAccess(ctx.user.id, input.storePublicId, "read");
      const rows = await db.select(couponColumns).from(coupons).innerJoin(stores, and(
        eq(coupons.storeId, stores.id), eq(coupons.accountId, stores.accountId),
      )).where(and(eq(coupons.storeId, access.storeId), eq(coupons.accountId, access.accountId)));
      return rows.map(projectCouponTarget);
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
    const rows = await db.select(couponColumns).from(coupons).innerJoin(stores, and(
      eq(coupons.storeId, stores.id), eq(coupons.accountId, stores.accountId),
    ))
      .where(inArray(coupons.storeId, db.select({ id: stores.id }).from(stores).where(condition)));
    return rows.map(projectCouponTarget);
  }),

  create: protectedProcedure.input(couponInput).mutation(async ({ ctx, input }) => {
    if (input.endsOn < input.startsOn) throw new TRPCError({ code: "BAD_REQUEST", message: "쿠폰 종료일은 시작일보다 빠를 수 없습니다." });
    if (input.couponType !== "hq_free" && input.freeDistributionMode !== undefined) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "무료 발송 방식은 본사/구독 무료 쿠폰에서만 지정할 수 있습니다." });
    }
    const freeDistributionMode = input.couponType === "hq_free" ? input.freeDistributionMode ?? "hq" : null;
    if (input.couponType === "hq_free") {
      const benefitKrw = calculateFreeCouponBenefitKrw(input.discountMode, input.discountValue, input.originalPrice);
      if (freeDistributionMode === "hq") {
        if (input.discountMode !== "rate" || input.discountValue !== 100 || input.originalPrice < 1 || !input.serviceGift.trim()) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "본사 부담 무료 쿠폰은 상품명, 정상가격, 100% 할인으로 등록해 주세요." });
        }
      } else if (freeDistributionMode === "subscription") {
        if (benefitKrw === null || benefitKrw < 1 || benefitKrw > SUBSCRIPTION_FREE_COUPON_BENEFIT_LIMIT_KRW) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "월 구독 무료 쿠폰의 실제 혜택 금액은 5,000원 이하여야 합니다." });
        }
        if (input.discountMode === "service" && !input.serviceGift.trim()) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "서비스 무료 쿠폰의 상품명을 입력해 주세요." });
        }
      } else if (benefitKrw === null || benefitKrw <= HQ_REVIEW_MINIMUM_BENEFIT_KRW || !input.serviceGift.trim()) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "본사 심사 요청 쿠폰은 상품명과 5,000원을 초과하는 혜택 금액이 필요합니다." });
      }
    }
    const access = await requireCouponStoreAccess(ctx.user.id, input.storePublicId, "write", ctx.user.role === "admin" && ctx.kmAdminBridgeVerified === true);
    const [storeRegion] = await access.db.select({ dongCode: stores.dongCode, category: stores.category }).from(stores).where(eq(stores.id, access.storeId)).limit(1);
    if (!storeRegion || !isAdminRegionCode(storeRegion.dongCode)) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "매장에 등록된 정본 행정동을 확인할 수 없습니다." });
    const stagingMode = await getStagingModeForRequest(ctx.user.openId, ctx.req.headers.host);
    const adultRestricted = deriveAdultRestricted(storeRegion.category, input.minorRestricted);
    if (!isAdultCouponAllowedByStagingMode(stagingMode, adultRestricted)) {
      throw new TRPCError({ code: "FORBIDDEN", message: "일반 쿠폰 모드에서는 성인 대상 업종 쿠폰을 만들 수 없습니다. 성인 쿠폰 모드로 다시 들어와 주세요." });
    }
    const explicitFields = [input.targetScope, input.targetAreaLevel, input.targetDistrictCode, input.targetDongCodes];
    const hasExplicitTarget = input.targetMode !== undefined || explicitFields.some(value => value !== undefined);
    if (hasExplicitTarget && explicitFields.some(value => value === undefined)) throw new TRPCError({ code: "BAD_REQUEST", message: "명시적 지역 타깃 필드가 모두 필요합니다." });
    const explicitTarget = hasExplicitTarget ? {
      targetMode: input.targetMode,
      targetScope: input.targetScope,
      targetAreaLevel: input.targetAreaLevel,
      targetDistrictCode: input.targetDistrictCode,
      targetDongCodes: input.targetDongCodes,
    } : undefined;
    let target;
    try {
      target = input.couponType === "special"
        ? { ...createDongCouponTarget([storeRegion.dongCode]), targetMode: "region" as const }
        : resolveBusinessCouponTarget(explicitTarget, input.targetRegionCodes ?? input.targetRegions, input.couponType, storeRegion.dongCode);
    } catch {
      throw new TRPCError({ code: "BAD_REQUEST", message: "쿠폰 대상 지역 스코프와 호환 코드가 유효하지 않습니다." });
    }
    const storedTargetCodes = businessCouponTargetLegacyCodes(target);
    const storedTargetValue = target;
    const { storePublicId, idempotencyKey: key, ...payload } = input;
    const request = { storePublicId, ...payload, ...target, targetRegions: storedTargetValue, targetRegionCodes: storedTargetCodes };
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
    const hqReviewRequired = requiresHeadquartersCouponReview(input.couponType, freeDistributionMode);
    const result = await access.db.transaction(async tx => {
      // Coupon creation and Admin subscription edits lock in store -> subscription order.
      // This serializes same-store monthly quota checks and prevents parallel requests from exceeding 50.
      const [lockedStore] = await tx.select({ id: stores.id, category: stores.category }).from(stores).where(and(
        eq(stores.id, access.storeId), eq(stores.accountId, access.accountId),
      )).limit(1).for("update");
      if (!lockedStore) throw new TRPCError({ code: "NOT_FOUND", message: "매장을 찾을 수 없습니다." });
      const lockedAdultRestricted = deriveAdultRestricted(lockedStore.category, input.minorRestricted);
      if (!isAdultCouponAllowedByStagingMode(stagingMode, lockedAdultRestricted)) {
        throw new TRPCError({ code: "FORBIDDEN", message: "일반 쿠폰 모드에서는 성인 대상 업종 쿠폰을 만들 수 없습니다. 성인 쿠폰 모드로 다시 들어와 주세요." });
      }
      const lockedAdultReviewRequired = requiresAdultOnlyCouponReview(isAdultCouponReviewCategory(lockedStore.category));

      // Recheck after the lock so concurrent retries with one idempotency key replay the first result.
      const [prior] = await tx.select().from(idempotencyKeys).where(and(
        eq(idempotencyKeys.actorUserId, ctx.user.id), eq(idempotencyKeys.scope, "coupon.create"), eq(idempotencyKeys.key, key),
      )).limit(1);
      if (prior) {
        if (prior.requestHash !== hashRequestPayload(request)) {
          throw new TRPCError({ code: "CONFLICT", message: "같은 요청 키가 다른 내용으로 재사용되었습니다." });
        }
        return { publicId: prior.resourceId, replayed: true };
      }

      const now = new Date();
      const today = new Date(`${seoulDateKey(now)}T00:00:00.000Z`);
      const [activeSubscription] = await tx.select({ id: storeSubscriptions.id }).from(storeSubscriptions).where(and(
        eq(storeSubscriptions.storeId, access.storeId),
        eq(storeSubscriptions.status, "active"),
        lte(storeSubscriptions.currentPeriodStartedAt, now),
        gte(storeSubscriptions.currentPeriodEndsOn, today),
      )).for("update").limit(1);
      if (!activeSubscription) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: "쿠폰을 만들려면 정회원 가입이 필요합니다. 월 10,000원 정회원 혜택을 먼저 활성화해 주세요." });
      }

      if (freeDistributionMode === "subscription") {
        const [subscription] = await tx.select({
          status: storeSubscriptions.status,
          currentPeriodStartedAt: storeSubscriptions.currentPeriodStartedAt,
          currentPeriodEndsOn: storeSubscriptions.currentPeriodEndsOn,
        }).from(storeSubscriptions).where(eq(storeSubscriptions.storeId, access.storeId)).limit(1).for("update");
        const today = new Date(`${seoulDateKey(now)}T00:00:00.000Z`);
        if (!subscription || subscription.status !== "active" || !subscription.currentPeriodStartedAt
          || !subscription.currentPeriodEndsOn || subscription.currentPeriodStartedAt > now || subscription.currentPeriodEndsOn < today) {
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: "월 구독 무료 쿠폰은 사업자 정기구독이 유효한 매장만 발행할 수 있습니다." });
        }
        const { start, end } = seoulMonthBounds(now);
        const monthlyCoupons = await tx.select({ quantity: coupons.quantity }).from(coupons).where(and(
          eq(coupons.storeId, access.storeId), eq(coupons.freeDistributionMode, "subscription"),
          gte(coupons.createdAt, start), lt(coupons.createdAt, end),
        ));
        const usedQuantity = monthlyCoupons.reduce((total, item) => total + Math.max(0, Math.trunc(item.quantity)), 0);
        const requestedQuantity = couponDistributionCapacity(input.quantity, input.distributionMultiplier, freeDistributionMode);
        if (requestedQuantity > MONTHLY_SUBSCRIPTION_FREE_COUPON_LIMIT - usedQuantity) {
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: `당월 무료 쿠폰 한도(총 50건)를 초과했습니다. 남은 발급 가능 수량은 ${Math.max(0, MONTHLY_SUBSCRIPTION_FREE_COUPON_LIMIT - usedQuantity)}건입니다. 수량을 조정해 주세요.` });
        }
      }

      await tx.insert(coupons).values({
        publicId: couponPublicId, accountId: access.accountId, storeId: access.storeId,
        title: input.title, description: input.description, couponType: input.couponType,
        discountMode: input.discountMode, discountValue: input.discountValue, originalPrice: input.originalPrice,
        serviceGift: input.serviceGift, startsOn: new Date(`${input.startsOn}T00:00:00.000Z`), endsOn: new Date(`${input.endsOn}T00:00:00.000Z`),
        quantity: input.quantity, distributionMultiplier: input.distributionMultiplier, issuedCount: 0,
        remaining: couponRemainingIssueCapacity(input.quantity, input.distributionMultiplier, 0, freeDistributionMode), targetRegions: storedTargetValue, radiusKm: 0,
        freeDistributionMode, freeDistributionStatus: hqReviewRequired ? "pending_review" : "not_required",
        targetGender: input.targetGender, targetAges: input.targetAges, minorRestricted: input.minorRestricted,
        isAdultOnly: lockedAdultRestricted, adultApprovalStatus: lockedAdultReviewRequired ? "pending_approval" : "not_required",
        mediaAssetPublicIds: input.mediaAssetPublicIds, status: "draft", createdByUserId: ctx.user.id, updatedByUserId: ctx.user.id,
      });
      await tx.insert(idempotencyKeys).values({ actorUserId: ctx.user.id, scope: "coupon.create", key, requestHash: hashRequestPayload(request), resourceType: "coupon", resourceId: couponPublicId });
      await writeAuditEvent(tx as never, ctx.user.id, access.accountId, access.storeId, "coupon.created", "coupon", couponPublicId, { status: "draft", adultRestricted: lockedAdultRestricted });
      return { publicId: couponPublicId, replayed: false };
    });
    if (!result.replayed) emitBusinessDomainEvent({ entity: "coupon", action: "created", couponPublicId: result.publicId, storePublicId: input.storePublicId });
    return result;
  }),

  updateDraft: protectedProcedure.input(couponDraftUpdateInput).mutation(async ({ ctx, input }) => {
    if (input.endsOn < input.startsOn) throw new TRPCError({ code: "BAD_REQUEST", message: "쿠폰 종료일은 시작일보다 빠를 수 없습니다." });
    const access = await requireCouponStoreAccess(ctx.user.id, input.storePublicId, "write", ctx.user.role === "admin" && ctx.kmAdminBridgeVerified === true);
    const { idempotencyKey: requestKey, ...request } = input;
    const result = await access.db.transaction(async tx => {
      const [store] = await tx.select({ id: stores.id, dongCode: stores.dongCode }).from(stores).where(and(
        eq(stores.id, access.storeId), eq(stores.accountId, access.accountId),
      )).limit(1).for("update");
      if (!store || !isAdminRegionCode(store.dongCode)) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "매장에 등록된 정본 행정동을 확인할 수 없습니다." });
      if (requestKey) {
        const [prior] = await tx.select().from(idempotencyKeys).where(and(
          eq(idempotencyKeys.actorUserId, ctx.user.id),
          eq(idempotencyKeys.scope, "coupon.updateDraft"),
          eq(idempotencyKeys.key, requestKey),
        )).limit(1);
        if (prior) {
          if (prior.requestHash !== hashRequestPayload(request)) {
            throw new TRPCError({ code: "CONFLICT", message: "같은 요청 키가 다른 내용으로 재사용되었습니다." });
          }
          return { publicId: prior.resourceId, replayed: true };
        }
      }
      const [coupon] = await tx.select().from(coupons).where(and(
        eq(coupons.publicId, input.couponPublicId), eq(coupons.storeId, access.storeId), eq(coupons.accountId, access.accountId),
      )).limit(1).for("update");
      if (!coupon) throw new TRPCError({ code: "NOT_FOUND", message: "쿠폰을 찾을 수 없습니다." });
      if (coupon.status !== "draft") throw new TRPCError({ code: "PRECONDITION_FAILED", message: "초안 상태의 쿠폰만 수정할 수 있습니다. 발행된 쿠폰 이력은 새 쿠폰으로 관리해 주세요." });
      if (coupon.issuedCount > 0 || coupon.redeemedCount > 0) throw new TRPCError({ code: "CONFLICT", message: "이미 발급 또는 사용된 쿠폰은 수정할 수 없습니다." });
      if (coupon.freeDistributionStatus !== "not_required" || coupon.adultApprovalStatus !== "not_required") {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: "본사 또는 성인 쿠폰 심사가 연결된 초안은 심사 이력 보호를 위해 수정할 수 없습니다." });
      }
      const [existingClaim] = await tx.select({ id: couponClaims.id }).from(couponClaims).where(eq(couponClaims.couponId, coupon.id)).limit(1);
      if (existingClaim) throw new TRPCError({ code: "CONFLICT", message: "발급 이력이 있는 쿠폰은 수정할 수 없습니다." });
      if (coupon.discountMode === "rate" && input.discountValue > 100) throw new TRPCError({ code: "BAD_REQUEST", message: "할인율은 100%를 넘을 수 없습니다." });
      if (coupon.discountMode === "amount" && input.originalPrice > 0 && input.discountValue > input.originalPrice) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "할인 금액은 정상 가격보다 클 수 없습니다." });
      }
      if (coupon.discountMode === "service" && !input.serviceGift.trim()) throw new TRPCError({ code: "BAD_REQUEST", message: "서비스 혜택 내용을 입력해 주세요." });
      const targetCodes = input.targetRegionCodes?.length ? input.targetRegionCodes : [store.dongCode];
      let targetBase;
      try {
        targetBase = coupon.couponType === "special"
          ? createDongCouponTarget([store.dongCode])
          : resolveBusinessCouponTarget(undefined, targetCodes, coupon.couponType, store.dongCode);
      } catch {
        throw new TRPCError({ code: "BAD_REQUEST", message: "쿠폰 대상 지역 코드가 유효하지 않습니다." });
      }
      const target = { ...targetBase, targetMode: "region" as const };
      const [updated] = await tx.update(coupons).set({
        title: input.title,
        description: input.description,
        discountValue: input.discountValue,
        originalPrice: input.originalPrice,
        serviceGift: input.serviceGift,
        startsOn: new Date(`${input.startsOn}T00:00:00.000Z`),
        endsOn: new Date(`${input.endsOn}T00:00:00.000Z`),
        quantity: input.quantity,
        distributionMultiplier: input.distributionMultiplier,
        remaining: couponRemainingIssueCapacity(input.quantity, input.distributionMultiplier, coupon.issuedCount, coupon.freeDistributionMode),
        targetRegions: target,
        targetGender: input.targetGender,
        targetAges: input.targetAges.length ? input.targetAges : ["all"],
        updatedByUserId: ctx.user.id,
      }).where(and(
        eq(coupons.id, coupon.id), eq(coupons.status, "draft"), eq(coupons.issuedCount, 0), eq(coupons.redeemedCount, 0),
      ));
      if (updated.affectedRows !== 1) throw new TRPCError({ code: "CONFLICT", message: "쿠폰 상태가 바뀌었습니다. 새로고침 후 다시 시도해 주세요." });
      await writeAuditEvent(tx as never, ctx.user.id, access.accountId, access.storeId, "coupon.updated", "coupon", coupon.publicId, { status: "draft" });
      if (requestKey) {
        await tx.insert(idempotencyKeys).values({
          actorUserId: ctx.user.id,
          scope: "coupon.updateDraft",
          key: requestKey,
          requestHash: hashRequestPayload(request),
          resourceType: "coupon",
          resourceId: coupon.publicId,
        });
      }
      return { publicId: coupon.publicId, replayed: false };
    });
    if (!result.replayed) emitBusinessDomainEvent({ entity: "coupon", action: "updated", couponPublicId: result.publicId, storePublicId: input.storePublicId });
    return { ...result, updated: true };
  }),

  setStatus: protectedProcedure.input(couponStatusInput).mutation(async ({ ctx, input }) => {
    const access = await requireCouponStoreAccess(ctx.user.id, input.storePublicId, "write", ctx.user.role === "admin" && ctx.kmAdminBridgeVerified === true);
    if (input.status === "active" && access.verificationStatus !== "verified") throw new TRPCError({ code: "PRECONDITION_FAILED", message: "사업자 인증이 완료된 뒤 쿠폰을 발행할 수 있습니다." });
    if (input.status === "active" && !await hasActiveStoreSubscription(access.db, access.storeId)) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "사업자 정기구독이 유효하지 않아 신규 쿠폰을 노출할 수 없습니다." });
    const result = await access.db.transaction(async tx => {
      const [lockedStore] = await tx.select({ id: stores.id, category: stores.category }).from(stores).where(and(
        eq(stores.id, access.storeId), eq(stores.accountId, access.accountId),
      )).limit(1).for("update");
      if (!lockedStore) throw new TRPCError({ code: "NOT_FOUND", message: "매장을 찾을 수 없습니다." });
      const [coupon] = await tx.select().from(coupons).where(and(
        eq(coupons.publicId, input.couponPublicId), eq(coupons.storeId, access.storeId), eq(coupons.accountId, access.accountId),
      )).limit(1).for("update");
      if (!coupon) throw new TRPCError({ code: "NOT_FOUND", message: "쿠폰을 찾을 수 없습니다." });
      const stagingMode = await getStagingModeForRequest(ctx.user.openId, ctx.req.headers.host);
      if (input.status === "active" && !isAdultCouponAllowedByStagingMode(stagingMode, coupon.isAdultOnly || deriveAdultRestricted(lockedStore.category, coupon.minorRestricted))) {
        throw new TRPCError({ code: "FORBIDDEN", message: "일반 쿠폰 모드에서는 성인 대상 쿠폰을 발행할 수 없습니다. 성인 쿠폰 모드로 다시 들어와 주세요." });
      }
      if (input.status === "active" && requiresHeadquartersCouponReview(coupon.couponType, coupon.freeDistributionMode) && coupon.freeDistributionStatus !== "approved") {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: "본사 부담 무료 발행은 관리자 승인 후 발행할 수 있습니다." });
      }
      if (input.status === "active" && (coupon.adultApprovalStatus === "rejected" || coupon.freeDistributionStatus === "rejected")) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: "반려된 쿠폰은 수정 후 새로 등록해 주세요." });
      }
      if (input.status === "active" && coupon.adminPausedAt) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "관리자가 중지한 쿠폰은 관리자 해제 후 다시 발행할 수 있습니다." });
      if (input.status === "active" && coupon.couponType === "meetup") {
        const now = new Date();
        const [membership] = await tx.select({ id: storeMemberships.id }).from(storeMemberships).where(and(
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
      const noNewIssueSlots = coupon.status !== "paused" && !hasCouponIssueCapacity(coupon);
      if (input.status === "active" && (coupon.endsOn.toISOString().slice(0, 10) < seoulDateKey()
        || noNewIssueSlots || coupon.redeemedCount >= coupon.quantity)) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: "종료됐거나 신규 발급 슬롯 또는 PIN 사용 한도가 소진된 쿠폰은 활성화할 수 없습니다." });
      }
      const now = new Date();
      let newHeldAmount = coupon.walletHeldAmount;
      let releasedAmount = 0;
      if (input.status === "active") {
        const holdAmount = couponHoldShortfallKrw({
          quantity: coupon.quantity,
          redeemedCount: coupon.redeemedCount,
          held: coupon.walletHeldAmount,
          settled: coupon.walletSettledAmount,
          released: coupon.walletReleasedAmount,
          couponType: coupon.couponType,
          discountMode: coupon.discountMode,
          freeDistributionMode: coupon.freeDistributionMode,
        });
        if (holdAmount > 0) {
          const [wallet] = await tx.select().from(businessWalletBalances).where(eq(businessWalletBalances.storeId, access.storeId)).limit(1).for("update");
          if (!wallet || wallet.accountId !== access.accountId || wallet.availableBalance < holdAmount) {
            throw new TRPCError({ code: "PRECONDITION_FAILED", message: "쿠폰 발행에 필요한 사업자 지갑 잔액이 부족합니다." });
          }
          const [walletUpdate] = await tx.update(businessWalletBalances).set({
            availableBalance: sql`${businessWalletBalances.availableBalance} - ${holdAmount}`,
            lockedBalance: sql`${businessWalletBalances.lockedBalance} + ${holdAmount}`,
          }).where(and(eq(businessWalletBalances.id, wallet.id), gte(businessWalletBalances.availableBalance, holdAmount)));
          if (walletUpdate.affectedRows !== 1) throw new TRPCError({ code: "CONFLICT", message: "사업자 지갑 잔액이 바뀌었습니다. 다시 시도해 주세요." });
          await tx.insert(businessCouponWalletLedger).values({
            publicId: newPublicId(), accountId: access.accountId, storeId: access.storeId, couponId: coupon.id,
            actorUserId: ctx.user.id, entryType: "hold", amount: holdAmount, availableDelta: -holdAmount,
            lockedDelta: holdAmount, idempotencyKey: `coupon:${coupon.publicId}:hold:${coupon.walletHeldAmount + holdAmount}`,
          });
          newHeldAmount += holdAmount;
        }
      }
      releasedAmount = couponTerminalReleaseKrw(input.status, coupon.walletHeldAmount, coupon.walletSettledAmount, coupon.walletReleasedAmount);
      if (releasedAmount > 0) {
        const [wallet] = await tx.select().from(businessWalletBalances).where(eq(businessWalletBalances.storeId, access.storeId)).limit(1).for("update");
        if (!wallet || wallet.accountId !== access.accountId || wallet.lockedBalance < releasedAmount) {
          throw new TRPCError({ code: "CONFLICT", message: "쿠폰 예치 지갑 잔액을 안전하게 반환할 수 없습니다." });
        }
        const [walletUpdate] = await tx.update(businessWalletBalances).set({
          availableBalance: sql`${businessWalletBalances.availableBalance} + ${releasedAmount}`,
          lockedBalance: sql`${businessWalletBalances.lockedBalance} - ${releasedAmount}`,
        }).where(and(eq(businessWalletBalances.id, wallet.id), gte(businessWalletBalances.lockedBalance, releasedAmount)));
        if (walletUpdate.affectedRows !== 1) throw new TRPCError({ code: "CONFLICT", message: "쿠폰 예치 지갑 잔액이 바뀌었습니다. 다시 시도해 주세요." });
        await tx.insert(businessCouponWalletLedger).values({
          publicId: newPublicId(), accountId: access.accountId, storeId: access.storeId, couponId: coupon.id,
          actorUserId: ctx.user.id, entryType: "release", amount: releasedAmount, availableDelta: releasedAmount,
          lockedDelta: -releasedAmount, idempotencyKey: `coupon:${coupon.publicId}:release`,
        });
      }
      const [store] = await tx.select({ category: stores.category }).from(stores).where(and(
        eq(stores.id, access.storeId), eq(stores.accountId, access.accountId),
      )).limit(1);
      const adultPending = requiresAdultOnlyCouponReview(isAdultCouponReviewCategory(store?.category))
        && coupon.adultApprovalStatus === "pending_approval";
      const [updated] = await tx.update(coupons).set({
        status: input.status, updatedByUserId: ctx.user.id, walletHeldAmount: newHeldAmount,
        walletReleasedAmount: coupon.walletReleasedAmount + releasedAmount,
        ...(input.status === "ended" || input.status === "closed" ? { remaining: 0 } : {}),
        ...(input.status === "active" ? { liveAt: coupon.liveAt ?? now, adultReviewDueAt: adultPending ? coupon.adultReviewDueAt ?? adultReviewDeadline(now) : coupon.adultReviewDueAt } : {}),
      }).where(and(eq(coupons.id, coupon.id), eq(coupons.status, coupon.status)));
      if (updated.affectedRows !== 1) throw new TRPCError({ code: "CONFLICT", message: "쿠폰 상태가 바뀌었습니다. 새로고침 후 다시 시도해 주세요." });
      await writeAuditEvent(tx as never, ctx.user.id, access.accountId, access.storeId, "coupon.status_changed", "coupon", coupon.publicId, { from: coupon.status, to: input.status, heldAmount: newHeldAmount - coupon.walletHeldAmount, releasedAmount });
      return { ok: true, status: input.status };
    });
    emitBusinessDomainEvent({ entity: "coupon", action: input.status, couponPublicId: input.couponPublicId, storePublicId: input.storePublicId });
    return result;
  }),

  claim: protectedProcedure.input(z.object({
    couponPublicId: publicId,
    idempotencyKey,
    selectedDongCode: z.string().trim().refine(isAdminRegionCode, "선택된 동네는 정본 10자리 행정동 코드여야 합니다.").optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await requireDatabase();
    const [record] = await db.select({ coupon: coupons, store: stores, verificationStatus: businessAccounts.verificationStatus }).from(coupons)
      .innerJoin(stores, and(eq(coupons.storeId, stores.id), eq(coupons.accountId, stores.accountId)))
      .innerJoin(businessAccounts, eq(stores.accountId, businessAccounts.id))
      .where(eq(coupons.publicId, input.couponPublicId)).limit(1);
    if (!record) throw new TRPCError({ code: "NOT_FOUND", message: "쿠폰을 찾을 수 없습니다." });
    const { coupon, store } = record;
    if (coupon.couponType === "trial") throw new TRPCError({ code: "PRECONDITION_FAILED", message: "체험단 보상은 모집 신청 및 사업자 직접 선발 절차에서만 지급됩니다." });
    if (!couponBelongsToScope(coupon, { accountId: store.accountId, storeId: store.id })) {
      throw new TRPCError({ code: "NOT_FOUND", message: "쿠폰을 찾을 수 없습니다." });
    }
    if (record.verificationStatus !== "verified") throw new TRPCError({ code: "PRECONDITION_FAILED", message: "사업자 인증을 완료한 매장의 쿠폰만 받을 수 있습니다." });
    if (coupon.couponType === "meetup") {
      const now = new Date();
      const [membership] = await db.select({ id: storeMemberships.id }).from(storeMemberships).where(and(
        eq(storeMemberships.storeId, store.id), eq(storeMemberships.status, "active"), lte(storeMemberships.startsAt, now),
        or(isNull(storeMemberships.endsAt), gt(storeMemberships.endsAt, now)),
      )).limit(1);
      if (!membership) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "월 정회원 구독이 유효하지 않아 모임 상시 노출 쿠폰을 받을 수 없습니다." });
    }
    const [sameKey] = await db.select().from(couponClaims).where(and(
      eq(couponClaims.consumerUserId, ctx.user.id), eq(couponClaims.idempotencyKey, input.idempotencyKey),
      eq(couponClaims.storeId, store.id),
    )).limit(1);
    if (sameKey) {
      if (sameKey.couponId !== coupon.id) throw new TRPCError({ code: "CONFLICT", message: "같은 요청 키가 다른 쿠폰에 사용되었습니다." });
      return { publicId: sameKey.publicId, status: sameKey.status, replayed: true };
    }
    if (!await hasActiveStoreSubscription(db, store.id)) {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "사업자 정기구독이 종료되어 신규 쿠폰 다운로드를 할 수 없습니다." });
    }
    if (requiresHeadquartersCouponReview(coupon.couponType, coupon.freeDistributionMode) && coupon.freeDistributionStatus !== "approved") {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "본사 부담 무료 발행 쿠폰은 관리자 승인 후 받을 수 있습니다." });
    }
    if (coupon.status !== "active" || coupon.startsOn.toISOString().slice(0, 10) > seoulDateKey() || coupon.endsOn.toISOString().slice(0, 10) < seoulDateKey() || !hasCouponIssueCapacity(coupon)) {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "현재 받을 수 없는 쿠폰입니다." });
    }
    const [profile] = await db.select({
      phoneCiphertext: consumerProfiles.phoneCiphertext,
      phoneVerifiedAt: consumerProfiles.phoneVerifiedAt,
      gender: consumerProfiles.gender,
      ageBand: consumerProfiles.ageBand,
    }).from(consumerProfiles).where(eq(consumerProfiles.userId, ctx.user.id)).limit(1);
    if (!profile) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "쿠폰을 받기 전에 휴대폰 본인인증과 프로필 설정을 완료해 주세요." });
    const adultRestricted = deriveAdultRestricted(store.category, coupon.minorRestricted) || coupon.isAdultOnly;
    if (adultRestricted && !await isVerifiedAdultPhoneUser(ctx.user.openId, ctx.req.headers.host)) {
      throw new TRPCError({ code: "FORBIDDEN", message: "다날 성인 본인인증이 확인된 만 19세 이상 계정만 받을 수 있는 쿠폰입니다." });
    }
    const [businessMembership] = await db.select({ id: businessAccountMembers.id }).from(businessAccountMembers).where(and(
      eq(businessAccountMembers.accountId, coupon.accountId), eq(businessAccountMembers.userId, ctx.user.id),
    )).limit(1);
    assertConsumerCouponClaimEligibility(profile, Boolean(businessMembership));
    if (coupon.targetGender !== "all" && profile.gender !== coupon.targetGender) throw new TRPCError({ code: "FORBIDDEN", message: "이 쿠폰은 선택하신 성별 조건에 해당하지 않습니다." });
    const targetAges = (coupon.targetAges ?? []) as string[];
    if (targetAges.length > 0 && !targetAges.includes("all") && !targetAges.includes(profile.ageBand)) throw new TRPCError({ code: "FORBIDDEN", message: "이 쿠폰은 선택하신 연령대 조건에 해당하지 않습니다." });
    const claimDongCode = input.selectedDongCode ?? null;
    if (!businessCouponTargetMatchesClaim(coupon.targetRegions, claimDongCode, coupon.couponType, store.dongCode)) {
      throw new TRPCError({ code: "FORBIDDEN", message: "이 쿠폰은 선택하신 지역 대상이 아닙니다." });
    }
    const monthKey = seoulMonthKey();
    const [monthlyClaim] = await db.select().from(couponClaims).where(and(
      eq(couponClaims.couponId, coupon.id), eq(couponClaims.storeId, store.id),
      eq(couponClaims.consumerUserId, ctx.user.id), eq(couponClaims.monthKey, monthKey),
    )).limit(1);
    if (monthlyClaim) throw new TRPCError({ code: "CONFLICT", message: "같은 매장의 동일 쿠폰은 이번 달에 이미 받았습니다." });
    const claimPublicId = newPublicId();
    const distributionLimit = couponDistributionCapacity(coupon.quantity, coupon.distributionMultiplier, coupon.freeDistributionMode);
    try {
      await db.transaction(async tx => {
        const [issued] = await tx.update(coupons).set({
          issuedCount: sql`${coupons.issuedCount} + 1`,
          remaining: sql`${coupons.remaining} - 1`,
        }).where(and(
          eq(coupons.id, coupon.id), eq(coupons.storeId, store.id), eq(coupons.accountId, store.accountId),
          eq(coupons.status, "active"), gte(coupons.remaining, 1),
          sql`${coupons.issuedCount} < ${distributionLimit}`,
        ));
        if (issued.affectedRows !== 1) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "쿠폰 배포 목표 수량에 도달했습니다." });
        await tx.insert(couponClaims).values({ publicId: claimPublicId, couponId: coupon.id, storeId: coupon.storeId, consumerUserId: ctx.user.id, monthKey, status: "available", idempotencyKey: input.idempotencyKey });
        await writeAuditEvent(tx as never, ctx.user.id, coupon.accountId, coupon.storeId, "coupon.claimed", "coupon_claim", claimPublicId);
      });
    } catch (error) {
      if ((error as { code?: string }).code === "ER_DUP_ENTRY") {
        const [replay] = await db.select().from(couponClaims).where(and(
          eq(couponClaims.consumerUserId, ctx.user.id), eq(couponClaims.idempotencyKey, input.idempotencyKey),
          eq(couponClaims.storeId, store.id),
        )).limit(1);
        if (replay && replay.couponId === coupon.id) return { publicId: replay.publicId, status: replay.status, replayed: true };
        throw new TRPCError({ code: "CONFLICT", message: "같은 쿠폰은 월 1회만 받을 수 있거나 요청 키가 이미 사용되었습니다." });
      }
      throw error;
    }
    return { publicId: claimPublicId, status: "available", replayed: false };
  }),

  redeem: protectedProcedure.input(z.object({ storePublicId: publicId, claimPublicId: publicId, pin: z.string().regex(STORE_PIN_REGEX), idempotencyKey })).mutation(async ({ ctx, input }) => {
    const access = await requireStoreAccess(ctx.user.id, input.storePublicId, "write");
    const scope: StoreTenantScope = { accountId: access.accountId, storeId: access.storeId };
    const outcome = await access.db.transaction(async tx => {
      const actions: ScopedPinWorkflowActions<RedemptionScopeSnapshot, RedemptionResult> = {
        lockStoreForAuthenticatedAccount: async tenant => {
          const [lockedStore] = await tx.select({ id: stores.id }).from(stores).where(and(
            eq(stores.id, tenant.storeId), eq(stores.accountId, tenant.accountId),
          )).for("update");
          return Boolean(lockedStore);
        },
        loadScope: async claimPublicId => {
          const [record] = await tx.select({ claim: couponClaims, coupon: coupons, store: stores, businessAccount: businessAccounts })
            .from(couponClaims)
            .innerJoin(coupons, eq(couponClaims.couponId, coupons.id))
            .innerJoin(stores, eq(couponClaims.storeId, stores.id))
            .innerJoin(businessAccounts, eq(stores.accountId, businessAccounts.id))
            .where(eq(couponClaims.publicId, claimPublicId)).limit(1);
          if (!record) return null;
          return {
            claim: record.claim,
            coupon: record.coupon,
            store: { storeId: record.store.id, accountId: record.store.accountId },
            adultRestricted: deriveAdultRestricted(record.store.category, record.coupon.minorRestricted) || record.coupon.isAdultOnly,
            businessAccountId: record.businessAccount.id,
          };
        },
        findReplay: async (snapshot, actorUserId, idempotencyKey) => {
          const [prior] = await tx.select().from(couponRedemptions).where(and(
            eq(couponRedemptions.storeId, scope.storeId), eq(couponRedemptions.idempotencyKey, idempotencyKey),
          )).limit(1);
          if (!prior) return null;
          if (prior.redeemedByUserId !== actorUserId) throw new TRPCError({ code: "CONFLICT", message: "같은 요청 키가 다른 사용자에 의해 사용되었습니다." });
          if (prior.claimId !== snapshot.claim.id) throw new TRPCError({ code: "CONFLICT", message: "같은 요청 키가 다른 쿠폰 사용에 재사용되었습니다." });
          return { publicId: prior.publicId, replayed: true };
        },
        assertRedeemable: async (snapshot, now) => {
          if (snapshot.claim.status !== "available") throw new TRPCError({ code: "CONFLICT", message: "이미 사용됐거나 사용할 수 없는 쿠폰입니다." });
          const today = seoulDateKey(now);
          const pausedForNewClaims = snapshot.coupon.status !== "active" && !(snapshot.coupon.status === "paused" && !snapshot.coupon.adminPausedAt);
          if (pausedForNewClaims || snapshot.coupon.adminPausedAt || snapshot.coupon.redeemedCount >= snapshot.coupon.quantity
            || snapshot.coupon.startsOn.toISOString().slice(0, 10) > today || snapshot.coupon.endsOn.toISOString().slice(0, 10) < today) {
            throw new TRPCError({ code: "PRECONDITION_FAILED", message: "쿠폰이 활성 상태가 아니거나 사용 기간이 아닙니다." });
          }
          if (snapshot.adultRestricted) {
            const [identity] = await tx.select({
              ageBand: consumerPhoneIdentities.ageBand,
              identitySource: consumerPhoneIdentities.identitySource,
              verifiedAt: consumerPhoneIdentities.verifiedAt,
              userOpenId: consumerPhoneIdentities.userOpenId,
            }).from(consumerPhoneIdentities)
              .innerJoin(users, eq(consumerPhoneIdentities.userOpenId, users.openId))
              .where(eq(users.id, snapshot.claim.consumerUserId)).limit(1);
            const adultAgeBand = Boolean(identity && ["19_29", "30_39", "40_49", "50_59", "60_PLUS"].includes(identity.ageBand));
            const trustedProviderIdentity = identity?.identitySource === "provider" && Boolean(identity.verifiedAt);
            if (!adultAgeBand || !trustedProviderIdentity) {
              throw new TRPCError({ code: "FORBIDDEN", message: "19세 이상 본인인증이 확인된 쿠폰 소지자만 사용할 수 있습니다." });
            }
          }
        },
        readRecentFailures: async (tenant, actorUserId, windowStartedAt) => {
          const [actorFailures] = await tx.select({ total: count() }).from(storePinAttempts).where(and(
            eq(storePinAttempts.storeId, tenant.storeId), eq(storePinAttempts.actorUserId, actorUserId),
            eq(storePinAttempts.succeeded, false), gte(storePinAttempts.createdAt, windowStartedAt),
          ));
          const [storeFailures] = await tx.select({ total: count() }).from(storePinAttempts).where(and(
            eq(storePinAttempts.storeId, tenant.storeId), eq(storePinAttempts.succeeded, false),
            gte(storePinAttempts.createdAt, windowStartedAt),
          ));
          return { actorFailureCount: Number(actorFailures?.total ?? 0), storeFailureCount: Number(storeFailures?.total ?? 0) };
        },
        verifyPin: async (storeId, pin) => {
          const [pinRow] = await tx.select().from(storePins).where(eq(storePins.storeId, storeId)).limit(1);
          return Boolean(pinRow && await verifyPin(pin, pinRow.pinHash));
        },
        recordAttempt: async (tenant, actorUserId, succeeded, attemptedAt) => {
          await tx.insert(storePinAttempts).values({ storeId: tenant.storeId, actorUserId, succeeded, createdAt: attemptedAt });
        },
        redeem: async (snapshot, actorUserId, idempotencyKey) => {
          const chargeAmount = couponIssueHoldKrw({ quantity: 1, couponType: snapshot.coupon.couponType, discountMode: snapshot.coupon.discountMode, freeDistributionMode: snapshot.coupon.freeDistributionMode });
          const unredeemedHold = couponUnredeemedHoldKrw(snapshot.coupon.walletHeldAmount, snapshot.coupon.walletSettledAmount, snapshot.coupon.walletReleasedAmount);
          if (chargeAmount > 0 && unredeemedHold < chargeAmount) {
            throw new TRPCError({ code: "PRECONDITION_FAILED", message: "이 쿠폰의 미정산 발행 예치금이 부족하여 사용할 수 없습니다." });
          }
          if (!couponRedemptionCanProceed({ redeemedCount: snapshot.coupon.redeemedCount, quantity: snapshot.coupon.quantity, status: "active", adminPausedAt: snapshot.coupon.adminPausedAt })) {
            throw new TRPCError({ code: "PRECONDITION_FAILED", message: "쿠폰의 사용 가능 수량이 소진되었습니다." });
          }
          const redemptionPublicId = newPublicId();
          const [claimUpdate] = await tx.update(couponClaims).set({ status: "redeemed" }).where(and(
            eq(couponClaims.id, snapshot.claim.id), eq(couponClaims.publicId, input.claimPublicId),
            eq(couponClaims.couponId, snapshot.coupon.id), eq(couponClaims.storeId, scope.storeId),
            eq(couponClaims.status, "available"),
          ));
          if (claimUpdate.affectedRows !== 1) throw new TRPCError({ code: "CONFLICT", message: "쿠폰이 이미 처리되었습니다." });
          const nextRedeemedCount = snapshot.coupon.redeemedCount + 1;
          const finalRedemption = nextRedeemedCount >= snapshot.coupon.quantity;
          const [couponUpdate] = await tx.update(coupons).set({
            updatedByUserId: actorUserId,
            redeemedCount: sql`${coupons.redeemedCount} + 1`,
            ...(finalRedemption ? { status: "closed" as const, remaining: 0 } : {}),
            ...(chargeAmount > 0 ? { walletSettledAmount: sql`${coupons.walletSettledAmount} + ${chargeAmount}` } : {}),
          }).where(and(
            eq(coupons.id, snapshot.coupon.id), eq(coupons.storeId, scope.storeId), eq(coupons.accountId, scope.accountId),
            inArray(coupons.status, ["active", "paused"]), isNull(coupons.adminPausedAt),
            lt(coupons.redeemedCount, coupons.quantity),
          ));
          if (couponUpdate.affectedRows !== 1) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "쿠폰이 비활성 상태로 변경되어 사용할 수 없습니다." });
          let redemptionId: number | undefined;
          const [insertedRedemption] = await tx.insert(couponRedemptions).values({
            publicId: redemptionPublicId, couponId: snapshot.coupon.id, claimId: snapshot.claim.id,
            storeId: scope.storeId, redeemedByUserId: actorUserId, idempotencyKey,
            benefitAmount: snapshot.coupon.discountValue,
          }).$returningId();
          redemptionId = insertedRedemption?.id;
          if (chargeAmount > 0) {
            const [wallet] = await tx.select().from(businessWalletBalances).where(eq(businessWalletBalances.storeId, scope.storeId)).limit(1).for("update");
            if (!wallet || wallet.accountId !== scope.accountId || wallet.lockedBalance < chargeAmount) {
              throw new TRPCError({ code: "CONFLICT", message: "쿠폰 예치 지갑 잔액이 일치하지 않습니다." });
            }
            const [walletUpdate] = await tx.update(businessWalletBalances).set({ lockedBalance: sql`${businessWalletBalances.lockedBalance} - ${chargeAmount}` })
              .where(and(eq(businessWalletBalances.id, wallet.id), gte(businessWalletBalances.lockedBalance, chargeAmount)));
            if (walletUpdate.affectedRows !== 1) throw new TRPCError({ code: "CONFLICT", message: "쿠폰 예치 지갑 잔액이 변경되었습니다." });
            await tx.insert(businessCouponWalletLedger).values({
              publicId: newPublicId(), accountId: scope.accountId, storeId: scope.storeId, couponId: snapshot.coupon.id,
              redemptionId, actorUserId, entryType: "settlement", amount: chargeAmount, availableDelta: 0,
              lockedDelta: -chargeAmount, idempotencyKey: `coupon:${snapshot.coupon.publicId}:redemption:${snapshot.claim.publicId}`,
            });
          }
          await writeAuditEvent(tx as never, actorUserId, scope.accountId, scope.storeId, "coupon.redeemed", "coupon_redemption", redemptionPublicId, { couponPublicId: snapshot.coupon.publicId, settledAmount: chargeAmount, redeemedCount: nextRedeemedCount, closed: finalRedemption });
          return { publicId: redemptionPublicId, replayed: false };
        },
      };
      return runScopedPinWorkflow(actions, {
        scope,
        claimPublicId: input.claimPublicId,
        actorUserId: ctx.user.id,
        pin: input.pin,
        idempotencyKey: input.idempotencyKey,
        now: () => new Date(),
      });
    });

    if (outcome.kind === "not_found") throw new TRPCError({ code: "NOT_FOUND", message: "이 매장에서 사용할 쿠폰을 찾을 수 없습니다." });
    if (outcome.kind === "rate_limited") throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "PIN 오류 횟수가 많습니다. 15분 뒤 다시 시도해 주세요." });
    if (outcome.kind === "invalid_pin") throw new TRPCError({ code: "FORBIDDEN", message: "매장 PIN이 일치하지 않습니다." });
    if (!outcome.value.replayed) emitBusinessDomainEvent({ entity: "wallet", action: "redeemed", claimPublicId: input.claimPublicId, storePublicId: input.storePublicId });
    return outcome.value;
  }),

  setPin: protectedProcedure.input(z.object({ storePublicId: publicId, pin: z.string().regex(STORE_PIN_REGEX) })).mutation(async ({ ctx, input }) => {
    const access = await requireStoreAccess(ctx.user.id, input.storePublicId, "manage");
    const pinHash = await hashPin(input.pin);
    await access.db.insert(storePins).values({ storeId: access.storeId, pinHash, updatedByUserId: ctx.user.id })
      .onDuplicateKeyUpdate({ set: { pinHash, updatedByUserId: ctx.user.id, updatedAt: new Date() } });
    await writeAuditEvent(access.db, ctx.user.id, access.accountId, access.storeId, "store.pin_updated", "store_pin", input.storePublicId);
    return { ok: true };
  }),

  pinStatus: protectedProcedure.input(z.object({ storePublicId: publicId })).query(async ({ ctx, input }) => {
    const access = await requireStoreAccess(ctx.user.id, input.storePublicId, "write");
    const [pin] = await access.db.select({ storeId: storePins.storeId }).from(storePins).where(eq(storePins.storeId, access.storeId)).limit(1);
    return { isSet: Boolean(pin) };
  }),

  redemptionHistory: protectedProcedure.input(z.object({ storePublicId: publicId })).query(async ({ ctx, input }) => {
    const access = await requireStoreAccess(ctx.user.id, input.storePublicId, "read");
    return access.db.select({ publicId: couponRedemptions.publicId, couponPublicId: coupons.publicId, couponTitle: coupons.title, benefitAmount: couponRedemptions.benefitAmount, redeemedAt: couponRedemptions.createdAt })
      .from(couponRedemptions).innerJoin(stores, eq(couponRedemptions.storeId, stores.id)).innerJoin(coupons, and(
        eq(couponRedemptions.couponId, coupons.id), eq(couponRedemptions.storeId, coupons.storeId),
        eq(coupons.accountId, stores.accountId),
      ))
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
    }).from(couponClaims).innerJoin(stores, eq(couponClaims.storeId, stores.id)).innerJoin(coupons, and(
      eq(couponClaims.couponId, coupons.id), eq(couponClaims.storeId, coupons.storeId),
      eq(coupons.accountId, stores.accountId),
    ))
      .where(and(eq(couponClaims.storeId, access.storeId), eq(couponClaims.status, input.status)))
      .orderBy(desc(couponClaims.createdAt)).limit(input.limit);
  }),
  reviewsForStore: protectedProcedure.input(z.object({ storePublicId: publicId })).query(async ({ ctx, input }) => {
    const access = await requireStoreAccess(ctx.user.id, input.storePublicId, "read");
    const reviewFilter = and(eq(businessCouponReviews.storeId, access.storeId), isNull(businessCouponReviews.deletedAt));
    const [rows, [summary]] = await Promise.all([
      access.db.select({
        publicId: businessCouponReviews.publicId,
        couponPublicId: coupons.publicId,
        couponTitle: coupons.title,
        rating: businessCouponReviews.rating,
        tags: businessCouponReviews.tags,
        text: businessCouponReviews.text,
        createdAt: businessCouponReviews.createdAt,
      }).from(businessCouponReviews).innerJoin(coupons, and(
        eq(businessCouponReviews.couponId, coupons.id), eq(businessCouponReviews.storeId, coupons.storeId),
      )).where(reviewFilter).orderBy(desc(businessCouponReviews.createdAt)).limit(100),
      access.db.select({ rating: sql<number>`avg(${businessCouponReviews.rating})`, reviewCount: count() })
        .from(businessCouponReviews).where(reviewFilter),
    ]);
    return {
      reviews: rows.map(row => ({ ...row, createdAt: row.createdAt.toISOString(), authorName: `동네이웃 ${row.publicId.slice(0, 4).toUpperCase()}` })),
      summary: { rating: Math.round(Number(summary?.rating ?? 0) * 10) / 10, reviewCount: Number(summary?.reviewCount ?? 0) },
    };
  }),
});
