import crypto from "node:crypto";
import { and, asc, desc, eq, gte, inArray, isNull, lt, sql } from "drizzle-orm";
import { formatAdminRegionShortLabel } from "@tinkerbell/region-picker/regions";
import type { ConsumerCouponDto, ConsumerCouponMediaDto, ConsumerCouponReviewDto, ConsumerPartnerStoreDto, UsageType, UserCouponDto } from "../shared/integration-contract";
import { businessAccounts, businessStores as stores, businessStoreAssets as storeAssets, businessStoreSubscriptions as storeSubscriptions, businessStoreMemberships as storeMemberships, businessCoupons as coupons, businessTrialCampaigns as trialCampaigns, businessCouponClaims as couponClaims, businessCouponRedemptions as couponRedemptions, businessCouponReviews, consumerFavoriteCoupons, consumerFavoriteStores, users } from "../drizzle/schema";
import { getDb } from "./db";
import { storageGetSignedUrl } from "../../merchant/server/storage";
import { CONSUMER_NON_MEMBER_BENEFIT_LIMIT_KRW, calculateFreeCouponBenefitKrw, koreaMonthKey } from "../../shared/free-distribution-policy";
import { requiresHeadquartersCouponReview } from "../../shared/coupon-moderation-policy";
import { couponDistributionCapacity, couponIssueCountersAfterClaim, hasCouponIssueCapacity } from "../../shared/coupon-inventory";
import { consumerBusinessOfferKey, consumerBusinessRegistrationHashForClaim, consumerProductPriceKey, kstMonthBounds } from "../shared/consumer-coupon-policy";
import { couponTargetMatchesConsumerBrowseSelection, couponTargetMatchesConsumerDong, projectConsumerCouponTarget, readConsumerCouponTarget } from "./coupon-region-target";
import { RepositoryError } from "./consumer-repository";
import { canConsumerBrowsePartnerStore } from "./partner-store-access";
import { localStagingMediaUrl } from "../../server/staging/local-media";
import { isStoreAdultRestricted } from "../../shared/store-category";

/** Production repository surface intentionally limited to the coupon/wallet methods mounted by Consumer routes. */
export type SharedBusinessCouponRepository = {
  listCoupons: (filters: { regionCodes?: string[]; category?: string; usageType?: UsageType; memberOnly?: boolean; isVerifiedAdult?: boolean; isVerifiedMinor?: boolean; isPremium?: boolean; userId: string }) => Promise<ConsumerCouponDto[]>;
  listFavoriteCoupons: (userOpenId: string, isVerifiedAdult?: boolean) => Promise<ConsumerCouponDto[]>;
  listFavoriteStores: (userOpenId: string, isVerifiedAdult?: boolean) => Promise<ConsumerFavoriteStoreDto[]>;
  listPartnerStores: (regionCodes: string[], isVerifiedAdult?: boolean) => Promise<ConsumerPartnerStoreDto[]>;
  listCouponReviews: (couponPublicId: string, userOpenId?: string) => Promise<ConsumerCouponReviewDto[]>;
  listReviewsForStore: (storeId: number) => Promise<ConsumerCouponReviewDto[]>;
  createCouponReview: (userOpenId: string, claimPublicId: string, input: { rating: number; tags: string[]; text: string }) => Promise<ConsumerCouponReviewDto>;
  deleteCouponReview: (userOpenId: string, reviewPublicId: string) => Promise<{ couponPublicId: string; storePublicId: string; deleted: boolean }>;
  claimCoupon: (userId: string, couponId: string, options: { visitDate?: string; pickupTime?: string; partySize?: number; isPremium?: boolean; isVerifiedAdult?: boolean; isVerifiedMinor?: boolean; idempotencyKey?: string; regionCodes?: string[] }) => Promise<UserCouponDto>;
  returnCoupon: (userId: string, userCouponId: string) => Promise<UserCouponDto>;
  useCoupon: (userId: string, userCouponId: string, pin: string | undefined, qrToken: string | undefined, usageType: UsageType, verificationMethod?: "MERCHANT_PIN" | "QR") => Promise<UserCouponDto>;
  listUserCoupons: (userId: string, isVerifiedAdult?: boolean) => Promise<UserCouponDto[]>;
};

export type ConsumerFavoriteStoreDto = {
  publicId: string;
  name: string;
  category: string;
  province: string;
  district: string;
  dong: string;
};

export type StagingCouponVisibilityDiagnostics = {
  rawCouponCount: number;
  linkedCouponCount: number;
  missingStoreCount: number;
  missingBusinessAccountCount: number;
  missingSubscriptionCount: number;
  byCouponType: Record<string, number>;
  byCouponStatus: Record<string, number>;
  byBusinessVerificationStatus: Record<string, number>;
  byStoreActive: Record<string, number>;
  bySubscriptionState: Record<string, number>;
  claimableRows: number;
  rowsWithoutTarget: number;
  targetValueTypeCounts: Record<string, number>;
  adultVisibleByStoreRegion: Record<string, number>;
  minorVisibleByStoreRegion: Record<string, number>;
  nonMemberVisibleByStoreRegion: Record<string, number>;
};

type CouponJoin = {
  coupon: typeof coupons.$inferSelect;
  store: typeof stores.$inferSelect;
  account: typeof businessAccounts.$inferSelect;
  subscription?: typeof storeSubscriptions.$inferSelect | null;
};
type PartnerStoreJoin = CouponJoin & { membership: typeof storeMemberships.$inferSelect };
type ClaimJoin = CouponJoin & { claim: typeof couponClaims.$inferSelect };
type SharedCouponDb = NonNullable<Awaited<ReturnType<typeof getDb>>>;
type CouponMediaProjection = { mediaItems: ConsumerCouponMediaDto[]; storeImageUrl?: string };
type StoreReviewSummary = { rating: number; reviewCount: number };

export function projectCouponInventory(coupon: Pick<CouponJoin["coupon"], "quantity" | "distributionMultiplier" | "freeDistributionMode" | "remaining">) {
  return {
    totalQuantity: couponDistributionCapacity(coupon.quantity, coupon.distributionMultiplier, coupon.freeDistributionMode),
    remainingQuantity: coupon.remaining,
  };
}

const UNKNOWN_HOURS = { open: "00:00", close: "00:00" } as const;
const SAFE_CONTACT = "매장 연락처는 매장 앱에서 확인해 주세요.";
const UNKNOWN_CLOSED_DAY = "정보 없음";
const AGE_RESTRICTED_MESSAGE = "휴대폰 본인확인이 완료된 성인만 받을 수 있는 쿠폰입니다.";
const NOT_FOUND_MESSAGE = "쿠폰을 찾을 수 없습니다.";
const MONTHLY_LIMIT_MESSAGE = "같은 사업자등록번호의 동일 상품·정상가격 쿠폰은 한국시간 기준 한 달에 한 번만 받을 수 있습니다.";
const signedMediaUrlCache = new Map<string, { url: string; expiresAt: number }>();

