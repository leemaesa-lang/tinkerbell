import { describe, expect, it } from "vitest";
import { findAdminRegionCode } from "@tinkerbell/region-picker";
import { claimSharedCoupon, createSharedDraft, getSharedCoupon, listSharedActive, publishSharedCoupon } from "./shared-coupons";

describe("shared coupon hardening", () => {
  it("returns the same issue for a retried idempotent claim", () => {
    const coupon = createSharedDraft("store-test", {
      title: "테스트 쿠폰",
      discountType: "fixed",
      discountValue: 1000,
      quantity: 1,
      startsAt: new Date().toISOString(),
      endsAt: new Date(Date.now() + 86_400_000).toISOString(),
      metadata: { targetRegionCodes: [findAdminRegionCode("서울특별시", "강남구", "역삼1동")] },
    });
    publishSharedCoupon(coupon.id);
    const yeoksamCode = findAdminRegionCode("서울특별시", "강남구", "역삼1동")!;
    expect(listSharedActive([yeoksamCode]).some((row) => row.id === coupon.id)).toBe(true);
    expect(listSharedActive(["역삼1동"]).some((row) => row.id === coupon.id)).toBe(false);
    const first = claimSharedCoupon("user-test", coupon.id, { idempotencyKey: "claim-1" });
    const retry = claimSharedCoupon("user-test", coupon.id, { idempotencyKey: "claim-1" });
    expect(retry.id).toBe(first.id);
    expect(getSharedCoupon(coupon.id)?.remaining_quantity).toBe(0);
  });

  it("increments a coupon version when its state changes", () => {
    const coupon = createSharedDraft("store-version", {
      title: "버전 쿠폰",
      discountType: "percent",
      discountValue: 10,
      quantity: 2,
      startsAt: new Date().toISOString(),
      endsAt: new Date(Date.now() + 86_400_000).toISOString(),
    });
    const before = coupon.version;
    publishSharedCoupon(coupon.id);
    expect(getSharedCoupon(coupon.id)?.version).toBeGreaterThan(before);
  });
});
