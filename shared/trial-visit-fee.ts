export const TRIAL_VISIT_FEE_KRW = 1_000;

export function trialVisitFeeForTransition(fromStatus: string, toStatus: string): number {
  return fromStatus === "selected" && toStatus === "visited" ? TRIAL_VISIT_FEE_KRW : 0;
}
