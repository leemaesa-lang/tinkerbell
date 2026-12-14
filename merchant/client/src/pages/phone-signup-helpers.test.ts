import { describe, expect, it } from "vitest";
import { buildIdentityVerificationRequest, readIdentityVerificationReturn, safeIdentityFailureDetails } from "./phone-signup-helpers";

describe("phone signup browser helpers", () => {
  it("uses a desktop popup and mobile redirect for the server-issued identity attempt", () => {
    const request = buildIdentityVerificationRequest({
      storeId: "store-test",
      channelKey: "channel-test",
      identityVerificationId: "tbm0123456789abcdef0123456789abcdef",
      redirectUrl: "https://preview.example/?appView=1&merchantAuth=1",
    });
    expect(request).toMatchObject({
      storeId: "store-test",
      channelKey: "channel-test",
      identityVerificationId: "tbm0123456789abcdef0123456789abcdef",
      redirectUrl: "https://preview.example/?appView=1&merchantAuth=1",
      forceRedirect: true,
      windowType: { pc: "POPUP", mobile: "REDIRECTION" },
    });
    expect(request).not.toHaveProperty("popup");
  });

  it("keeps only allow-listed error codes and never exposes provider messages", () => {
    const details = safeIdentityFailureDetails({
      __portOneErrorType: "IdentityVerificationError",
      code: "PGProviderError",
      pgCode: "KCP_E01",
      message: "private message 01012345678",
      identityVerificationId: "sensitive-id",
    });
    expect(details).toEqual({
      type: "IdentityVerificationError",
      code: "PGProviderError",
    });
    expect(JSON.stringify(details)).not.toContain("01012345678");
    expect(safeIdentityFailureDetails({ code: "010-1234-5678", pgCode: "KCP_E01" })).toEqual({});
    expect(safeIdentityFailureDetails({ code: "UNRECOGNIZED_UPPERCASE_VALUE" })).toEqual({});
  });

  it("extracts only the attempt ID and removes provider response fields from the URL", () => {
    const result = readIdentityVerificationReturn(
      "https://preview.example/?appView=1&merchantAuth=1&identityVerificationId=tbm0123456789abcdef0123456789abcdef&identityVerificationTxId=tx-id&code=FAIL&message=provider-detail#top",
    );
    expect(result.hasResult).toBe(true);
    expect(result.hasError).toBe(true);
    expect(result.identityVerificationId).toBe("tbm0123456789abcdef0123456789abcdef");
    expect(result.cleanHref).toBe("/?appView=1&merchantAuth=1#top");
  });

  it("does not treat the normal internal app route as an identity callback", () => {
    const result = readIdentityVerificationReturn("https://preview.example/?appView=1&merchantAuth=1");
    expect(result.hasResult).toBe(false);
    expect(result.hasError).toBe(false);
    expect(result.identityVerificationId).toBeNull();
    expect(result.cleanHref).toBe("/?appView=1&merchantAuth=1");
  });
});