function requireDb(db: Awaited<ReturnType<typeof getDb>>) {
  if (!db) throw new Error("데이터베이스 연결을 사용할 수 없습니다.");
  return db;
}

function dateKey(value: Date | string): string {
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.toISOString().slice(0, 10) : "";
  return typeof value === "string" ? value.slice(0, 10) : "";
}

function seoulDateKey(value = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(value);
  const year = parts.find(part => part.type === "year")?.value;
  const month = parts.find(part => part.type === "month")?.value;
  const day = parts.find(part => part.type === "day")?.value;
  return year && month && day ? `${year}-${month}-${day}` : "";
}

function couponTarget(coupon: typeof coupons.$inferSelect, store: typeof stores.$inferSelect) {
  return readConsumerCouponTarget(coupon.targetRegions, undefined, coupon.couponType, store.dongCode);
}

function isAdultRestricted(coupon: typeof coupons.$inferSelect, store: typeof stores.$inferSelect): boolean {
  return isStoreAdultRestricted(store.category, coupon.minorRestricted) || coupon.isAdultOnly;
}

function isAdminReviewApproved(coupon: typeof coupons.$inferSelect): boolean {
  if (requiresHeadquartersCouponReview(coupon.couponType, coupon.freeDistributionMode)
    && coupon.freeDistributionStatus !== "approved" && coupon.freeDistributionStatus !== "sent") return false;
  return true;
}

function isStoreSubscriptionActive(subscription: typeof storeSubscriptions.$inferSelect | null | undefined, now: Date): boolean {
  if (!subscription || subscription.status !== "active" || !subscription.currentPeriodStartedAt || !subscription.currentPeriodEndsOn) return false;
  return subscription.currentPeriodStartedAt.getTime() <= now.getTime()
    && dateKey(subscription.currentPeriodEndsOn) >= seoulDateKey(now);
}

function isMeetupMembershipActive(membership: typeof storeMemberships.$inferSelect | null | undefined, now: Date): boolean {
  if (!membership || membership.plan !== "meetup_monthly_presence" || membership.status !== "active"
    || !membership.startsAt) return false;
  return membership.startsAt.getTime() <= now.getTime()
    && (!membership.endsAt || membership.endsAt.getTime() > now.getTime());
}

function hasExplicitPartnerRegionTarget(value: unknown): boolean {
  return Boolean(value && typeof value === "object" && !Array.isArray(value)
    && (value as Record<string, unknown>).targetMode === "region");
}

function isCurrentlyClaimable(row: CouponJoin, now = new Date()): boolean {
  const today = seoulDateKey(now);
  return row.coupon.status === "active"
    && row.account.verificationStatus === "verified"
    && row.store.isActive
    && isStoreSubscriptionActive(row.subscription, now)
    && dateKey(row.coupon.startsOn) <= today
    && dateKey(row.coupon.endsOn) >= today
    && row.coupon.redeemedCount < row.coupon.quantity
    && hasCouponIssueCapacity(row.coupon)
    && isAdminReviewApproved(row.coupon);
}

function benefitKrw(coupon: typeof coupons.$inferSelect): number | null {
  return calculateFreeCouponBenefitKrw(coupon.discountMode, coupon.discountValue, coupon.originalPrice);
}

async function signedMediaUrl(storageKey: string): Promise<string | undefined> {
  const localUrl = localStagingMediaUrl(storageKey);
  if (localUrl) return localUrl;
  const cached = signedMediaUrlCache.get(storageKey);
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.url;
  try {
    const url = await storageGetSignedUrl(storageKey);
    signedMediaUrlCache.set(storageKey, { url, expiresAt: Date.now() + 50 * 60_000 });
    return url;
  } catch {
    return undefined;
  }
}

async function loadCouponMedia(db: SharedCouponDb, rows: CouponJoin[]): Promise<Map<number, CouponMediaProjection>> {
  const result = new Map<number, CouponMediaProjection>();
  if (!rows.length) return result;
  const storeIds = [...new Set(rows.map(row => row.store.id))];
  const assets = await db.select().from(storeAssets)
    .where(and(inArray(storeAssets.storeId, storeIds), isNull(storeAssets.deletedAt)))
    .orderBy(asc(storeAssets.displayOrder), asc(storeAssets.createdAt));
  const assetsByStore = new Map<number, typeof assets>();
  for (const asset of assets) {
    if (!asset.storeId) continue;
    const group = assetsByStore.get(asset.storeId) ?? [];
    group.push(asset);
    assetsByStore.set(asset.storeId, group);
  }
  const selectedByCoupon = rows.map(row => {
    const sameStoreAssets = (assetsByStore.get(row.store.id) ?? []).filter(asset => asset.accountId === row.account.id);
    const selectedIds = Array.isArray(row.coupon.mediaAssetPublicIds) ? row.coupon.mediaAssetPublicIds : [];
    const selectedAssets = selectedIds.flatMap(id => sameStoreAssets.filter(asset => asset.publicId === id
      && (asset.assetType === "coupon_image" || asset.assetType === "coupon_video")));
    const storePhoto = sameStoreAssets.find(asset => asset.assetType === "store_photo" && asset.isPrimary)
      ?? sameStoreAssets.find(asset => asset.assetType === "store_photo");
    return { row, selectedAssets, storePhoto };
  });
  const storageKeys = [...new Set(selectedByCoupon.flatMap(item => [
    ...item.selectedAssets.map(asset => asset.storageKey),
    ...(item.storePhoto ? [item.storePhoto.storageKey] : []),
  ]))];
  const signedUrls = new Map<string, string>();
  await Promise.all(storageKeys.map(async key => {
    const url = await signedMediaUrl(key);
    if (url) signedUrls.set(key, url);
  }));
  for (const { row, selectedAssets, storePhoto } of selectedByCoupon) {
    const mediaItems = selectedAssets.flatMap(asset => {
      const url = signedUrls.get(asset.storageKey);
      if (!url) return [];
      const isVideo = asset.assetType === "coupon_video" || asset.mimeType.startsWith("video/");
      return [{ id: asset.publicId, kind: isVideo ? "video" as const : "image" as const, name: isVideo ? "쿠폰 동영상" : "쿠폰 사진", url }];
    });
    result.set(row.coupon.id, {
      mediaItems,
      ...(storePhoto && signedUrls.has(storePhoto.storageKey) ? { storeImageUrl: signedUrls.get(storePhoto.storageKey) } : {}),
    });
  }
  return result;
}

async function loadStoreReviewSummaries(db: SharedCouponDb, storeIds: number[]): Promise<Map<number, StoreReviewSummary>> {
  if (!storeIds.length) return new Map();
  const rows = await db.select({
    storeId: businessCouponReviews.storeId,
    rating: sql<number>`avg(${businessCouponReviews.rating})`,
    reviewCount: sql<number>`count(*)`,
  }).from(businessCouponReviews).where(and(
    inArray(businessCouponReviews.storeId, [...new Set(storeIds)]),
    isNull(businessCouponReviews.deletedAt),
  )).groupBy(businessCouponReviews.storeId);
  return new Map(rows.map(row => [row.storeId, {
    rating: Math.round(Number(row.rating ?? 0) * 10) / 10,
    reviewCount: Number(row.reviewCount ?? 0),
  }]));
}

