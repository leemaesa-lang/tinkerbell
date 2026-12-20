import { randomUUID } from "node:crypto";
import { adminRegionMatchesTarget, normalizeAdminRegionTargetCodes } from "@tinkerbell/region-picker/regions";

export type SharedCouponStatus = "draft" | "active" | "paused" | "ended" | "archived";
export type SharedCoupon = {
  id: string;
  store_id: string;
  store_name: string;
  merchant_name: string;
  store_metadata: Record<string, unknown>;
  title: string;
  description: string;
  terms: string;
  campaign_kind: "standard" | "experience";
  metadata: Record<string, unknown>;
  discount_type: "percent" | "fixed" | "free";
  discount_value: number;
  original_price: number | null;
  discounted_price: number | null;
  quantity: number;
  issued_count: number;
  remaining_quantity: number;
  redeemed_count: number;
  downloaded_count: number;
  per_customer_limit: number;
  starts_at: string;
  ends_at: string;
  created_at: string;
  published_at: string | null;
  updated_at: string;
  status: SharedCouponStatus;
  version: number;
};

type Draft = {
  title: string;
  description?: string;
  terms?: string;
  campaignKind?: "standard" | "experience";
  metadata?: Record<string, unknown>;
  discountType: "percent" | "fixed" | "free";
  discountValue: number;
  originalPrice?: number | null;
  discountedPrice?: number | null;
  quantity: number;
  perCustomerLimit?: number;
  startsAt: string;
  endsAt: string;
};

type SharedIssue = {
  id: string;
  coupon_id: string;
  user_id: string;
  status: "issued" | "redeemed";
  claimed_at: string;
  redeemed_at: string | null;
  snapshot: SharedCoupon;
  redemption_code: string;
};

const coupons = new Map<string, SharedCoupon>();
const issues: SharedIssue[] = [];
const claimIdempotency = new Map<string, SharedIssue>();

