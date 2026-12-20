import { consumerCoupons } from "../shared/consumer";
import type { DangamApi } from "../shared/api";
import type { CouponFeedItem, AnyCouponFeedItem, PartnerCouponFeedItem, ClaimOptions } from "../shared/consumer";
import type { ConsumerCouponDto } from "./integration-contract";
import { formatAdminRegionShortLabel, isAdminRegionTargetCode, normalizeAdminRegionTargetCodes } from "@tinkerbell/region-picker";

const uuidByUiId = new Map<string, string>();
const uiIdByUuid = new Map<string, string>();
function uiIdFor(uuid: string): string { const existing = uiIdByUuid.get(uuid); if (existing) return existing; let hash = 2166136261; for (const char of uuid) { hash ^= char.charCodeAt(0); hash = Math.imul(hash, 16777619); } let id = String(1_000_000_000 + ((hash >>> 0) % 1_000_000_000)); while (uuidByUiId.has(id) && uuidByUiId.get(id) !== uuid) id = String(Number(id) === 1_999_999_999 ? 1_000_000_000 : Number(id) + 1); uuidByUiId.set(id, uuid); uiIdByUuid.set(uuid, id); return id; }
const asText = (value: unknown, fallback = "") => typeof value === "string" ? value : fallback;
const asNumber = (value: unknown, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const asStrings = (value: unknown) => Array.isArray(value) ? value.filter((x): x is string => typeof x === "string") : [];
const regionCode = (value: unknown) => typeof value === "string" && isAdminRegionTargetCode(value) ? value : undefined;
const storeMetadata = (value: unknown) => value && typeof value === "object" ? value as Record<string, unknown> : {};
const storeLocation = (codeValue: unknown) => {
  const code = regionCode(codeValue);
  return { code, label: code ? formatAdminRegionShortLabel(code) : "지역 정보 없음" };
};
function asCouponType(value: unknown): ConsumerCouponDto["couponType"] { if (value === "special" || value === "discount" || value === "trial" || value === "hq_free" || value === "meetup") return value; return undefined; }
const asDate = (value: unknown) => typeof value === "string" && /^20\d{2}-\d{2}-\d{2}(?:$|T)/.test(value) ? value.slice(0, 10) : undefined;
function hoursDto(value: unknown) { if (value && typeof value === "object" && "open" in value && "close" in value) return value as { open: string; close: string }; const match = typeof value === "string" ? /([0-2]?\d:\d\d)\s*(?:~|-|–)\s*([0-2]?\d:\d\d)/.exec(value) : null; return { open: match?.[1] ?? "09:00", close: match?.[2] ?? "18:00" }; }
function isPartnerCoupon(row: AnyCouponFeedItem): row is PartnerCouponFeedItem { return "storeId" in row && "discountRate" in row; }
function mediaFields(row: AnyCouponFeedItem): Pick<ConsumerCouponDto, "imageUrl" | "mediaUrl" | "videoUrl" | "mediaType" | "mediaItems"> {
  const source = row as unknown as Record<string, unknown>;
  const nested = isPartnerCoupon(row) ? (row.merchantInfo ?? {}) as Record<string, unknown> : { ...(row.store_metadata ?? {}), ...(row.metadata ?? {}) };
  const pick = (...values: unknown[]) => values.find((value): value is string => typeof value === "string" && value.trim().length > 0);
  const rawMedia = source.mediaItems ?? source.media_items;
  const mediaItems = Array.isArray(rawMedia) ? rawMedia.flatMap((raw, index) => {
    if (!raw || typeof raw !== "object") return [];
    const item = raw as Record<string, unknown>;
    const url = pick(item.url, item.dataUrl);
    if (!url) return [];
    const kind = item.kind === "video" ? "video" as const : "image" as const;
    return [{ id: asText(item.id, `media-${index + 1}`), kind, name: asText(item.name, kind === "video" ? "쿠폰 동영상" : "쿠폰 사진"), url, posterUrl: pick(item.posterUrl, item.posterDataUrl), durationSeconds: Number.isFinite(Number(item.durationSeconds)) ? Number(item.durationSeconds) : undefined }];
  }) : undefined;
  const imageUrl = pick(source.imageUrl, source.foodImageUrl, nested.imageUrl, nested.foodImageUrl, nested.image, nested.image_url, mediaItems?.find(item => item.kind === "image")?.url, mediaItems?.find(item => item.kind === "video")?.posterUrl);
  const mediaUrl = pick(source.mediaUrl, nested.mediaUrl, nested.media_url);
  const videoUrl = pick(source.videoUrl, nested.videoUrl, nested.video_url, mediaItems?.find(item => item.kind === "video")?.url);
  const mediaType = pick(source.mediaType, nested.mediaType, nested.media_type) ?? (videoUrl ? "video" : imageUrl || mediaUrl ? "image" : undefined);
  return { imageUrl, mediaUrl: mediaUrl ?? imageUrl, videoUrl, mediaType, mediaItems };
}

export function toConsumerDto(row: AnyCouponFeedItem): ConsumerCouponDto {
  if (isPartnerCoupon(row)) {
    const merchant = row.merchantInfo ?? {};
    const nestedStore = storeMetadata(merchant.storeMetadata);
    const location = storeLocation(merchant.storeRegionCode ?? merchant.regionCode ?? nestedStore.regionCode);
    const targetRegionCodes = normalizeAdminRegionTargetCodes(row.targetRegionCodes ?? row.districts);
    const originalPrice = asNumber(row.originalPrice);
    const discountPrice = asNumber(row.discountPrice);
    return { couponId: uiIdFor(row.id), merchantId: row.storeId, merchantName: asText(merchant.merchantName, row.merchantId), branchName: asText(merchant.branchName, "본점"), address: location.label, storeAddress: asText(merchant.address) || asText(nestedStore.address) || undefined, storeRegionCode: location.code, storeRegionLabel: location.label, phone: asText(merchant.phone), businessHours: hoursDto(merchant.businessHours), closedDay: asText(merchant.regularClosedDay), title: row.title, description: asText(row.description), couponType: asCouponType(row.couponType), specialCutoffTime: row.specialCutoffTime, originalPrice, discountPrice, discountRate: asNumber(row.discountRate, originalPrice > 0 ? Math.round((originalPrice - discountPrice) * 100 / originalPrice) : 0), usageType: "VISIT", targetRadiusKm: asNumber(row.radiusKm), targetRegionCodes, remainingQuantity: asNumber(row.quantity), status: asNumber(row.quantity) > 0 && row.status !== "ended" ? "ACTIVE" : "SOLD_OUT", publishedAt: row.issuedAt, usageStartDate: asDate(row.usageStartDate ?? row.validDateRange?.start), usageEndDate: asDate(row.usageEndDate ?? row.validDateRange?.end), ...mediaFields(row) };
  }
  const meta = row.metadata ?? {};
  const store = row.store_metadata ?? {};
  const nestedStore = storeMetadata(store.storeMetadata);
  const location = storeLocation(store.regionCode ?? store.storeRegionCode ?? nestedStore.regionCode);
  const targetRegionCodes = normalizeAdminRegionTargetCodes(meta.targetRegionCodes ?? meta.districts);
  const originalPrice = asNumber(row.original_price ?? meta.originalPrice);
  const discountPrice = asNumber(row.discounted_price ?? meta.discountPrice);
  const usageModes = asStrings(meta.usageModes);
  return { couponId: uiIdFor(row.id), merchantId: row.store_id, merchantName: row.merchant_name || row.store_name, branchName: asText(store.branchName, row.store_name), address: location.label, storeAddress: asText(store.address) || asText(nestedStore.address) || undefined, storeRegionCode: location.code, storeRegionLabel: location.label, phone: asText(store.phone), businessHours: hoursDto(store.businessHours), closedDay: asText(store.regularClosedDay), title: row.title, description: row.description, couponType: asCouponType(row.coupon_type), specialCutoffTime: row.special_cutoff_time ?? (asText(meta.specialCutoffTime) || undefined), originalPrice, discountPrice, discountRate: asNumber(meta.discountRate, originalPrice > 0 ? Math.round((originalPrice - discountPrice) * 100 / originalPrice) : 0), usageType: "VISIT", targetRadiusKm: asNumber(meta.radiusKm), latitude: typeof store.latitude === "number" ? store.latitude : undefined, longitude: typeof store.longitude === "number" ? store.longitude : undefined, targetRegionCodes, remainingQuantity: row.remaining_quantity, status: row.remaining_quantity > 0 ? "ACTIVE" : "SOLD_OUT", usageStartDate: asDate(row.usage_start_date ?? meta.usageStartDate ?? (meta as any).usage_start_date ?? (meta as any).validFrom), usageEndDate: asDate(row.usage_end_date ?? meta.usageEndDate ?? (meta as any).usage_end_date ?? (meta as any).validUntil), ...mediaFields(row) };
}

export function createSharedConsumerBridge(api: DangamApi) {
  const shared = consumerCoupons(api);
  return {
    async listCoupons(filters: { regionCodes?: string[] } = {}): Promise<ConsumerCouponDto[]> { return (await shared.homeFeed({ regionCodes: filters.regionCodes })).map(toConsumerDto); },
    async claimCoupon(uiCouponId: string, options: ClaimOptions = {}) { const couponId = uuidByUiId.get(uiCouponId) ?? (/^[0-9a-f-]{36}$/i.test(uiCouponId) ? uiCouponId : undefined); if (!couponId) throw new Error("쿠폰 목록을 다시 불러온 뒤 시도해 주세요."); const issue = await shared.claim(couponId, options); return { id: issue.id, couponId: issue.coupon_id, status: issue.status, redemptionCode: issue.redemption_code, snapshot: issue.snapshot }; },
    wallet: () => shared.wallet(),
    listen: (onChange: () => void, signal: AbortSignal) => shared.listen(onChange, signal),
  };
}
