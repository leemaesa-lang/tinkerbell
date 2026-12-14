import { describe, expect, it } from "vitest";
import { parseVerifiedPhoneIdentity } from "../merchant/server/business/phoneSignupProvider";

const identityId = `tbm${"a".repeat(32)}`;
const channelKey = "channel-key-fixture";
function payload(channelType: "TEST" | "LIVE") {
  return {
    id: identityId,
    status: "VERIFIED",
    channel: { type: channelType, key: channelKey },
    verifiedCustomer: {
      ci: "CI-FIXTURE",
      di: "DI-FIXTURE",
      name: "Test User",
      phoneNumber: "01012345678",
    },
  };
}

describe("PortOne phone identity channel mode", () => {
  it("accepts a LIVE result when the production channel is LIVE", () => {
    expect(parseVerifiedPhoneIdentity(payload("LIVE"), identityId, channelKey, "LIVE")).not.toBeNull();
  });

  it("rejects a TEST result when the production channel is LIVE", () => {
    expect(parseVerifiedPhoneIdentity(payload("TEST"), identityId, channelKey, "LIVE")).toBeNull();
  });

  it("preserves staging TEST behavior by default", () => {
    expect(parseVerifiedPhoneIdentity(payload("TEST"), identityId, channelKey)).not.toBeNull();
  });
});