function reviewDto(row: {
  review: typeof businessCouponReviews.$inferSelect;
  couponPublicId: string;
  couponTitle: string;
  storePublicId: string;
}, viewerUserId?: number): ConsumerCouponReviewDto {
  const alias = row.review.publicId.slice(0, 4).toUpperCase();
  return {
    id: row.review.publicId,
    couponPublicId: row.couponPublicId,
    storePublicId: row.storePublicId,
    couponTitle: row.couponTitle,
    authorId: row.review.publicId,
    authorName: `동네이웃 ${alias}`,
    rating: row.review.rating,
    tags: Array.isArray(row.review.tags) ? row.review.tags : [],
    text: row.review.text,
    createdAt: row.review.createdAt.toISOString(),
    isMine: viewerUserId !== undefined && row.review.consumerUserId === viewerUserId,
  };
}

async function loadStoreReviews(db: SharedCouponDb, storeId: number, viewerUserId?: number): Promise<ConsumerCouponReviewDto[]> {
  const rows = await db.select({
    review: businessCouponReviews,
    couponPublicId: coupons.publicId,
    couponTitle: coupons.title,
    storePublicId: stores.publicId,
  }).from(businessCouponReviews)
    .innerJoin(coupons, eq(businessCouponReviews.couponId, coupons.id))
    .innerJoin(stores, eq(businessCouponReviews.storeId, stores.id))
    .where(and(eq(businessCouponReviews.storeId, storeId), isNull(businessCouponReviews.deletedAt)))
    .orderBy(desc(businessCouponReviews.createdAt))
    .limit(100);
  return rows.map(row => reviewDto(row, viewerUserId));
}

function projectCoupon(row: CouponJoin, downloadCount?: number, media?: CouponMediaProjection, reviewSummary?: StoreReviewSummary): ConsumerCouponDto {
  const { coupon, store, account } = row;
  const inventory = projectCouponInventory(coupon);
  const target = couponTarget(coupon, store);
  const savings = benefitKrw(coupon) ?? 0;
  const originalPrice = Math.max(0, coupon.originalPrice);
  const discountPrice = Math.max(0, originalPrice - savings);
  const mediaItems = media?.mediaItems ?? [];
  const imageUrls = mediaItems.filter(item => item.kind === "image").map(item => item.url);
  const firstVideo = mediaItems.find(item => item.kind === "video");
  const firstImage = imageUrls[0];
  let regionLabel = [store.province, store.district, store.dong].filter(Boolean).join(" ");
  try {
    const formatted = formatAdminRegionShortLabel(store.dongCode);
    if (formatted) regionLabel = formatted;
  } catch { /* Keep the verified store-provided administrative label as a non-sensitive fallback. */ }
  const usageType: UsageType = coupon.couponType === "special" ? "PICKUP" : "VISIT";
  const discountType = coupon.discountMode === "rate" ? (coupon.discountValue >= 100 ? "free" : "percent")
    : coupon.discountMode === "amount" ? "fixed" : "free";
  const base = {
    couponId: coupon.publicId,
    storePublicId: store.publicId,
    merchantId: store.publicId,
    merchantName: account.businessName,
    branchName: store.name,
    storeCategory: store.category,
    address: regionLabel,
    storeAddress: store.roadAddress,
    storeRegionCode: store.dongCode,
    storeRegionLabel: regionLabel,
    phone: SAFE_CONTACT,
    // Merchant's canonical coupon/store tables do not contain hours or closed-day fields.
    businessHours: { ...UNKNOWN_HOURS },
    closedDay: UNKNOWN_CLOSED_DAY,
    title: coupon.title,
    productId: coupon.serviceGift.trim() || coupon.title,
    description: coupon.description,
    originalPrice,
    discountPrice,
    discountRate: originalPrice > 0 ? Math.round(savings * 100 / originalPrice) : 0,
    discountType: discountType as ConsumerCouponDto["discountType"],
    discountValue: coupon.discountMode === "service" ? savings : coupon.discountValue,
    couponType: coupon.couponType,
    usageType,
    totalQuantity: inventory.totalQuantity,
    remainingQuantity: inventory.remainingQuantity,
    downloadCount,
    rating: reviewSummary?.rating ?? 0,
    reviewCount: reviewSummary?.reviewCount ?? 0,
    issueEndsAt: dateKey(coupon.endsOn) || undefined,
    status: coupon.status === "active" ? "ACTIVE" as const : coupon.status === "ended" || coupon.status === "closed" ? "EXPIRED" as const : "PAUSED" as const,
    publishedAt: coupon.createdAt?.toISOString(),
    usageStartDate: dateKey(coupon.startsOn) || undefined,
    usageEndDate: dateKey(coupon.endsOn) || undefined,
    minorRestricted: isAdultRestricted(coupon, store),
    image: firstImage,
    imageUrl: firstImage,
    images: imageUrls.length ? imageUrls : undefined,
    mediaUrl: firstVideo?.url ?? firstImage,
    storeImageUrl: media?.storeImageUrl,
    foodImageUrl: firstImage,
    videoUrl: firstVideo?.url,
    mediaType: firstVideo ? "video" : firstImage ? "image" : undefined,
    mediaItems: mediaItems.length ? mediaItems : undefined,
  };
  const targetProjection = target
    ? projectConsumerCouponTarget(target)
    : { targetMode: null, targetScope: null, targetAreaLevel: null, targetDistrictCode: null, targetDongCodes: [], targetRegionCodes: [], storeDongCode: store.dongCode };
  return { ...base, ...targetProjection } as ConsumerCouponDto;
}

function claimStatus(claim: typeof couponClaims.$inferSelect, coupon: typeof coupons.$inferSelect, redeemed: boolean, now = new Date()): UserCouponDto["status"] {
  if (redeemed || claim.status === "redeemed") return "USED";
  if (claim.status === "returned") return "RETURNED";
  if (claim.status === "expired" || claim.status === "closed" || dateKey(coupon.endsOn) < seoulDateKey(now)) return "EXPIRED";
  return "ACTIVE";
}

function dtoFromClaim(row: ClaimJoin, userOpenId: string, redeemed: boolean, now = new Date(), redeemedAt?: string, media?: CouponMediaProjection): UserCouponDto {
  return {
    id: row.claim.publicId,
    couponId: row.coupon.publicId,
    userId: userOpenId,
    status: claimStatus(row.claim, row.coupon, redeemed, now),
    ...(redeemedAt ? { redeemedAt } : {}),
    coupon: projectCoupon(row, undefined, media),
    createdAt: row.claim.createdAt.toISOString(),
  };
}

function idempotencyValue(key: string | undefined): string {
  const normalized = key?.trim();
  if (!normalized) return `consumer:${crypto.randomUUID()}`;
  if (normalized.length <= 119) return `consumer:${normalized}`;
  return `consumer:${crypto.createHash("sha256").update(normalized).digest("hex")}`;
}

