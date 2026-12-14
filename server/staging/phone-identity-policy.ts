/**
 * Decisions based on the server-owned consumerPhoneIdentities projection used
 * by identity-verification.ts. Only the schema's real `provider` source is
 * eligible; `staging_test` identities never count as provider verification.
 */
export interface ProviderVerifiedPhoneIdentity {
  ageBand?: unknown;
  identitySource?: unknown;
  verifiedAt?: unknown;
  couponMembershipExemptionUntil?: unknown;
}

const ADULT_AGE_BANDS = new Set(["TWENTIES", "THIRTIES", "FORTIES", "FIFTY_PLUS"]);
const MINOR_AGE_BANDS = new Set(["UNDER_14", "TEEN"]);

function isVerifiedProviderRecord(value: unknown): value is ProviderVerifiedPhoneIdentity {
  if (typeof value !== "object" || value === null) return false;
  const record = value as ProviderVerifiedPhoneIdentity;
  if (record.identitySource !== "provider") return false;
  const verifiedAt = record.verifiedAt instanceof Date ? record.verifiedAt.getTime() : NaN;
  return Number.isFinite(verifiedAt) && verifiedAt <= Date.now();
}

function isFutureDate(value: unknown, now = Date.now()): boolean {
  const timestamp = value instanceof Date ? value.getTime() : NaN;
  return Number.isFinite(timestamp) && timestamp > now;
}

/** True only for a completed provider identity with a known adult age band. */
export function isProviderVerifiedAdultPhoneIdentity(value: unknown): boolean {
  if (!isVerifiedProviderRecord(value)) return false;
  return typeof value.ageBand === "string" && ADULT_AGE_BANDS.has(value.ageBand);
}

/** True only for a completed provider-verified minor whose server exemption is active. */
export function isProviderVerifiedCouponMembershipExemptPhoneIdentity(value: unknown): boolean {
  if (!isVerifiedProviderRecord(value)) return false;
  return typeof value.ageBand === "string"
    && MINOR_AGE_BANDS.has(value.ageBand)
    && isFutureDate(value.couponMembershipExemptionUntil);
}
