import { describe, expect, it } from "vitest";
import { businessRouter } from "../routers";
import {
  classifyPortOneStatus,
  getStagingPortOneConfig,
  isStagingPaymentsApiEnabled,
  maskAccountHolderName,
  parseTopupPayMethod,
  paymentsRouter,
} from "./payments";

describe("business.payments staging API contract", () => {
  it("registers all eight Merchant client procedures", () => {
    expect("payments" in businessRouter._def.record).toBe(true);
    expect(Object.keys(paymentsRouter._def.record).sort()).toEqual([
      "cancelTopup",
      "checkoutConfig",
      "confirmTopup",
      "payoutAccount",
      "savePayoutAccount",
      "startTopup",
      "topupHistory",
      "walletSummary",
    ]);
  });

  it("keeps every payment procedure disabled outside the staging runtime", () => {
    expect(isStagingPaymentsApiEnabled({ NODE_ENV: "staging" })).toBe(true);
    expect(isStagingPaymentsApiEnabled({ NODE_ENV: "production" })).toBe(false);
    expect(isStagingPaymentsApiEnabled({ NODE_ENV: "development" })).toBe(false);
  });

  it("fails closed unless an explicitly verified PortOne test channel is configured on staging", () => {
    const base: NodeJS.ProcessEnv = {
      NODE_ENV: "staging",
      PORTONE_MODE: "test",
      PORTONE_STORE_ID: "test-store-id",
      PORTONE_CHANNEL_KEY: "test-channel-key",
      PORTONE_API_SECRET: "test-api-secret",
      PORTONE_SUPPORTED_METHODS: "CARD,TRANSFER",
    };
    expect(getStagingPortOneConfig(base)).toBeNull();
    expect(getStagingPortOneConfig({ ...base, PORTONE_TEST_CHANNEL_VERIFIED: "1" })).toMatchObject({
      storeId: "test-store-id",
      channelKey: "test-channel-key",
      supportedMethods: ["CARD", "TRANSFER"],
    });
    expect(getStagingPortOneConfig({ ...base, NODE_ENV: "production", PORTONE_TEST_CHANNEL_VERIFIED: "1" })).toBeNull();
    expect(getStagingPortOneConfig({ ...base, PORTONE_SUPPORTED_METHODS: "UNKNOWN", PORTONE_TEST_CHANNEL_VERIFIED: "1" })).toBeNull();
  });

  it("derives supported payment method from the opaque order ID without storing an extra DB column", () => {
    expect(parseTopupPayMethod("tkb-topup-CARD-123e4567-e89b-12d3-a456-426614174000")).toBe("CARD");
    expect(parseTopupPayMethod("legacy-payment-id")).toBe("UNKNOWN");
  });

  it("maps provider statuses conservatively and masks account-holder names", () => {
    expect(classifyPortOneStatus("PAID")).toBe("paid");
    expect(classifyPortOneStatus("CANCELLED")).toBe("cancelled");
    expect(classifyPortOneStatus("FAILED")).toBe("failed");
    expect(classifyPortOneStatus("VIRTUAL_ACCOUNT_ISSUED")).toBe("pending");
    expect(maskAccountHolderName("김민수")).toBe("김*수");
    expect(maskAccountHolderName("이름")).toBe("이*");
  });
});
