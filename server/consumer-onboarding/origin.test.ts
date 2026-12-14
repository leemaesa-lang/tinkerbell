import { afterEach, describe, expect, it, vi } from "vitest";
import { assertConsumerOrigin, assertPhoneIdentityOrigin } from "./router";
import { getPhoneIdentityAudience, isAllowedConsumerOrigin, isAllowedPublicApiOrigin } from "../membership/security";

afterEach(() => vi.unstubAllEnvs());

const requestFrom = (origin: string, host?: string) => ({ headers: { origin, ...(host ? { host } : {}) } });

describe("Consumer request origin validation", () => {
  it("accepts the Consumer Preview paired with its trusted central Preview but rejects the Admin Preview", () => {
    vi.stubEnv("DANAL_CALLBACK_BASE_URL", "https://3000-workspace.sg2.manus.computer");
    vi.stubEnv("CONSUMER_APP_ORIGINS", "");

    expect(assertConsumerOrigin(requestFrom("https://3001-workspace.sg2.manus.computer")))
      .toBe("https://3001-workspace.sg2.manus.computer");
    expect(() => assertConsumerOrigin(requestFrom("https://8328-workspace.sg2.manus.computer"))).toThrow();
  });

  it("rejects a different workspace even when it uses a Manus Preview hostname", () => {
    vi.stubEnv("DANAL_CALLBACK_BASE_URL", "https://3000-trusted.sg2.manus.computer");
    vi.stubEnv("CONSUMER_APP_ORIGINS", "");

    expect(() => assertConsumerOrigin(requestFrom("https://3001-untrusted.sg2.manus.computer")))
      .toThrow();
  });

  it("does not derive a trusted callback host from the incoming Origin", () => {
    vi.stubEnv("DANAL_CALLBACK_BASE_URL", "");
    vi.stubEnv("CONSUMER_APP_ORIGINS", "");

    expect(() => assertConsumerOrigin(requestFrom("https://3001-attacker.sg2.manus.computer")))
      .toThrow();
  });

  it("accepts only a Consumer origin explicitly present in the production allowlist", () => {
    vi.stubEnv("DANAL_CALLBACK_BASE_URL", "");
    vi.stubEnv("CONSUMER_APP_ORIGINS", "https://consumer.example.com");

    expect(assertConsumerOrigin(requestFrom("https://consumer.example.com")))
      .toBe("https://consumer.example.com");
    expect(() => assertConsumerOrigin(requestFrom("https://other.example.com"))).toThrow();
  });
});

