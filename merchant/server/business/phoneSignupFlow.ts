export type PhoneIdentityMatch = { userId: number } | null | undefined;

export type PhoneIdentityMemberDecision =
  | { kind: "new" }
  | { kind: "existing"; userId: number }
  | { kind: "conflict" };

export function decidePhoneIdentityMember(
  ciMatch: PhoneIdentityMatch,
  diMatch: PhoneIdentityMatch,
): PhoneIdentityMemberDecision {
  if (!ciMatch && !diMatch) return { kind: "new" };
  if (ciMatch && diMatch && ciMatch.userId === diMatch.userId) {
    return { kind: "existing", userId: ciMatch.userId };
  }
  return { kind: "conflict" };
}

export function defaultPhoneSignupBusinessAccount(phoneCiphertext: string, legalNameCiphertext: string) {
  return {
    businessName: "사업자",
    representativeNameCiphertext: legalNameCiphertext,
    businessRegistrationCiphertext: null,
    phoneCiphertext,
    verificationStatus: "unverified" as const,
  };
}
