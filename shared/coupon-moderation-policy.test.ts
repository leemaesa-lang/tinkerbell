import { describe, expect, it } from "vitest";
import { isAdultCouponReviewCategory, requiresAdultOnlyCouponReview, requiresCouponAdminReview, requiresHeadquartersCouponReview } from "./coupon-moderation-policy";

describe("coupon moderation policy", () => {
  it("requires HQ review for explicitly HQ-funded trial coupons", () => {
    expect(requiresHeadquartersCouponReview("trial", "hq")).toBe(true);
    expect(requiresHeadquartersCouponReview("trial", "hq_review")).toBe(true);
    expect(requiresCouponAdminReview({ couponType: "trial", freeDistributionMode: "hq_review" })).toBe(true);
  });

  it("does not treat ordinary discounts or subscription benefits as HQ funded", () => {
    expect(requiresHeadquartersCouponReview("discount", null)).toBe(false);
    expect(requiresHeadquartersCouponReview("trial", "subscription")).toBe(false);
    expect(requiresHeadquartersCouponReview("hq_free", "subscription")).toBe(false);
  });

  it("queues only adult-category coupons for post-live review, independently from age locks", () => {
    expect(requiresHeadquartersCouponReview("hq_free", null)).toBe(true);
    expect(requiresAdultOnlyCouponReview(true)).toBe(true);
    expect(isAdultCouponReviewCategory("주류/유흥")).toBe(true);
    expect(isAdultCouponReviewCategory("일반 음식점")).toBe(false);
    expect(requiresCouponAdminReview({ couponType: "discount", isAdultStoreCategory: true })).toBe(true);
    expect(requiresCouponAdminReview({ couponType: "discount", isAdultStoreCategory: false })).toBe(false);
    expect(requiresCouponAdminReview({ couponType: "trial", isAdultStoreCategory: true })).toBe(true);
    expect(requiresCouponAdminReview({ couponType: "trial", isAdultStoreCategory: false })).toBe(false);
  });
});
