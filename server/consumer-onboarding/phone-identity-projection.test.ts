import { describe, expect, it } from "vitest";
import {
  emptyPhoneIdentitySessionSummary,
  isProviderVerifiedPhoneIdentity,
  projectPhoneIdentitySessionSummary,
  type PhoneIdentitySessionSummary,
} from "./phone-identity-projection";

const consumerSummary: PhoneIdentitySessionSummary = {
  authenticated: true,
  profileComplete: true,
  identity: { gender: "FEMALE", ageBand: "30_39", verifiedAt: new Date("2026-10-01T00:00:00.000Z") },
  profile: { nickname: "소비자별명" },
  referralCode: "TB-REFERRAL",
};

const privateOnlySummary: PhoneIdentitySessionSummary = {
  authenticated: true,
  profileComplete: false,
  identity: null,
  profile: null,
  referralCode: null,
};

describe("verified phone identity evidence", () => {
  it("accepts only a provider identity with a valid verification timestamp", () => {
    expect(isProviderVerifiedPhoneIdentity({ identitySource: "provider", verifiedAt: new Date("2026-10-01T00:00:00.000Z") })).toBe(true);
    expect(isProviderVerifiedPhoneIdentity({ identitySource: "provider", verifiedAt: null })).toBe(false);
    expect(isProviderVerifiedPhoneIdentity({ identitySource: "staging_test", verifiedAt: new Date("2026-10-01T00:00:00.000Z") })).toBe(false);
    expect(isProviderVerifiedPhoneIdentity({ identitySource: "provider", verifiedAt: new Date("invalid") })).toBe(false);
    expect(isProviderVerifiedPhoneIdentity(null)).toBe(false);
  });
});

describe("phone identity session privacy projection", () => {
  it("preserves the full summary for the Consumer app", () => {
    expect(projectPhoneIdentitySessionSummary(consumerSummary, "consumer")).toEqual(consumerSummary);
  });

  it("returns only authentication status to the Merchant app", () => {
    expect(projectPhoneIdentitySessionSummary(consumerSummary, "merchant")).toEqual(privateOnlySummary);
  });

  it("fails closed for unknown app origins", () => {
    expect(projectPhoneIdentitySessionSummary(consumerSummary, "unknown")).toEqual(privateOnlySummary);
    expect(emptyPhoneIdentitySessionSummary(false)).toEqual({
      authenticated: false,
      profileComplete: false,
      identity: null,
      profile: null,
      referralCode: null,
    });
  });
});
