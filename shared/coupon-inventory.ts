export type CouponIssueCapacityState = {
  quantity: number;
  distributionMultiplier: number;
  issuedCount: number;
  remaining: number;
  freeDistributionMode?: string | null;
};

/** Total vouchers that may ever be issued for a coupon. Subscription-free coupons are one slot per base quantity. */
export function couponDistributionCapacity(
  quantity: number,
  distributionMultiplier: number,
  freeDistributionMode?: string | null,
): number {
  if (!Number.isSafeInteger(quantity) || quantity < 0) return 0;
  if (freeDistributionMode === "subscription") return quantity;
  if (!Number.isSafeInteger(distributionMultiplier) || distributionMultiplier < 0) return 0;
  const capacity = quantity * distributionMultiplier;
  return Number.isSafeInteger(capacity) ? capacity : 0;
}

/** Remaining issue slots are bounded by the cumulative distribution cap. */
export function couponRemainingIssueCapacity(
  quantity: number,
  distributionMultiplier: number,
  issuedCount: number,
  freeDistributionMode?: string | null,
): number {
  if (!Number.isSafeInteger(issuedCount) || issuedCount < 0) return 0;
  return Math.max(0, couponDistributionCapacity(quantity, distributionMultiplier, freeDistributionMode) - issuedCount);
}

/** Fail closed if either the cumulative cap or the persisted remaining counter is exhausted. */
export function hasCouponIssueCapacity(state: CouponIssueCapacityState): boolean {
  return Number.isSafeInteger(state.issuedCount)
    && state.issuedCount >= 0
    && Number.isSafeInteger(state.remaining)
    && state.remaining > 0
    && state.issuedCount < couponDistributionCapacity(state.quantity, state.distributionMultiplier, state.freeDistributionMode);
}

/** Project the atomic counter transition after a successful claim. */
export function couponIssueCountersAfterClaim<T extends Pick<CouponIssueCapacityState, "issuedCount" | "remaining">>(state: T): Pick<CouponIssueCapacityState, "issuedCount" | "remaining"> {
  return {
    issuedCount: state.issuedCount + 1,
    remaining: Math.max(0, state.remaining - 1),
  };
}
