import { describe, expect, it } from "vitest";
import { decidePhoneIdentityMember, defaultPhoneSignupBusinessAccount } from "./phoneSignupFlow";

describe("automatic phone identity member decision", () => {
  it("routes an unmapped verified identity to new-member setup", () => {
    expect(decidePhoneIdentityMember(null, undefined)).toEqual({ kind: "new" });
  });

  it("routes matching CI and DI to the already-linked account", () => {
    expect(decidePhoneIdentityMember({ userId: 42 }, { userId: 42 })).toEqual({ kind: "existing", userId: 42 });
  });

  it.each([
    ["CI only", { userId: 42 }, null],
    ["DI only", undefined, { userId: 42 }],
    ["different accounts", { userId: 42 }, { userId: 43 }],
  ] as const)("rejects inconsistent ownership (%s)", (_label, ciMatch, diMatch) => {
    expect(decidePhoneIdentityMember(ciMatch, diMatch)).toEqual({ kind: "conflict" });
  });

  it("creates an unverified 사업자 account without store, PIN, or nickname requirements", () => {
    expect(defaultPhoneSignupBusinessAccount("encrypted-phone", "encrypted-name")).toEqual({
      businessName: "사업자",
      representativeNameCiphertext: "encrypted-name",
      businessRegistrationCiphertext: null,
      phoneCiphertext: "encrypted-phone",
      verificationStatus: "unverified",
    });
  });
});
