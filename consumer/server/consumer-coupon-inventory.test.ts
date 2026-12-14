import { describe, expect, it } from "vitest";
import type { ConsumerCouponDto } from "../shared/integration-contract";
import { projectCouponInventory } from "./shared-business-coupon-repository";
import { serializeConsumerCouponFeedItem } from "./consumer-api";

const baseCoupon = {
  couponId: "coupon-public-id",
  storePublicId: "store-public-id",
  merchantId: "store-public-id",
  merchantName: "매장",
  branchName: "본점",
  address: "서울특별시 강남구 역삼1동",
  phone: "매장 연락처는 매장 앱에서 확인해 주세요.",
  businessHours: { open: "00:00", close: "00:00" },
  closedDay: "정보 없음",
  title: "테스트 쿠폰",
  originalPrice: 5000,
  discountPrice: 4000,
  discountRate: 20,
  usageType: "VISIT" as const,
  targetScope: "dong" as const,
  targetAreaLevel: null,
  targetDistrictCode: null,
  targetDongCodes: [],
  targetRegionCodes: [],
  remainingQuantity: 4,
  status: "ACTIVE" as const,
} satisfies Pick<ConsumerCouponDto,
  | "couponId" | "storePublicId" | "merchantId" | "merchantName" | "branchName" | "address" | "phone"
  | "businessHours" | "closedDay" | "title" | "originalPrice" | "discountPrice" | "discountRate"
  | "usageType" | "targetScope" | "targetAreaLevel" | "targetDistrictCode" | "targetDongCodes"
  | "targetRegionCodes" | "remainingQuantity" | "status"
>;

describe("consumer coupon inventory projection and API serialization", () => {
  it("projects ordinary coupons using quantity multiplied by distribution multiplier", () => {
    expect(projectCouponInventory({
      quantity: 5,
      distributionMultiplier: 3,
      freeDistributionMode: null,
      remaining: 4,
    })).toEqual({ totalQuantity: 15, remainingQuantity: 4 });
  });

  it("projects subscription-free coupons using base quantity, not the multiplier", () => {
    expect(projectCouponInventory({
      quantity: 7,
      distributionMultiplier: 9,
      freeDistributionMode: "subscription",
      remaining: 2,
    })).toEqual({ totalQuantity: 7, remainingQuantity: 2 });
  });

  it("serializes total capacity separately from current remaining and cumulative downloads", () => {
    const serialized = serializeConsumerCouponFeedItem({
      ...baseCoupon,
      totalQuantity: 15,
      downloadCount: 9,
    });

    expect(serialized).toMatchObject({
      totalQuantity: 15,
      total_quantity: 15,
      quantity: 4,
      remaining_quantity: 4,
      issued_count: 9,
      download_count: 9,
    });
  });

  it("omits the additive total when an older DTO does not provide it", () => {
    const serialized = serializeConsumerCouponFeedItem(baseCoupon);
    expect(serialized.totalQuantity).toBeUndefined();
    expect(serialized.total_quantity).toBeUndefined();
    expect(serialized.remaining_quantity).toBe(4);
  });
});