const asNumber = (value: unknown, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const asRecord = (value: unknown) => value && typeof value === "object" ? value as Record<string, unknown> : {};

export function createSharedDraft(storeId: string, draft: Draft): SharedCoupon {
  const now = new Date().toISOString();
  const coupon: SharedCoupon = {
    id: randomUUID(), store_id: storeId, store_name: String(asRecord(draft.metadata).branchName ?? "본점"),
    merchant_name: String(asRecord(draft.metadata).merchantName ?? "단감 제휴 매장"),
    store_metadata: asRecord(draft.metadata).storeMetadata && typeof asRecord(draft.metadata).storeMetadata === "object" ? asRecord(draft.metadata).storeMetadata as Record<string, unknown> : {},
    title: draft.title, description: draft.description ?? "", terms: draft.terms ?? "",
    campaign_kind: draft.campaignKind ?? "standard", metadata: draft.metadata ?? {},
    discount_type: draft.discountType, discount_value: asNumber(draft.discountValue),
    original_price: draft.originalPrice ?? null, discounted_price: draft.discountedPrice ?? null,
    quantity: Math.max(1, Math.floor(asNumber(draft.quantity, 1))), issued_count: 0,
    remaining_quantity: Math.max(1, Math.floor(asNumber(draft.quantity, 1))), redeemed_count: 0, downloaded_count: 0,
    per_customer_limit: Math.max(1, Math.floor(asNumber(draft.perCustomerLimit, 1))), starts_at: draft.startsAt, ends_at: draft.endsAt,
    created_at: now, published_at: null, updated_at: now, status: "draft", version: 1,
  };
  coupons.set(coupon.id, coupon);
  return coupon;
}

export function listMerchantCoupons(storeId: string) { return Array.from(coupons.values()).filter(coupon => coupon.store_id === storeId).sort((a, b) => b.created_at.localeCompare(a.created_at)); }
export function getSharedCoupon(id: string) { return coupons.get(id); }
export function publishSharedCoupon(id: string) {
  const coupon = coupons.get(id); if (!coupon) throw new Error("쿠폰을 찾을 수 없습니다.");
  coupon.status = "active"; coupon.published_at = new Date().toISOString(); coupon.updated_at = coupon.published_at; coupon.version += 1; return coupon;
}
export function updateSharedCoupon(id: string, patch: Partial<Draft>) {
  const coupon = coupons.get(id); if (!coupon) throw new Error("쿠폰을 찾을 수 없습니다.");
  if (patch.title !== undefined) coupon.title = patch.title;
  if (patch.description !== undefined) coupon.description = patch.description;
  if (patch.terms !== undefined) coupon.terms = patch.terms;
  if (patch.metadata !== undefined) coupon.metadata = { ...coupon.metadata, ...patch.metadata };
  if (patch.endsAt !== undefined) coupon.ends_at = patch.endsAt;
  if (patch.startsAt !== undefined) coupon.starts_at = patch.startsAt;
  if (patch.discountedPrice !== undefined) coupon.discounted_price = patch.discountedPrice;
  coupon.updated_at = new Date().toISOString(); coupon.version += 1; return coupon;
}
export function setSharedCouponStatus(id: string, status: "active" | "paused" | "ended" | "archived") {
  const coupon = coupons.get(id); if (!coupon) throw new Error("쿠폰을 찾을 수 없습니다.");
  coupon.status = status; coupon.updated_at = new Date().toISOString(); coupon.version += 1; return coupon;
}
export function addSharedQuantity(id: string, add: number) {
  const coupon = coupons.get(id); if (!coupon) throw new Error("쿠폰을 찾을 수 없습니다.");
  const amount = Math.max(1, Math.floor(asNumber(add))); coupon.quantity += amount; coupon.remaining_quantity += amount; coupon.updated_at = new Date().toISOString(); coupon.version += 1; return coupon;
}
export function listSharedActive(regionCodes: string[] = [], campaignKind?: SharedCoupon["campaign_kind"]) {
  return Array.from(coupons.values()).filter(coupon => {
    if (coupon.status !== "active" || coupon.remaining_quantity <= 0) return false;
    if (campaignKind && coupon.campaign_kind !== campaignKind) return false;
    if (!regionCodes.length) return true;
    const targets = normalizeAdminRegionTargetCodes(coupon.metadata.targetRegionCodes ?? coupon.metadata.districts);
    return regionCodes.some(regionCode => targets.some(targetCode => adminRegionMatchesTarget(targetCode, regionCode)));
  });
}
export function claimSharedCoupon(userId: string, couponId: string, options: { visitDate?: string; pickupTime?: string; partySize?: number; idempotencyKey?: string }) {
  const idempotencyKey = options.idempotencyKey ? `${userId}:${couponId}:${options.idempotencyKey}` : "";
  const repeated = idempotencyKey ? claimIdempotency.get(idempotencyKey) : undefined;
  if (repeated) return repeated;
  const coupon = coupons.get(couponId); if (!coupon || coupon.status !== "active") throw new Error("쿠폰을 찾을 수 없습니다.");
  if (coupon.remaining_quantity <= 0) throw new Error("쿠폰이 모두 소진되었습니다.");
  const existing = issues.find(issue => issue.coupon_id === couponId && issue.user_id === userId && issue.status === "issued");
  if (existing) { if (idempotencyKey) claimIdempotency.set(idempotencyKey, existing); return existing; }
  const now = new Date().toISOString(); coupon.remaining_quantity -= 1; coupon.issued_count += 1; coupon.downloaded_count += 1; coupon.updated_at = now; coupon.version += 1;
  const issue: SharedIssue = { id: randomUUID(), coupon_id: couponId, user_id: userId, status: "issued", claimed_at: now, redeemed_at: null, snapshot: { ...coupon }, redemption_code: `DG-${couponId.slice(0, 8)}` };
  issues.unshift(issue); if (idempotencyKey) claimIdempotency.set(idempotencyKey, issue); return issue;
}
export function listSharedWallet(userId: string) { return issues.filter(issue => issue.user_id === userId); }
export function redeemSharedIssue(userId: string, issueId: string) {
  const issue = issues.find(item => item.id === issueId && item.user_id === userId); if (!issue) throw new Error("내 쿠폰을 찾을 수 없습니다.");
  if (issue.status !== "issued") throw new Error("이미 사용했거나 사용할 수 없는 쿠폰입니다.");
  issue.status = "redeemed"; issue.redeemed_at = new Date().toISOString(); const coupon = coupons.get(issue.coupon_id); if (coupon) { coupon.redeemed_count += 1; coupon.version += 1; } return issue;
}
