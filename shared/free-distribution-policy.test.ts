import { describe, expect, it } from "vitest";
import { summarizeMonthlyFreeCouponQuota } from "./free-distribution-policy";

describe("monthly subscription-free coupon quota", () => {
  it("counts only this store's subscription-free quantities in the current Korea month", () => {
    const result = summarizeMonthlyFreeCouponQuota([
      { storeId: "store-a", createdAt: "2026-11-01T00:10:00+09:00", quantity: 30, freeDistributionMode: "subscription" },
      { storeId: "store-a", createdAt: "2026-11-01T00:11:00+09:00", quantity: 25, freeDistributionMode: "subscription" },
      { storeId: "store-a", createdAt: "2026-10-31T23:59:00+09:00", quantity: 12, freeDistributionMode: "subscription" },
      { storeId: "store-a", createdAt: "2026-11-01T00:12:00+09:00", quantity: 40, freeDistributionMode: "hq" },
      { storeId: "store-b", createdAt: "2026-11-01T00:12:00+09:00", quantity: 40, freeDistributionMode: "subscription" },
    ], "store-a", false, new Date("2026-11-01T01:00:00+09:00"));

    expect(result).toEqual({
      monthKey: "2026-11",
      limit: 50,
      issuedQuantity: 55,
      remainingQuantity: 0,
      subscriptionActive: false,
    });
  });
});
