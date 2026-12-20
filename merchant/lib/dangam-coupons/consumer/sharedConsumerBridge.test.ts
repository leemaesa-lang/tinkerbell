import { describe, expect, it } from "vitest";
import type { AnyCouponFeedItem } from "../shared/consumer";
import { toConsumerDto } from "./sharedConsumerBridge";

describe("consumer region target codes", () => {
  it("preserves official dong, district-wide and nationwide target codes", () => {
    const row = {
      id: "region-coupon",
      store_id: "test-store",
      store_name: "테스트 매장",
      merchant_name: "테스트 매장",
      title: "지역 타깃 테스트",
      description: "",
      coupon_type: "discount",
      original_price: 10000,
      discounted_price: 8000,
      remaining_quantity: 3,
      metadata: { districts: ["1168064000", "__district__:서울특별시:강남구", "__nationwide__"] },
    } as unknown as AnyCouponFeedItem;

    expect(toConsumerDto(row).targetRegionCodes).toEqual([
      "1168064000",
      "__district__:서울특별시:강남구",
      "__nationwide__",
    ]);
  });
});
