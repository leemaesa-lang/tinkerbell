export type CouponInventoryLabels = {
  totalQuantity?: number;
  remainingQuantity?: number;
  issueLabel?: string;
  remainingLabel?: string;
};

function nonNegativeSafeInteger(value: unknown): number | undefined {
  const count = typeof value === "number" ? value : Number.NaN;
  return Number.isSafeInteger(count) && count >= 0 ? count : undefined;
}

export function formatCouponInventoryLabels(totalValue: unknown, remainingValue: unknown): CouponInventoryLabels {
  const remainingQuantity = nonNegativeSafeInteger(remainingValue);
  const candidateTotal = nonNegativeSafeInteger(totalValue);
  const totalQuantity = candidateTotal !== undefined
    && candidateTotal > 0
    && (remainingQuantity === undefined || candidateTotal >= remainingQuantity)
    ? candidateTotal
    : undefined;

  return {
    totalQuantity,
    remainingQuantity,
    issueLabel: totalQuantity === undefined ? undefined : `선착순 ${totalQuantity.toLocaleString("ko-KR")}매 한정`,
    remainingLabel: remainingQuantity === undefined ? undefined : `${remainingQuantity.toLocaleString("ko-KR")}매 남음`,
  };
}