function claimableForAdult(row: CouponJoin, isVerifiedAdult: boolean | undefined): boolean {
  if (!isAdultRestricted(row.coupon, row.store)) return true;
  return isVerifiedAdult === true;
}

function countBy(values: Array<string | boolean | null | undefined>): Record<string, number> {
  const result: Record<string, number> = {};
  for (const value of values) {
    const key = value === true ? "true" : value === false ? "false" : value ?? "missing";
    result[key] = (result[key] ?? 0) + 1;
  }
  return result;
}

/** Count-only staging diagnosis that runs the same eligibility predicates as the public Consumer feed. */
export async function getStagingCouponVisibilityDiagnostics(): Promise<StagingCouponVisibilityDiagnostics> {
  const db = requireDb(await getDb());
  const [rawRows, joinedRows] = await Promise.all([
    db.select({ id: coupons.id }).from(coupons),
    db.select({ coupon: coupons, store: stores, account: businessAccounts, subscription: storeSubscriptions })
      .from(coupons)
      .leftJoin(stores, and(eq(coupons.storeId, stores.id), eq(coupons.accountId, stores.accountId)))
      .leftJoin(businessAccounts, eq(coupons.accountId, businessAccounts.id))
      .leftJoin(storeSubscriptions, eq(storeSubscriptions.storeId, stores.id)),
  ]);

  type DiagnosticRow = {
    coupon: typeof coupons.$inferSelect;
    store: typeof stores.$inferSelect | null;
    account: typeof businessAccounts.$inferSelect | null;
    subscriptions: Array<typeof storeSubscriptions.$inferSelect>;
  };
  const byCouponId = new Map<number, DiagnosticRow>();
  for (const row of joinedRows) {
    const existing = byCouponId.get(row.coupon.id);
    if (existing) {
      if (row.subscription && !existing.subscriptions.some(item => item.id === row.subscription?.id)) {
        existing.subscriptions.push(row.subscription);
      }
      continue;
    }
    byCouponId.set(row.coupon.id, {
      coupon: row.coupon,
      store: row.store,
      account: row.account,
      subscriptions: row.subscription ? [row.subscription] : [],
    });
  }

  const rows = [...byCouponId.values()];
  const campaignRows = rows.length
    ? await db.select({ couponId: trialCampaigns.couponId }).from(trialCampaigns)
      .where(inArray(trialCampaigns.couponId, rows.map(row => row.coupon.id)))
    : [];
  const campaignCouponIds = new Set(campaignRows.flatMap(row => row.couponId === null ? [] : [row.couponId]));
  const now = new Date();
  const byRegion = (audience: "adult" | "minor" | "non_member") => {
    const counts: Record<string, number> = {};
    for (const row of rows) {
      if (!row.store || !row.account || !row.subscriptions.length) continue;
      if (row.coupon.couponType === "trial" || row.coupon.couponType === "meetup" || campaignCouponIds.has(row.coupon.id)) continue;
      if (!row.subscriptions.some(subscription => isCurrentlyClaimable({
        coupon: row.coupon,
        store: row.store!,
        account: row.account!,
        subscription,
      }, now))) continue;
      const adultRestricted = isAdultRestricted(row.coupon, row.store);
      if (audience === "minor" && adultRestricted) continue;
      const savings = benefitKrw(row.coupon);
      if (audience === "non_member" && savings !== null && savings > CONSUMER_NON_MEMBER_BENEFIT_LIMIT_KRW) continue;
      const target = couponTarget(row.coupon, row.store);
      if (!target || !couponTargetMatchesConsumerBrowseSelection(target, row.coupon.couponType, row.store.dongCode, [row.store.dongCode])) continue;
      counts[row.store.dongCode] = (counts[row.store.dongCode] ?? 0) + 1;
    }
    return counts;
  };

  const completeRows = rows.filter(row => row.store && row.account && row.subscriptions.length > 0);
  const subscriptionState = (row: DiagnosticRow): string => {
    if (!row.subscriptions.length) return "missing";
    if (row.store && row.subscriptions.some(subscription => isStoreSubscriptionActive(subscription, now))) return "active_current";
    if (row.subscriptions.some(subscription => subscription.status === "active")) return "active_out_of_period";
    return row.subscriptions.at(-1)?.status ?? "missing";
  };
  const claimableRows = completeRows.filter(row => row.store && row.account && row.subscriptions.some(subscription => isCurrentlyClaimable({
    coupon: row.coupon,
    store: row.store!,
    account: row.account!,
    subscription,
  }, now)));

  return {
    rawCouponCount: rawRows.length,
    linkedCouponCount: completeRows.length,
    missingStoreCount: rows.filter(row => !row.store).length,
    missingBusinessAccountCount: rows.filter(row => !row.account).length,
    missingSubscriptionCount: rows.filter(row => !row.subscriptions.length).length,
    byCouponType: countBy(rows.map(row => row.coupon.couponType)),
    byCouponStatus: countBy(rows.map(row => row.coupon.status)),
    byBusinessVerificationStatus: countBy(rows.map(row => row.account?.verificationStatus)),
    byStoreActive: countBy(rows.map(row => row.store?.isActive)),
    bySubscriptionState: countBy(rows.map(subscriptionState)),
    claimableRows: claimableRows.length,
    rowsWithoutTarget: rows.filter(row => !row.store || !couponTarget(row.coupon, row.store)).length,
    targetValueTypeCounts: countBy(rows.map(row => row.coupon.targetRegions === null ? "null" : Array.isArray(row.coupon.targetRegions) ? "array" : typeof row.coupon.targetRegions)),
    adultVisibleByStoreRegion: byRegion("adult"),
    minorVisibleByStoreRegion: byRegion("minor"),
    nonMemberVisibleByStoreRegion: byRegion("non_member"),
  };
}

