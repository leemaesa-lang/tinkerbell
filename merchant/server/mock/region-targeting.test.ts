import { describe, expect, it } from "vitest";
import { findAdminRegionCode } from "../../packages/region-picker/src/regions";
import { centralStore, DEMO_STORE_ID } from "./central-store";

const yeoksam1 = findAdminRegionCode("서울특별시", "강남구", "역삼1동");
const nonTargetDong = findAdminRegionCode("서울특별시", "강남구", "논현1동");
if (!yeoksam1 || !nonTargetDong) throw new Error("지역 코드 fixture를 찾을 수 없습니다.");

const representativeCouponId = "550e8400-e29b-41d4-a716-446655440101";

describe("central consumer region targeting", () => {
  it("returns the Yeoksam-targeted coupon only for the same official 10-digit dong code", () => {
    expect(centralStore.consumerFeed([yeoksam1]).some((coupon) => coupon.id === representativeCouponId)).toBe(true);
    expect(centralStore.consumerFeed([nonTargetDong]).some((coupon) => coupon.id === representativeCouponId)).toBe(false);
    expect(centralStore.consumerFeed(["역삼1동"]).some((coupon) => coupon.id === representativeCouponId)).toBe(false);
  });

  it("uses the same region code for consumer trial discovery and rejects name-only API targets", () => {
    expect(centralStore.listConsumerCampaigns([yeoksam1]).some((campaign) => campaign.id === "550e8400-e29b-41d4-a716-446655440501")).toBe(true);
    expect(centralStore.listConsumerCampaigns(["역삼1동"]).some((campaign) => campaign.id === "550e8400-e29b-41d4-a716-446655440501")).toBe(false);
    expect(() => centralStore.createCoupon({
      storePublicId: DEMO_STORE_ID,
      idempotencyKey: `invalid-region-${Date.now()}`,
      title: "잘못된 지역 코드 테스트",
      startsOn: "2026-10-17",
      endsOn: "2026-10-17",
      quantity: 1,
      targetRegions: ["역삼1동"],
    })).toThrow("공통 행정동 10자리 코드");
  });
});
