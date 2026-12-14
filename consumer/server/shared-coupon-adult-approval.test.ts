import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  claimSharedCoupon,
  createSharedDraft,
  listSharedActive,
  listSharedWallet,
  publishSharedCoupon,
  redeemSharedIssueForStore,
  setSharedCouponStatus,
} from "./shared-coupons";

const DONG_CODE = "1168064000";
const TEST_BUSINESS_REGISTRATION_HASH = "b".repeat(64);

function createAdultCoupon(options: { category?: string; minorRestricted?: boolean; couponType?: "discount" | "trial" } = {}) {
  return createSharedDraft(`consumer-adult-preview-${randomUUID()}`, {
    serverBusinessRegistrationHash: TEST_BUSINESS_REGISTRATION_HASH,
    title: "Preview 성인 제한 검수 쿠폰",
    couponType: options.couponType ?? "discount",
    isAdultOnly: options.category === undefined && !options.minorRestricted,
    discountType: "fixed",
    discountValue: 1000,
    originalPrice: 5000,
    quantity: 3,
    startsAt: new Date().toISOString(),
    endsAt: new Date(Date.now() + 86_400_000).toISOString(),
    metadata: {
      targetRegionCodes: [DONG_CODE],
      ...(options.category ? { storeMetadata: { category: options.category } } : {}),
      ...(options.minorRestricted ? { minorRestricted: true } : {}),
    },
  });
}

describe("Consumer adult-restricted coupon post-live policy", () => {
  it("publishes an age-locked coupon immediately without misclassifying it as adult-category review", () => {
    const coupon = createAdultCoupon();
    expect(coupon.status).toBe("draft");

    const published = publishSharedCoupon(coupon.id);
    expect(published.status).toBe("active");
    expect(published.adultApprovalStatus).toBe("not_required");
    expect(published.published_at).not.toBeNull();
    expect(listSharedActive([DONG_CODE], undefined, true).some(row => row.id === coupon.id)).toBe(true);
    expect(listSharedActive([DONG_CODE]).some(row => row.id === coupon.id)).toBe(false);
    expect(listSharedActive([DONG_CODE], undefined, false).some(row => row.id === coupon.id)).toBe(false);

    expect(() => claimSharedCoupon("consumer-minor", coupon.id, { regionCodes: [DONG_CODE], isVerifiedAdult: false }))
      .toThrowError(expect.objectContaining({ code: "AGE_RESTRICTED" }));
    expect(claimSharedCoupon("consumer-adult", coupon.id, { regionCodes: [DONG_CODE], isVerifiedAdult: true }).status)
      .toBe("issued");
  });

  it("rechecks the verified-age session for an existing claim and blocks use after an admin pause", () => {
    const coupon = createAdultCoupon();
    publishSharedCoupon(coupon.id);
    const issue = claimSharedCoupon("consumer-adult-wallet", coupon.id, { regionCodes: [DONG_CODE], isVerifiedAdult: true });

    expect(listSharedWallet("consumer-adult-wallet", true)).toContain(issue);
    expect(listSharedWallet("consumer-adult-wallet", false)).not.toContain(issue);
    expect(() => redeemSharedIssueForStore(coupon.store_id, issue.redemption_code, false))
      .toThrowError(expect.objectContaining({ code: "AGE_RESTRICTED" }));

    setSharedCouponStatus(coupon.id, "paused");
    expect(listSharedActive([DONG_CODE], undefined, true).some(row => row.id === coupon.id)).toBe(false);
    expect(listSharedWallet("consumer-adult-wallet", true)).not.toContain(issue);
    expect(() => redeemSharedIssueForStore(coupon.store_id, issue.redemption_code, true))
      .toThrowError(expect.objectContaining({ code: "AGE_RESTRICTED" }));
    expect(issue.status).toBe("issued");
  });

  it("derives restrictions from the store category and applies a merchant minor-restriction checkbox at claim time", () => {
    const categoryRestricted = createAdultCoupon({ category: "주류/유흥" });
    publishSharedCoupon(categoryRestricted.id);
    expect(categoryRestricted.isAdultOnly).toBe(true);
    expect(categoryRestricted.adultApprovalStatus).toBe("pending_approval");
    expect(listSharedActive([DONG_CODE]).some(row => row.id === categoryRestricted.id)).toBe(false);
    expect(() => claimSharedCoupon("category-minor", categoryRestricted.id, { regionCodes: [DONG_CODE] }))
      .toThrowError(expect.objectContaining({ code: "AGE_RESTRICTED" }));

    const merchantRestricted = createAdultCoupon({ minorRestricted: true });
    publishSharedCoupon(merchantRestricted.id);
    expect(merchantRestricted.adultApprovalStatus).toBe("not_required");
    expect(listSharedActive([DONG_CODE]).some(row => row.id === merchantRestricted.id)).toBe(false);
    expect(() => claimSharedCoupon("checkbox-minor", merchantRestricted.id, { regionCodes: [DONG_CODE] }))
      .toThrowError(expect.objectContaining({ code: "AGE_RESTRICTED" }));

    const adultTrial = createAdultCoupon({ category: "주류/유흥", couponType: "trial" });
    publishSharedCoupon(adultTrial.id);
    expect(adultTrial.adultApprovalStatus).toBe("pending_approval");
    expect(listSharedActive([DONG_CODE]).some(row => row.id === adultTrial.id)).toBe(false);
    expect(() => claimSharedCoupon("trial-minor", adultTrial.id, { regionCodes: [DONG_CODE] }))
      .toThrowError(expect.objectContaining({ code: "AGE_RESTRICTED" }));
  });
});
