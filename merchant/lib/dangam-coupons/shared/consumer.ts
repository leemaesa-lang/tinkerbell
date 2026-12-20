import { DangamApi } from "./api";

export type ConsumerMediaFeedItem = { id: string; kind: "image" | "video"; name?: string; url?: string; dataUrl?: string; posterUrl?: string; posterDataUrl?: string; durationSeconds?: number };
export type CouponFeedItem = {
  id: string; store_id: string; store_name: string; merchant_name: string; store_metadata: Record<string, unknown>;
  title: string; description: string; terms: string; campaign_kind: "standard" | "experience";
  coupon_type?: "special" | "discount" | "trial" | "hq_free" | "meetup"; metadata: Record<string, unknown>;
  discount_type: "percent" | "fixed" | "free"; discount_value: number; original_price: number | null;
  discounted_price: number | null; quantity: number; issued_count: number; remaining_quantity: number;
  starts_at: string; ends_at: string; usage_start_date?: string; usage_end_date?: string;
  region_label?: string; special_cutoff_time?: string; media_items?: ConsumerMediaFeedItem[];
  imageUrl?: string; mediaUrl?: string; foodImageUrl?: string; videoUrl?: string; mediaType?: string;
};
export type PartnerCouponFeedItem = {
  id: string; merchantId: string; storeId: string; title: string; description?: string;
  originalPrice: number; discountPrice: number; discountRate: number; couponType?: string;
  specialCutoffTime?: string; usageStartDate?: string; usageEndDate?: string;
  usageType?: string; memberOnly?: boolean; quantity: number; radiusKm?: number; targetRegionCodes?: string[]; districts?: string[];
  validDateRange?: { start?: string; end?: string };
  merchantInfo?: { merchantName?: string; branchName?: string; address?: string; regionCode?: string; storeRegionCode?: string; storeMetadata?: Record<string, unknown>; phone?: string; businessHours?: string; regularClosedDay?: string; imageUrl?: string; mediaUrl?: string; foodImageUrl?: string; videoUrl?: string; mediaType?: string };
  mediaItems?: ConsumerMediaFeedItem[]; imageUrl?: string; mediaUrl?: string; foodImageUrl?: string;
  videoUrl?: string; mediaType?: string; status?: string; issuedAt?: string;
};
export type AnyCouponFeedItem = CouponFeedItem | PartnerCouponFeedItem;
export type IssueSnapshot = { title: string; description: string; terms: string; campaignKind?: "standard" | "experience"; metadata?: Record<string, unknown>; discountType: "percent" | "fixed" | "free"; discountValue: number; originalPrice: number | null; discountedPrice: number | null; storeId: string; storeName: string; merchantName?: string; storeMetadata?: Record<string, unknown>; redemptionOptions?: ClaimOptions };
export type MyCoupon = { id: string; coupon_id: string; status: "issued" | "redeemed" | "expired" | "revoked"; effective_status: string; snapshot: IssueSnapshot; redemption_code: string; claimed_at: string; expires_at: string; redeemed_at: string | null };
export type ConsumerFeedFilters = { storeId?: string; regionCodes?: string[]; campaignKind?: "standard" | "experience" };
export type ClaimOptions = { visitDate?: string; pickupTime?: string; partySize?: number; referralCode?: string };

export function consumerCoupons(api: DangamApi) {
  return {
    homeFeed: (filters: ConsumerFeedFilters = {}) => { const params = new URLSearchParams(); if (filters.storeId) params.set("storeId", filters.storeId); if (filters.regionCodes?.length) params.set("regionCodes", filters.regionCodes.join(",")); if (filters.campaignKind) params.set("campaignKind", filters.campaignKind); return api.request<AnyCouponFeedItem[]>(`/v1/coupons${params.size ? `?${params}` : ""}`); },
    claim: (couponId: string, options: ClaimOptions = {}) => api.request<MyCoupon>(`/v1/coupons/${encodeURIComponent(couponId)}/claims`, { method: "POST", body: JSON.stringify(options) }),
    wallet: () => api.request<MyCoupon[]>("/v1/me/coupons"),
    listen: (onChange: () => void, signal: AbortSignal) => api.subscribe("/v1/events", () => onChange(), signal),
  };
}
