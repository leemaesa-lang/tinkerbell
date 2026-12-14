import { describe, expect, it } from "vitest";
import { adultReviewDeadline, couponHoldShortfallKrw, couponIssueHoldKrw, couponRedemptionCanProceed, couponTerminalReleaseKrw, couponUnredeemedHoldKrw, deriveAdultRestricted, isAdultReviewOverdue } from "./coupon-lifecycle";

describe("production coupon lifecycle policy", () => {
  it("charges only base quantity regardless of distribution multiplier and exempts HQ-funded coupons", () => {
    expect(couponIssueHoldKrw({ quantity: 4, couponType: "discount", freeDistributionMode: null })).toBe(4_000);
    expect(couponIssueHoldKrw({ quantity: 4, couponType: "discount", discountMode: "service", freeDistributionMode: null })).toBe(0);
    expect(couponIssueHoldKrw({ quantity: 1, couponType: "discount", discountMode: "service", freeDistributionMode: null })).toBe(0);
    expect(couponIssueHoldKrw({ quantity: 4, couponType: "hq_free", freeDistributionMode: "hq" })).toBe(0);
    expect(couponIssueHoldKrw({ quantity: 4, couponType: "special", freeDistributionMode: "hq_review" })).toBe(0);
  });

  it("releases only held funds not already settled at successful redemption", () => {
    expect(couponUnredeemedHoldKrw(5_000, 2_000, 0)).toBe(3_000);
    expect(couponUnredeemedHoldKrw(5_000, 2_000, 1_000)).toBe(2_000);
  });

  it("tops up only the unused base PIN quota and never charges service coupons", () => {
    const initial = { quantity: 10, redeemedCount: 0, held: 0, settled: 0, released: 0, couponType: "discount" };
    expect(couponHoldShortfallKrw(initial)).toBe(10_000);
    expect(couponHoldShortfallKrw({ ...initial, redeemedCount: 2, held: 10_000, settled: 2_000 })).toBe(0);
    expect(couponHoldShortfallKrw({ ...initial, redeemedCount: 2, held: 10_000, settled: 2_000, released: 2_000 })).toBe(2_000);
    expect(couponHoldShortfallKrw({ ...initial, discountMode: "service" })).toBe(0);
  });

  it("derives age restriction from adult store category or explicit minor restriction, never client flags", () => {
    expect(deriveAdultRestricted("주류/유흥", false)).toBe(true);
    expect(deriveAdultRestricted("카페·디저트", true)).toBe(true);
    expect(deriveAdultRestricted("카페·디저트", false)).toBe(false);
  });

  it("uses a 48-hour review deadline as a queue signal only", () => {
    const liveAt = new Date("2026-11-01T00:00:00.000Z");
    expect(adultReviewDeadline(liveAt).toISOString()).toBe("2026-11-03T00:00:00.000Z");
    expect(isAdultReviewOverdue(adultReviewDeadline(liveAt), new Date("2026-11-02T23:59:59.999Z"))).toBe(false);
    expect(isAdultReviewOverdue(adultReviewDeadline(liveAt), new Date("2026-11-03T00:00:00.001Z"))).toBe(true);
  });

  it("allows redemptions up to base quantity but stops on admin pause or coupon closure", () => {
    expect(couponRedemptionCanProceed({ redeemedCount: 2, quantity: 3, status: "active" })).toBe(true);
    expect(couponRedemptionCanProceed({ redeemedCount: 3, quantity: 3, status: "active" })).toBe(false);
    expect(couponRedemptionCanProceed({ redeemedCount: 0, quantity: 3, status: "active", adminPausedAt: new Date() })).toBe(false);
  });

  it("retains collateral on pause and releases only unredeemed PIN collateral at final end or close", () => {
    expect(couponTerminalReleaseKrw("paused", 10_000, 1_000, 0)).toBe(0);
    expect(couponTerminalReleaseKrw("active", 10_000, 1_000, 0)).toBe(0);
    expect(couponTerminalReleaseKrw("ended", 10_000, 1_000, 2_000)).toBe(7_000);
    expect(couponTerminalReleaseKrw("closed", 10_000, 1_000, 2_000)).toBe(7_000);
  });
});