describe("phone identity session response audience", () => {
  it("recognizes exact configured app origins and fails closed for an untrusted Origin", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DANAL_CALLBACK_BASE_URL", "");
    vi.stubEnv("CONSUMER_APP_ORIGINS", "https://consumer.example.com");
    vi.stubEnv("MERCHANT_APP_ORIGINS", "https://merchant.example.com");

    expect(getPhoneIdentityAudience("https://consumer.example.com", "api.example.com")).toBe("consumer");
    expect(getPhoneIdentityAudience(undefined, "merchant.example.com")).toBe("merchant");
    expect(getPhoneIdentityAudience("https://attacker.example.com", "consumer.example.com")).toBe("unknown");
  });

  it("recognizes only the same-workspace Consumer and Merchant Preview ports, not Admin Preview 8328", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DANAL_CALLBACK_BASE_URL", "https://3000-workspace.sg2.manus.computer");
    vi.stubEnv("CONSUMER_APP_ORIGINS", "");
    vi.stubEnv("MERCHANT_APP_ORIGINS", "");

    expect(getPhoneIdentityAudience(undefined, "3001-workspace.sg2.manus.computer")).toBe("consumer");
    expect(getPhoneIdentityAudience(undefined, "3002-workspace.sg2.manus.computer")).toBe("merchant");
    expect(getPhoneIdentityAudience(undefined, "3000-workspace.sg2.manus.computer")).toBe("unknown");
    expect(getPhoneIdentityAudience("https://8328-workspace.sg2.manus.computer", "127.0.0.1:3000")).toBe("unknown");
    expect(isAllowedConsumerOrigin("https://3001-workspace.sg2.manus.computer", "https://3000-workspace.sg2.manus.computer")).toBe(true);
    expect(isAllowedConsumerOrigin("https://8328-workspace.sg2.manus.computer", "https://3000-workspace.sg2.manus.computer")).toBe(false);
    expect(isAllowedPublicApiOrigin("https://3002-workspace.sg2.manus.computer")).toBe(true);
    expect(isAllowedPublicApiOrigin("https://3002-other.sg2.manus.computer")).toBe(false);
    expect(isAllowedPublicApiOrigin("https://8328-workspace.sg2.manus.computer")).toBe(false);
  });

  it("uses the root Preview gateway 8328 only to anchor same-workspace Consumer/Merchant Previews", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DANAL_CALLBACK_BASE_URL", "https://8328-workspace.sg2.manus.computer");
    vi.stubEnv("CONSUMER_APP_ORIGINS", "");
    vi.stubEnv("MERCHANT_APP_ORIGINS", "");

    expect(getPhoneIdentityAudience("https://3001-workspace.sg2.manus.computer")).toBe("consumer");
    expect(getPhoneIdentityAudience("https://3002-workspace.sg2.manus.computer", "127.0.0.1:3000")).toBe("merchant");
    expect(getPhoneIdentityAudience("https://8328-workspace.sg2.manus.computer")).toBe("unknown");
    expect(isAllowedConsumerOrigin("https://3001-workspace.sg2.manus.computer", "https://8328-workspace.sg2.manus.computer")).toBe(true);
    expect(isAllowedConsumerOrigin("https://8328-workspace.sg2.manus.computer", "https://8328-workspace.sg2.manus.computer")).toBe(false);
    expect(isAllowedPublicApiOrigin("https://8328-workspace.sg2.manus.computer")).toBe(false);
    expect(assertConsumerOrigin(requestFrom("https://3001-workspace.sg2.manus.computer"))).toBe("https://3001-workspace.sg2.manus.computer");
    expect(assertPhoneIdentityOrigin(requestFrom("https://3002-workspace.sg2.manus.computer", "127.0.0.1:3000")))
      .toBe("https://3002-workspace.sg2.manus.computer");

    vi.stubEnv("NODE_ENV", "production");
    expect(getPhoneIdentityAudience("https://3001-workspace.sg2.manus.computer")).toBe("unknown");
    expect(getPhoneIdentityAudience("https://3002-workspace.sg2.manus.computer")).toBe("unknown");
    expect(isAllowedConsumerOrigin("https://3001-workspace.sg2.manus.computer", "https://8328-workspace.sg2.manus.computer")).toBe(false);
  });

  it("recognizes a same-workspace Consumer Preview in test mode", () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("DANAL_CALLBACK_BASE_URL", "https://3000-workspace.sg2.manus.computer");
    vi.stubEnv("CONSUMER_APP_ORIGINS", "");
    vi.stubEnv("MERCHANT_APP_ORIGINS", "");

    expect(getPhoneIdentityAudience("https://3001-workspace.sg2.manus.computer")).toBe("consumer");
  });
});

describe("shared phone identity origin validation for Merchant", () => {
  it("accepts only an exact Merchant production origin from its allowlist", () => {
    vi.stubEnv("DANAL_CALLBACK_BASE_URL", "");
    vi.stubEnv("CONSUMER_APP_ORIGINS", "");
    vi.stubEnv("MERCHANT_APP_ORIGINS", "https://merchant.example.com");
    vi.stubEnv("NODE_ENV", "production");

    expect(assertPhoneIdentityOrigin(requestFrom("https://merchant.example.com")))
      .toBe("https://merchant.example.com");
    expect(() => assertPhoneIdentityOrigin(requestFrom("https://other.example.com"))).toThrow();
    expect(() => assertPhoneIdentityOrigin(requestFrom("http://merchant.example.com"))).toThrow();
  });

  it("accepts same-workspace Consumer and Merchant Previews through the local API proxy but rejects Admin/different workspaces", () => {
    vi.stubEnv("DANAL_CALLBACK_BASE_URL", "https://3000-workspace.sg2.manus.computer");
    vi.stubEnv("CONSUMER_APP_ORIGINS", "");
    vi.stubEnv("MERCHANT_APP_ORIGINS", "");
    vi.stubEnv("NODE_ENV", "development");

    const origin = "https://3002-workspace.sg2.manus.computer";
    const proxiedApiHost = "127.0.0.1:3000";
    expect(assertPhoneIdentityOrigin(requestFrom(origin, proxiedApiHost))).toBe(origin);
    expect(() => assertPhoneIdentityOrigin(requestFrom("https://3002-other.sg2.manus.computer", proxiedApiHost))).toThrow();
    expect(assertPhoneIdentityOrigin(requestFrom("https://3001-workspace.sg2.manus.computer", proxiedApiHost)))
      .toBe("https://3001-workspace.sg2.manus.computer");
    expect(() => assertPhoneIdentityOrigin(requestFrom("https://8328-workspace.sg2.manus.computer", proxiedApiHost))).toThrow();
  });
});
