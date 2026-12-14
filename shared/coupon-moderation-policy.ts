import { normalizeStoreCategory } from "./store-category";

export type CouponFreeDistributionMode = "hq" | "subscription" | "hq_review";

/** Only the adult store category enters the post-live Admin review queue; age locks alone do not. */
export function isAdultCouponReviewCategory(storeCategory: unknown): boolean {
  return normalizeStoreCategory(storeCategory) === "주류/유흥";
}

export function requiresAdultOnlyCouponReview(isAdultStoreCategory: boolean | null | undefined): boolean {
  return isAdultStoreCategory === true;
}

/**
 * Explicit HQ-funded modes require review even when the linked coupon is a
 * trial reward. Ordinary discounts, including 100% discounts, are not HQ-funded
 * unless the business/admin explicitly marks the distribution mode as HQ.
 * Subscription-benefit coupons follow their own amount/quota rules.
 */
export function requiresHeadquartersCouponReview(
  couponType: string | null | undefined,
  freeDistributionMode?: CouponFreeDistributionMode | null,
): boolean {
  const mode = freeDistributionMode ?? (couponType === "hq_free" ? "hq" : null);
  return mode === "hq" || mode === "hq_review";
}

/** Central moderation decision shared by Merchant, Admin, Consumer and Preview. */
export function requiresCouponAdminReview(input: {
  couponType?: string | null;
  freeDistributionMode?: CouponFreeDistributionMode | null;
  isAdultStoreCategory?: boolean | null;
}): boolean {
  return requiresAdultOnlyCouponReview(input.isAdultStoreCategory)
    || requiresHeadquartersCouponReview(input.couponType, input.freeDistributionMode);
}