export function createSharedBusinessCouponRepository(): SharedBusinessCouponRepository {
  async function loadCouponRows() {
    const db = requireDb(await getDb());
    return db.select({ coupon: coupons, store: stores, account: businessAccounts, subscription: storeSubscriptions })
      .from(coupons)
      .innerJoin(stores, and(eq(coupons.storeId, stores.id), eq(coupons.accountId, stores.accountId)))
      .innerJoin(businessAccounts, eq(coupons.accountId, businessAccounts.id))
      .innerJoin(storeSubscriptions, eq(storeSubscriptions.storeId, stores.id));
  }

  async function loadCampaignRewardCouponIds(db: SharedCouponDb, couponIds: number[]): Promise<Set<number>> {
    if (!couponIds.length) return new Set();
    const rows = await db.select({ couponId: trialCampaigns.couponId }).from(trialCampaigns)
      .where(inArray(trialCampaigns.couponId, couponIds));
    return new Set(rows.flatMap(row => row.couponId === null ? [] : [row.couponId]));
  }

  return {
    async listCouponReviews(couponPublicId, userOpenId) {
      const db = requireDb(await getDb());
      const [coupon] = await db.select({ storeId: stores.id }).from(coupons)
        .innerJoin(stores, eq(coupons.storeId, stores.id))
        .where(eq(coupons.publicId, couponPublicId)).limit(1);
      if (!coupon) throw new RepositoryError("NOT_FOUND", NOT_FOUND_MESSAGE);
      let viewerUserId: number | undefined;
      if (userOpenId && userOpenId !== "anonymous") {
        const [viewer] = await db.select({ id: users.id }).from(users).where(eq(users.openId, userOpenId)).limit(1);
        viewerUserId = viewer?.id;
      }
      return loadStoreReviews(db, coupon.storeId, viewerUserId);
    },

    async listReviewsForStore(storeId) {
      const db = requireDb(await getDb());
      return loadStoreReviews(db, storeId);
    },

    async createCouponReview(userOpenId, claimPublicId, input) {
      const db = requireDb(await getDb());
      const [user] = await db.select({ id: users.id }).from(users).where(eq(users.openId, userOpenId)).limit(1);
      if (!user) throw new RepositoryError("AUTH_REQUIRED", "로그인 후 이용해 주세요.");
      let result: ConsumerCouponReviewDto | undefined;
      await db.transaction(async tx => {
        const [claim] = await tx.select().from(couponClaims).where(and(
          eq(couponClaims.publicId, claimPublicId), eq(couponClaims.consumerUserId, user.id),
        )).limit(1).for("update");
        if (!claim) throw new RepositoryError("NOT_FOUND", "내 쿠폰을 찾을 수 없습니다.");
        if (claim.status !== "redeemed") throw new RepositoryError("INVALID_STATUS", "매장에서 쿠폰 사용이 완료된 뒤에 리뷰를 작성할 수 있습니다.");
        const [redemption] = await tx.select({ id: couponRedemptions.id }).from(couponRedemptions)
          .where(eq(couponRedemptions.claimId, claim.id)).limit(1);
        if (!redemption) throw new RepositoryError("INVALID_STATUS", "매장 사용 기록이 확인되지 않아 리뷰를 저장하지 않았습니다.");
        const [identity] = await tx.select({
          couponPublicId: coupons.publicId, couponTitle: coupons.title, storePublicId: stores.publicId,
        }).from(coupons).innerJoin(stores, eq(coupons.storeId, stores.id))
          .where(and(eq(coupons.id, claim.couponId), eq(stores.id, claim.storeId))).limit(1);
        if (!identity) throw new RepositoryError("NOT_FOUND", NOT_FOUND_MESSAGE);
        const [existing] = await tx.select().from(businessCouponReviews)
          .where(eq(businessCouponReviews.claimId, claim.id)).limit(1).for("update");
        if (existing && !existing.deletedAt) {
          const sameTags = JSON.stringify(existing.tags) === JSON.stringify(input.tags);
          if (existing.rating !== input.rating || existing.text !== input.text || !sameTags) {
            throw new RepositoryError("CONFLICT", "이 쿠폰 사용 건에는 이미 리뷰를 작성했습니다. 기존 리뷰를 삭제한 뒤 다시 작성해 주세요.");
          }
          result = reviewDto({ review: existing, ...identity }, user.id);
          return;
        }
        if (existing) {
          await tx.update(businessCouponReviews).set({ rating: input.rating, tags: input.tags, text: input.text, deletedAt: null })
            .where(eq(businessCouponReviews.id, existing.id));
          const [restored] = await tx.select().from(businessCouponReviews).where(eq(businessCouponReviews.id, existing.id)).limit(1);
          if (!restored) throw new Error("리뷰 복구 결과를 확인할 수 없습니다.");
          result = reviewDto({ review: restored, ...identity }, user.id);
          return;
        }
        const reviewPublicId = crypto.randomUUID();
        await tx.insert(businessCouponReviews).values({
          publicId: reviewPublicId, claimId: claim.id, couponId: claim.couponId, storeId: claim.storeId,
          consumerUserId: user.id, rating: input.rating, tags: input.tags, text: input.text,
        });
        const [created] = await tx.select().from(businessCouponReviews)
          .where(eq(businessCouponReviews.publicId, reviewPublicId)).limit(1);
        if (!created) throw new Error("리뷰 저장 결과를 확인할 수 없습니다.");
        result = reviewDto({ review: created, ...identity }, user.id);
      });
      if (!result) throw new Error("리뷰 저장 결과를 확인할 수 없습니다.");
      return result;
    },

    async deleteCouponReview(userOpenId, reviewPublicId) {
      const db = requireDb(await getDb());
      const [user] = await db.select({ id: users.id }).from(users).where(eq(users.openId, userOpenId)).limit(1);
      if (!user) throw new RepositoryError("AUTH_REQUIRED", "로그인 후 이용해 주세요.");
      const [review] = await db.select().from(businessCouponReviews).where(and(
        eq(businessCouponReviews.publicId, reviewPublicId), eq(businessCouponReviews.consumerUserId, user.id),
      )).limit(1);
      if (!review) throw new RepositoryError("NOT_FOUND", "작성한 리뷰를 찾을 수 없습니다.");
      const [identity] = await db.select({ couponPublicId: coupons.publicId, storePublicId: stores.publicId })
        .from(coupons).innerJoin(stores, eq(coupons.storeId, stores.id))
        .where(and(eq(coupons.id, review.couponId), eq(stores.id, review.storeId))).limit(1);
      if (!identity) throw new RepositoryError("NOT_FOUND", NOT_FOUND_MESSAGE);
      if (!review.deletedAt) await db.update(businessCouponReviews).set({ deletedAt: new Date() })
        .where(and(eq(businessCouponReviews.id, review.id), eq(businessCouponReviews.consumerUserId, user.id), isNull(businessCouponReviews.deletedAt)));
      return { ...identity, deleted: !review.deletedAt };
    },

    async listFavoriteCoupons(userOpenId, isVerifiedAdult = false) {
      const db = requireDb(await getDb());
      const favorites = await db.select({ couponPublicId: consumerFavoriteCoupons.couponPublicId })
        .from(consumerFavoriteCoupons)
        .where(eq(consumerFavoriteCoupons.userOpenId, userOpenId))
        .orderBy(desc(consumerFavoriteCoupons.createdAt));
      const favoriteIds = [...new Set(favorites.map(row => row.couponPublicId))];
      if (!favoriteIds.length) return [];

      const rows = await db.select({ coupon: coupons, store: stores, account: businessAccounts, subscription: storeSubscriptions })
        .from(coupons)
        .innerJoin(stores, and(eq(coupons.storeId, stores.id), eq(coupons.accountId, stores.accountId)))
        .innerJoin(businessAccounts, eq(coupons.accountId, businessAccounts.id))
        .innerJoin(storeSubscriptions, eq(storeSubscriptions.storeId, stores.id))
        .where(inArray(coupons.publicId, favoriteIds));
      const visible = rows.filter(row => !isAdultRestricted(row.coupon, row.store) || isVerifiedAdult);
      if (!visible.length) return [];

      const couponIds = visible.map(row => row.coupon.id);
      const counts = await db.select({ couponId: couponClaims.couponId, downloads: sql<number>`count(*)` })
        .from(couponClaims).where(inArray(couponClaims.couponId, couponIds)).groupBy(couponClaims.couponId);
      const downloadCounts = new Map(counts.map(row => [row.couponId, Number(row.downloads)]));
      const mediaByCoupon = await loadCouponMedia(db, visible);
      const reviewSummaries = await loadStoreReviewSummaries(db, visible.map(row => row.store.id));
      return visible.map(row => projectCoupon(
        row,
        downloadCounts.get(row.coupon.id) ?? 0,
        mediaByCoupon.get(row.coupon.id),
        reviewSummaries.get(row.store.id),
      ));
    },

    async listFavoriteStores(userOpenId, isVerifiedAdult = false) {
      const db = requireDb(await getDb());
      const favoriteRows = await db.select({ storePublicId: consumerFavoriteStores.storePublicId })
        .from(consumerFavoriteStores)
        .where(eq(consumerFavoriteStores.userOpenId, userOpenId))
        .orderBy(desc(consumerFavoriteStores.createdAt));
      const publicIds = [...new Set(favoriteRows.map(row => row.storePublicId))];
      if (!publicIds.length) return [];
      const favoriteStores = await db.select({
        publicId: stores.publicId,
        name: stores.name,
        category: stores.category,
        province: stores.province,
        district: stores.district,
        dong: stores.dong,
      }).from(stores).where(inArray(stores.publicId, publicIds)).orderBy(asc(stores.name));
      return isVerifiedAdult ? favoriteStores : favoriteStores.filter(store => !isStoreAdultRestricted(store.category, false));
    },

    async listCoupons(filters) {
      const db = requireDb(await getDb());
      const rows = await loadCouponRows();
      const campaignRewardCouponIds = await loadCampaignRewardCouponIds(db, rows.map(row => row.coupon.id));
      const visible = rows.filter(row => {
        if (row.coupon.couponType === "trial" || row.coupon.couponType === "meetup" || campaignRewardCouponIds.has(row.coupon.id) || !isCurrentlyClaimable(row) || !isAdminReviewApproved(row.coupon)) return false;
        if (isAdultRestricted(row.coupon, row.store) && filters.isVerifiedAdult !== true) return false;
        const target = couponTarget(row.coupon, row.store);
        if (!target || !couponTargetMatchesConsumerBrowseSelection(target, row.coupon.couponType, row.store.dongCode, filters.regionCodes)) return false;
        if (filters.category) {
          const needle = filters.category.trim().toLocaleLowerCase("ko-KR");
          if (needle && ![row.store.category, row.store.name, row.account.businessName, row.coupon.title, row.coupon.description]
            .some(value => value.toLocaleLowerCase("ko-KR").includes(needle))) return false;
        }
        if (filters.usageType && (row.coupon.couponType === "special" ? "PICKUP" : "VISIT") !== filters.usageType) return false;
        const savings = benefitKrw(row.coupon);
        if (savings !== null && savings > CONSUMER_NON_MEMBER_BENEFIT_LIMIT_KRW && filters.isPremium !== true && filters.isVerifiedMinor !== true) return false;
        if (filters.memberOnly && !(savings !== null && savings > CONSUMER_NON_MEMBER_BENEFIT_LIMIT_KRW)) return false;
        return true;
      });
      if (!visible.length) return [];
      const couponIds = visible.map(row => row.coupon.id);
      const counts = await db.select({ couponId: couponClaims.couponId, downloads: sql<number>`count(*)` })
        .from(couponClaims).where(inArray(couponClaims.couponId, couponIds)).groupBy(couponClaims.couponId);
      const downloadCounts = new Map(counts.map(row => [row.couponId, Number(row.downloads)]));
      const mediaByCoupon = await loadCouponMedia(db, visible);
      const reviewSummaries = await loadStoreReviewSummaries(db, visible.map(row => row.store.id));
      return visible.map(row => projectCoupon(row, downloadCounts.get(row.coupon.id) ?? 0, mediaByCoupon.get(row.coupon.id), reviewSummaries.get(row.store.id)));
    },

    async listPartnerStores(regionCodes, isVerifiedAdult) {
      if (!Array.isArray(regionCodes) || regionCodes.length === 0 || regionCodes.some(code => typeof code !== "string" || !/^\d{10}$/.test(code))) return [];
      const db = requireDb(await getDb());
      const now = new Date();
      const today = seoulDateKey(now);
      const rows = await db.select({ coupon: coupons, store: stores, account: businessAccounts, subscription: storeSubscriptions, membership: storeMemberships })
        .from(coupons)
        .innerJoin(stores, and(eq(coupons.storeId, stores.id), eq(coupons.accountId, stores.accountId)))
        .innerJoin(businessAccounts, eq(coupons.accountId, businessAccounts.id))
        .innerJoin(storeSubscriptions, eq(storeSubscriptions.storeId, stores.id))
        .innerJoin(storeMemberships, eq(storeMemberships.storeId, stores.id))
        .where(and(eq(coupons.couponType, "meetup"), eq(coupons.status, "active"), eq(stores.isActive, true), eq(businessAccounts.verificationStatus, "verified")));
      const visible = rows.filter(row => {
        const coupon = row.coupon;
        if (dateKey(coupon.startsOn) > today || dateKey(coupon.endsOn) < today
          || !isStoreSubscriptionActive(row.subscription, now)
          || !isMeetupMembershipActive(row.membership, now)
          || !isAdminReviewApproved(coupon)) return false;
        const adultRestricted = isAdultRestricted(coupon, row.store);
        if (!canConsumerBrowsePartnerStore(row.store.category, adultRestricted, isVerifiedAdult)) return false;
        if (adultRestricted && isVerifiedAdult !== true) return false;
        if (!hasExplicitPartnerRegionTarget(coupon.targetRegions)) return false;
        const target = couponTarget(coupon, row.store);
        if (!target || target.targetMode !== "region" || target.targetScope === "none" || target.targetScope === "nationwide") return false;
        return regionCodes.some(code => couponTargetMatchesConsumerDong(target, coupon.couponType, row.store.dongCode, code));
      });
      if (!visible.length) return [];
      const mediaByCoupon = await loadCouponMedia(db, visible as PartnerStoreJoin[]);
      return visible.map(row => {
        const mediaItems = mediaByCoupon.get(row.coupon.id)?.mediaItems ?? [];
        const firstImage = mediaItems.find(item => item.kind === "image")?.url;
        let area = [row.store.province, row.store.district, row.store.dong].filter(Boolean).join(" ");
        try { area = formatAdminRegionShortLabel(row.store.dongCode) || area; } catch { /* Use the verified store administrative label. */ }
        return {
          storePublicId: row.store.publicId,
          name: row.store.name,
          category: row.store.category,
          area,
          address: row.store.roadAddress,
          adTitle: row.coupon.title,
          adDescription: row.coupon.description,
          benefit: row.coupon.serviceGift.trim() || row.coupon.description,
          ...(firstImage ? { image: firstImage } : {}),
          ...(mediaItems.length ? { mediaItems } : {}),
        } as ConsumerPartnerStoreDto;
      });
    },

    async claimCoupon(userId, couponId, options) {
      const db = requireDb(await getDb());
      const idem = idempotencyValue(options.idempotencyKey);
      const now = new Date();
      const monthKey = koreaMonthKey(now);
      const { start, end } = kstMonthBounds(now);
      let result: UserCouponDto | undefined;
      let resultMediaRow: CouponJoin | undefined;

      await db.transaction(async tx => {
        const [user] = await tx.select({ id: users.id, openId: users.openId }).from(users).where(eq(users.openId, userId)).limit(1).for("update");
        if (!user) throw new RepositoryError("AUTH_REQUIRED", "로그인 후 이용해 주세요.");

        const [duplicate] = await tx.select({ claim: couponClaims, coupon: coupons, store: stores, account: businessAccounts })
          .from(couponClaims)
          .innerJoin(coupons, eq(couponClaims.couponId, coupons.id))
          .innerJoin(stores, and(eq(couponClaims.storeId, stores.id), eq(couponClaims.couponId, coupons.id)))
          .innerJoin(businessAccounts, eq(coupons.accountId, businessAccounts.id))
          .where(and(eq(couponClaims.consumerUserId, user.id), eq(couponClaims.idempotencyKey, idem)))
          .limit(1).for("update");
        if (duplicate) {
          if (duplicate.coupon.publicId !== couponId) throw new RepositoryError("VALIDATION_ERROR", "같은 요청 키가 다른 쿠폰에 사용되었습니다.");
          const row: ClaimJoin = duplicate;
          const target = couponTarget(row.coupon, row.store);
          if (!target || !couponTargetMatchesConsumerDong(target, row.coupon.couponType, row.store.dongCode, options.regionCodes?.length === 1 ? options.regionCodes[0] : undefined)) {
            throw new RepositoryError("NOT_FOUND", NOT_FOUND_MESSAGE);
          }
          if (!claimableForAdult(row, options.isVerifiedAdult)) throw new RepositoryError("AGE_RESTRICTED", AGE_RESTRICTED_MESSAGE);
          const [redemption] = await tx.select({ id: couponRedemptions.id, createdAt: couponRedemptions.createdAt }).from(couponRedemptions).where(eq(couponRedemptions.claimId, row.claim.id)).limit(1);
          resultMediaRow = row;
          result = dtoFromClaim(row, user.openId, Boolean(redemption), now, redemption?.createdAt.toISOString());
          return;
        }

        const [locked] = await tx.select({ coupon: coupons, store: stores, account: businessAccounts, subscription: storeSubscriptions })
          .from(coupons)
          .innerJoin(stores, and(eq(coupons.storeId, stores.id), eq(coupons.accountId, stores.accountId)))
          .innerJoin(businessAccounts, eq(coupons.accountId, businessAccounts.id))
          .innerJoin(storeSubscriptions, eq(storeSubscriptions.storeId, stores.id))
          .where(eq(coupons.publicId, couponId)).limit(1).for("update");
        if (!locked) throw new RepositoryError("NOT_FOUND", NOT_FOUND_MESSAGE);
        const row: CouponJoin = locked;
        if (row.coupon.couponType === "meetup") throw new RepositoryError("INVALID_STATUS", "모임 광고는 Consumer 쿠폰으로 발급할 수 없습니다.");
        const target = couponTarget(row.coupon, row.store);
        if (!target || !couponTargetMatchesConsumerDong(target, row.coupon.couponType, row.store.dongCode, options.regionCodes?.length === 1 ? options.regionCodes[0] : undefined)) {
          throw new RepositoryError("NOT_FOUND", NOT_FOUND_MESSAGE);
        }
        if (!claimableForAdult(row, options.isVerifiedAdult)) throw new RepositoryError("AGE_RESTRICTED", AGE_RESTRICTED_MESSAGE);
        if (!isCurrentlyClaimable(row, now)) {
          throw new RepositoryError("NOT_FOUND", NOT_FOUND_MESSAGE);
        }
        const [campaignReward] = await tx.select({ id: trialCampaigns.id }).from(trialCampaigns)
          .where(eq(trialCampaigns.couponId, row.coupon.id)).limit(1).for("update");
        if (row.coupon.couponType === "trial" || campaignReward) {
          throw new RepositoryError("INVALID_STATUS", "체험단 쿠폰은 선정된 회원에게 지급됩니다.");
        }
        const savings = benefitKrw(row.coupon);
        if (savings === null || savings < 0) throw new RepositoryError("VALIDATION_ERROR", "쿠폰 혜택 금액을 확인할 수 없습니다.");
        if (savings > CONSUMER_NON_MEMBER_BENEFIT_LIMIT_KRW && options.isPremium !== true && options.isVerifiedMinor !== true) {
          throw new RepositoryError("MEMBER_ONLY", "정회원 전용 쿠폰입니다.");
        }
        const productName = row.coupon.serviceGift.trim() || row.coupon.title;
        const productPriceKey = consumerProductPriceKey(productName, row.coupon.originalPrice);
        const businessRegistrationHashAtClaim = consumerBusinessRegistrationHashForClaim(undefined, row.account.businessRegistrationHash);
        const offerKey = consumerBusinessOfferKey({ businessRegistrationHash: businessRegistrationHashAtClaim, productName, originalPrice: row.coupon.originalPrice });
        if (!productPriceKey || !businessRegistrationHashAtClaim || !offerKey) throw new Error("사업자등록번호 기반 월 중복 정책을 확인할 수 없습니다.");

        const monthlyRows = await tx.select({
          serviceGift: coupons.serviceGift,
          title: coupons.title,
          originalPrice: coupons.originalPrice,
          businessRegistrationHashAtClaim: couponClaims.businessRegistrationHashAtClaim,
          currentBusinessRegistrationHash: businessAccounts.businessRegistrationHash,
        })
          .from(couponClaims)
          .innerJoin(coupons, eq(couponClaims.couponId, coupons.id))
          .innerJoin(businessAccounts, eq(coupons.accountId, businessAccounts.id))
          .where(and(eq(couponClaims.consumerUserId, user.id), gte(couponClaims.createdAt, start), lt(couponClaims.createdAt, end)));
        const hasSameOffer = monthlyRows.some(existing => {
          const existingProductName = existing.serviceGift.trim() || existing.title;
          if (consumerProductPriceKey(existingProductName, existing.originalPrice) !== productPriceKey) return false;
          const existingRegistrationHash = consumerBusinessRegistrationHashForClaim(
            existing.businessRegistrationHashAtClaim,
            existing.currentBusinessRegistrationHash,
          );
          const existingOfferKey = consumerBusinessOfferKey({
            businessRegistrationHash: existingRegistrationHash,
            productName: existingProductName,
            originalPrice: existing.originalPrice,
          });
          if (!existingOfferKey) throw new Error("사업자등록번호 기반 월 중복 정책을 확인할 수 없습니다.");
          return existingOfferKey === offerKey;
        });
        if (hasSameOffer) throw new RepositoryError("MONTHLY_CLAIM_LIMIT", MONTHLY_LIMIT_MESSAGE);
        if (row.coupon.redeemedCount >= row.coupon.quantity || !hasCouponIssueCapacity(row.coupon)) {
          throw new RepositoryError("SOLD_OUT", "쿠폰이 모두 소진되었습니다.");
        }

        const publicId = crypto.randomUUID();
        const distributionLimit = couponDistributionCapacity(row.coupon.quantity, row.coupon.distributionMultiplier, row.coupon.freeDistributionMode);
        const [issued] = await tx.update(coupons).set({
          issuedCount: sql`${coupons.issuedCount} + 1`,
          remaining: sql`${coupons.remaining} - 1`,
        }).where(and(
          eq(coupons.id, row.coupon.id), eq(coupons.storeId, row.store.id), eq(coupons.accountId, row.account.id),
          eq(coupons.status, "active"), gte(coupons.remaining, 1), lt(coupons.issuedCount, distributionLimit),
        ));
        if (issued.affectedRows !== 1) throw new RepositoryError("SOLD_OUT", "쿠폰이 모두 소진되었습니다.");
        const nextCounters = couponIssueCountersAfterClaim(row.coupon);
        const claimedRow: CouponJoin = { ...row, coupon: { ...row.coupon, ...nextCounters } };
        await tx.insert(couponClaims).values({
          publicId,
          couponId: row.coupon.id,
          storeId: row.store.id,
          consumerUserId: user.id,
          businessRegistrationHashAtClaim,
          monthKey,
          status: "available",
          idempotencyKey: idem,
        });
        await tx.execute(sql`
          INSERT INTO business_audit_events
            (accountId, storeId, actorUserId, action, entityType, entityId)
          VALUES (${row.coupon.accountId}, ${row.store.id}, ${user.id}, ${"coupon.claimed"}, ${"coupon_claim"}, ${publicId})
        `);
        resultMediaRow = claimedRow;
        result = {
          id: publicId,
          couponId: row.coupon.publicId,
          userId: user.openId,
          status: "ACTIVE",
          visitDate: options.visitDate,
          pickupTime: options.pickupTime,
          partySize: options.partySize,
          coupon: projectCoupon(claimedRow),
          createdAt: now.toISOString(),
        };
      });
      if (!result) throw new Error("쿠폰 발급 결과를 확인할 수 없습니다.");
      if (resultMediaRow) {
        const mediaByCoupon = await loadCouponMedia(db, [resultMediaRow]);
        result.coupon = projectCoupon(resultMediaRow, undefined, mediaByCoupon.get(resultMediaRow.coupon.id));
      }
      return result;
    },

    async returnCoupon(userId, userCouponId) {
      const db = requireDb(await getDb());
      let returned: UserCouponDto | undefined;
      await db.transaction(async tx => {
        const [user] = await tx.select({ id: users.id, openId: users.openId }).from(users).where(eq(users.openId, userId)).limit(1).for("update");
        if (!user) throw new RepositoryError("AUTH_REQUIRED", "로그인 후 이용해 주세요.");
        const [owned] = await tx.select({ claim: couponClaims, coupon: coupons, store: stores, account: businessAccounts })
          .from(couponClaims)
          .innerJoin(coupons, eq(couponClaims.couponId, coupons.id))
          .innerJoin(stores, and(eq(couponClaims.storeId, stores.id), eq(couponClaims.couponId, coupons.id)))
          .innerJoin(businessAccounts, eq(coupons.accountId, businessAccounts.id))
          .where(and(eq(couponClaims.publicId, userCouponId), eq(couponClaims.consumerUserId, user.id)))
          .limit(1).for("update");
        if (!owned) throw new RepositoryError("NOT_FOUND", "내 쿠폰을 찾을 수 없습니다.");
        const [redemption] = await tx.select({ id: couponRedemptions.id }).from(couponRedemptions).where(eq(couponRedemptions.claimId, owned.claim.id)).limit(1).for("update");
        if (owned.claim.status !== "available" || redemption || dateKey(owned.coupon.endsOn) < seoulDateKey()) throw new RepositoryError("INVALID_STATUS", "이미 사용했거나 취소할 수 없는 쿠폰입니다.");
        await tx.update(couponClaims).set({ status: "returned" })
          .where(and(eq(couponClaims.id, owned.claim.id), eq(couponClaims.status, "available")));
        // issuedCount is cumulative: returning a claim does not reopen issuance capacity or affect redemption inventory.
        returned = dtoFromClaim({ ...owned, claim: { ...owned.claim, status: "returned" } } as ClaimJoin, user.openId, false);
      });
      if (!returned) throw new Error("쿠폰 회수 결과를 확인할 수 없습니다.");
      return returned;
    },

    async listUserCoupons(userId, isVerifiedAdult = false) {
      const db = requireDb(await getDb());
      const [user] = await db.select({ id: users.id, openId: users.openId }).from(users).where(eq(users.openId, userId)).limit(1);
        if (!user) return [];
      const rows = await db.select({ claim: couponClaims, coupon: coupons, store: stores, account: businessAccounts })
        .from(couponClaims)
        .innerJoin(coupons, eq(couponClaims.couponId, coupons.id))
        .innerJoin(stores, and(eq(couponClaims.storeId, stores.id), eq(couponClaims.couponId, coupons.id)))
        .innerJoin(businessAccounts, eq(coupons.accountId, businessAccounts.id))
        .where(eq(couponClaims.consumerUserId, user.id))
        .orderBy(desc(couponClaims.createdAt));
      const walletRows = rows.filter(row => row.coupon.couponType !== "meetup"
        && (!isAdultRestricted(row.coupon, row.store) || isVerifiedAdult === true));
      if (!walletRows.length) return [];
      const claimIds = walletRows.map(row => row.claim.id);
      const redemptionRows = await db.select({ claimId: couponRedemptions.claimId, createdAt: couponRedemptions.createdAt }).from(couponRedemptions).where(inArray(couponRedemptions.claimId, claimIds));
      const redemptionTimes = new Map(redemptionRows.map(row => [row.claimId, row.createdAt.toISOString()]));
      const mediaByCoupon = await loadCouponMedia(db, walletRows as ClaimJoin[]);
      return walletRows.map(row => dtoFromClaim(row as ClaimJoin, user.openId, redemptionTimes.has(row.claim.id), new Date(), redemptionTimes.get(row.claim.id), mediaByCoupon.get(row.coupon.id)));
    },

    async useCoupon(_userId, _userCouponId, _pin, _qrToken, _usageType, _verificationMethod) {
      throw new RepositoryError("AUTH_REQUIRED", "쿠폰 사용은 Consumer 앱에서 처리할 수 없습니다. 매장 앱의 매장별 PIN 인증 및 감사 절차를 이용해 주세요.");
    },
  };
}
