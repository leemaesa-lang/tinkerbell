import { describe, expect, it } from "vitest";
import { resolveVerifiedPhoneIdentityUserOpenId } from "./identity-link-policy";

describe("verified phone identity account linking", () => {
  it("keeps the existing Consumer DI-based mapping unchanged", () => {
    expect(resolveVerifiedPhoneIdentityUserOpenId({
      isMerchantOrigin: false,
      diHash: "new-di-hash",
      currentUserOpenId: "consumer-oauth-user",
    })).toBe("new-di-hash");
    expect(resolveVerifiedPhoneIdentityUserOpenId({
      isMerchantOrigin: false,
      diHash: "same-di-hash",
      currentUserOpenId: "consumer-oauth-user",
      existingIdentityOpenId: "existing-consumer-user",
    })).toBe("existing-consumer-user");
  });

  it("links a newly verified Merchant phone to the already authenticated business account", () => {
    expect(resolveVerifiedPhoneIdentityUserOpenId({
      isMerchantOrigin: true,
      diHash: "new-di-hash",
      currentUserOpenId: "existing-merchant-user",
    })).toBe("existing-merchant-user");
  });

  it("uses an existing verified identity when it already belongs to the current Merchant account", () => {
    expect(resolveVerifiedPhoneIdentityUserOpenId({
      isMerchantOrigin: true,
      diHash: "same-di-hash",
      currentUserOpenId: "existing-merchant-user",
      currentUserDiHash: "same-di-hash",
      existingIdentityOpenId: "existing-merchant-user",
    })).toBe("existing-merchant-user");
  });

  it("does not silently move an identity from a different account", () => {
    expect(() => resolveVerifiedPhoneIdentityUserOpenId({
      isMerchantOrigin: true,
      diHash: "same-di-hash",
      currentUserOpenId: "another-merchant-user",
      existingIdentityOpenId: "identity-owner-user",
    })).toThrow("이 휴대폰 본인확인 정보는 다른 계정에 연결되어 있습니다");
  });

  it("does not let a signed-in Merchant replace its already linked phone", () => {
    expect(() => resolveVerifiedPhoneIdentityUserOpenId({
      isMerchantOrigin: true,
      diHash: "new-di-hash",
      currentUserOpenId: "existing-merchant-user",
      currentUserDiHash: "old-di-hash",
    })).toThrow("현재 로그인된 계정은 다른 휴대폰 본인확인 정보와 연결되어 있습니다");
  });
});
