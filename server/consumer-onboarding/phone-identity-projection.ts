import type { PhoneIdentityAudience } from "../membership/security";

export type PhoneIdentitySessionSummary = {
  authenticated: boolean;
  profileComplete: boolean;
  identity: { gender: string; ageBand: string; verifiedAt: Date } | null;
  profile: { nickname: string } | null;
  referralCode: string | null;
};

export type PhoneIdentityEvidence = {
  identitySource: string;
  verifiedAt: Date | null;
};

export function isProviderVerifiedPhoneIdentity(identity: PhoneIdentityEvidence | null | undefined): boolean {
  return identity?.identitySource === "provider"
    && identity.verifiedAt instanceof Date
    && Number.isFinite(identity.verifiedAt.getTime());
}

export function emptyPhoneIdentitySessionSummary(authenticated = false): PhoneIdentitySessionSummary {
  return {
    authenticated,
    profileComplete: false,
    identity: null,
    profile: null,
    referralCode: null,
  };
}

export function projectPhoneIdentitySessionSummary(
  summary: PhoneIdentitySessionSummary,
  audience: PhoneIdentityAudience,
): PhoneIdentitySessionSummary {
  if (audience === "consumer") return summary;
  return emptyPhoneIdentitySessionSummary(summary.authenticated);
}
