import { isStoreAdultRestricted } from "./store-category";

export const COUPON_UNIT_CHARGE_KRW = 1_000;
export const ADULT_REVIEW_WINDOW_MS = 48 * 60 * 60 * 1_000;

/** Wallet hold is based on base quantity only. Distribution slots never affect payment. */
export function couponIssueHoldKrw(input: {
  quantity: number;
  couponType: string;
  discountMode?: string | null;
  freeDistributionMode?: string | null;
}): number {
  if (!Number.isSafeInteger(input.quantity) || input.quantity < 0) return 0;
  if (input.discountMode === "service" || input.couponType === "hq_free" || input.freeDistributionMode === "hq" || input.freeDistributionMode === "hq_review") return 0;
  const amount = input.quantity * COUPON_UNIT_CHARGE_KRW;
  return Number.isSafeInteger(amount) ? amount : 0;
}

export function couponUnredeemedHoldKrw(held: number, settled: number, released: number): number {
  if (![held, settled, released].every(Number.isSafeInteger) || held < 0 || settled < 0 || released < 0) return 0;
  return Math.max(0, held - settled - released);
}
/** Pause keeps collateral locked; terminal end/closure returns only unredeemed PIN collateral. */
export function couponTerminalReleaseKrw(status: string, held: number, settled: number, released: number): number {
  if (status !== "ended" && status !== "closed") return 0;
  return couponUnredeemedHoldKrw(held, settled, released);
}

/** Remaining collateral needed for the unused base PIN quota; exposure slots are not included. */
export function couponHoldShortfallKrw(input: {
  quantity: number;
  redeemedCount: number;
  held: number;
  settled: number;
  released: number;
  couponType: string;
  discountMode?: string | null;
  freeDistributionMode?: string | null;
}): number {
  const counts = [input.quantity, input.redeemedCount, input.held, input.settled, input.released];
  if (!counts.every(value => Number.isSafeInteger(value) && value >= 0)
    || input.redeemedCount > input.quantity || input.held < input.settled + input.released) {
    throw new RangeError("Invalid coupon wallet lifecycle state.");
  }
  const remainingBaseQuantity = input.quantity - input.redeemedCount;
  const required = couponIssueHoldKrw({
    quantity: remainingBaseQuantity,
    couponType: input.couponType,
    discountMode: input.discountMode,
    freeDistributionMode: input.freeDistributionMode,
  });
  return Math.max(0, required - couponUnredeemedHoldKrw(input.held, input.settled, input.released));
}

/** Store category and the explicit minorRestricted choice are authoritative; client isAdultOnly is intentionally absent. */
export function deriveAdultRestricted(category: unknown, minorRestricted: boolean): boolean {
  return isStoreAdultRestricted(category, minorRestricted);
}

export function adultReviewDeadline(liveAt: Date): Date {
  return new Date(liveAt.getTime() + ADULT_REVIEW_WINDOW_MS);
}

export function isAdultReviewOverdue(dueAt: Date | null | undefined, now = new Date()): boolean {
  return Boolean(dueAt && dueAt.getTime() < now.getTime());
}

export function couponRedemptionCanProceed(input: { redeemedCount: number; quantity: number; status: string; adminPausedAt?: Date | null }): boolean {
  return Number.isSafeInteger(input.redeemedCount) && Number.isSafeInteger(input.quantity)
    && input.quantity > 0 && input.redeemedCount >= 0 && input.redeemedCount < input.quantity
    && input.status === "active" && !input.adminPausedAt;
}
