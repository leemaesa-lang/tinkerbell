import { describe, expect, it } from "vitest";
import { formatCouponInventoryLabels } from "./coupon-inventory-labels";

describe("coupon inventory labels", () => {
  it("formats authoritative issue capacity and live remaining count as 매", () => {
    expect(formatCouponInventoryLabels(30, 7)).toEqual({
      totalQuantity: 30,
      remainingQuantity: 7,
      issueLabel: "선착순 30매 한정",
      remainingLabel: "7매 남음",
    });
  });

  it("does not invent a total when the API omits it", () => {
    expect(formatCouponInventoryLabels(undefined, 7)).toEqual({
      totalQuantity: undefined,
      remainingQuantity: 7,
      issueLabel: undefined,
      remainingLabel: "7매 남음",
    });
  });

  it("rejects invalid or inconsistent totals without discarding valid remaining stock", () => {
    for (const total of [0, -1, 7.5, Number.NaN, "30"]) {
      expect(formatCouponInventoryLabels(total, 7).issueLabel).toBeUndefined();
    }
    expect(formatCouponInventoryLabels(6, 7)).toEqual({
      totalQuantity: undefined,
      remainingQuantity: 7,
      issueLabel: undefined,
      remainingLabel: "7매 남음",
    });
  });

  it("shows sold-out quantity as zero without changing the total", () => {
    expect(formatCouponInventoryLabels(30, 0)).toEqual({
      totalQuantity: 30,
      remainingQuantity: 0,
      issueLabel: "선착순 30매 한정",
      remainingLabel: "0매 남음",
    });
  });

  it("omits invalid remaining quantities rather than presenting a fabricated zero", () => {
    expect(formatCouponInventoryLabels(30, undefined)).toEqual({
      totalQuantity: 30,
      remainingQuantity: undefined,
      issueLabel: "선착순 30매 한정",
      remainingLabel: undefined,
    });
  });
});
