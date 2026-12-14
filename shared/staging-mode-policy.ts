/**
 * Staging test modes are intentionally locked until an isolated staging runtime
 * and its test identity policy are provisioned. Production coupon rules do not
 * depend on these test-only modes.
 */
export const STAGING_TEST_MODES = ["disabled"] as const;
export type StagingTestMode = typeof STAGING_TEST_MODES[number];
export type StagingAudience = "consumer" | "business";

/** No staging mode is currently authorized for either audience. */
export function stagingModeMatchesAudience(_mode: string, _audience: StagingAudience): boolean {
  return false;
}

/** No staging login method is synthesized while test identities are disabled. */
export function stagingLoginMethod(_mode: string): never {
  throw new Error("Staging login methods are disabled.");
}

/** No age band is invented while staging test identities are disabled. */
export function stagingModeAgeBand(_mode: string): never {
  throw new Error("Staging test age bands are disabled.");
}

/**
 * Preserve normal production coupon behavior. In staging, adult-restricted
 * coupons remain denied until a real, audience-bound adult test mode exists.
 */
export function isAdultCouponAllowedByStagingMode(_mode: unknown, adultRestricted: boolean): boolean {
  if (!adultRestricted) return true;
  return process.env.NODE_ENV !== "staging";
}
