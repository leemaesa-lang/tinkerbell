import { describe, expect, it } from "vitest";
import {
  couponDistributionCapacity,
  couponIssueCountersAfterClaim,
  couponRemainingIssueCapacity,
  hasCouponIssueCapacity,
} from "./coupon-inventory";

describe("coupon issuance capacity", () => {
  it("sets ordinary issue target to quantity multiplied by the distribution multiplier", () => {
    expect(couponDistributionCapacity(5, 3)).toBe(15);
    expect(couponRemainingIssueCapacity(5, 3, 0)).toBe(15);
    expect(couponRemainingIssueCapacity(5, 3, 7)).toBe(8);
    expect(couponRemainingIssueCapacity(5, 3, 15)).toBe(0);
  });

  it("limits subscription-free coupons to base quantity so the monthly 50-slot cap cannot be bypassed", () => {
    expect(couponDistributionCapacity(50, 5, "subscription")).toBe(50);
    expect(couponRemainingIssueCapacity(10, 5, 3, "subscription")).toBe(7);
    expect(hasCouponIssueCapacity({
      quantity: 10,
      distributionMultiplier: 5,
      issuedCount: 9,
      remaining: 1,
      freeDistributionMode: "subscription",
    })).toBe(true);
    expect(hasCouponIssueCapacity({
      quantity: 10,
      distributionMultiplier: 5,
      issuedCount: 10,
      remaining: 1,
      freeDistributionMode: "subscription",
    })).toBe(false);
  });

  it("fails closed for invalid or overflowing counters", () => {
    expect(couponDistributionCapacity(-1, 3)).toBe(0);
    expect(couponDistributionCapacity(5, Number.NaN)).toBe(0);
    expect(couponDistributionCapacity(Number.MAX_SAFE_INTEGER, 5)).toBe(0);
    expect(couponRemainingIssueCapacity(5, 3, -1)).toBe(0);
  });

  it("allows the last issue slot and closes new issuance at zero remaining", () => {
    expect(hasCouponIssueCapacity({ quantity: 5, distributionMultiplier: 3, issuedCount: 14, remaining: 1 })).toBe(true);
    expect(hasCouponIssueCapacity({ quantity: 5, distributionMultiplier: 3, issuedCount: 15, remaining: 1 })).toBe(false);
    expect(hasCouponIssueCapacity({ quantity: 5, distributionMultiplier: 3, issuedCount: 14, remaining: 0 })).toBe(false);
  });

  it("decrements issuance capacity at claim time without mutating the input state", () => {
    const before = { issuedCount: 14, remaining: 1 };
    expect(couponIssueCountersAfterClaim(before)).toEqual({ issuedCount: 15, remaining: 0 });
    expect(before).toEqual({ issuedCount: 14, remaining: 1 });
  });
});
