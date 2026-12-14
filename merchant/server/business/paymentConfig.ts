import { PaymentClient } from "@portone/server-sdk";

export const PORTONE_PIN_USAGE_AMOUNT = 1_000;
export const PORTONE_TEST_STORE_ID = "store-ad8895f3-c96d-4b6b-b969-42ac2165e0e9";
export const PORTONE_TEST_KPN_PAYMENT_CHANNEL_KEY = "channel-key-618c420d-cf69-4f75-838e-034fe0fb543c";

export type PortOnePublicConfig = {
  mode: "test";
  configured: boolean;
  storeId: string | null;
  channelKey: string | null;
  supportedMethods: readonly ["CARD", "EASY_PAY", "MOBILE", "TRANSFER"];
};

export type PortOnePaymentEnvironment = Record<string, string | undefined>;

function readEnv(name: string, env: PortOnePaymentEnvironment): string {
  return env[name]?.trim() ?? "";
}

export function getPortOneServerConfig(env: PortOnePaymentEnvironment = process.env) {
  return {
    mode: "test" as const,
    storeId: readEnv("PORTONE_TEST_STORE_ID", env) || readEnv("MERCHANT_PORTONE_TEST_STORE_ID", env),
    channelKey: readEnv("PORTONE_TEST_KPN_PAYMENT_CHANNEL_KEY", env) || PORTONE_TEST_KPN_PAYMENT_CHANNEL_KEY,
    apiSecret: readEnv("PORTONE_TEST_API_SECRET", env) || readEnv("MERCHANT_PORTONE_TEST_API_SECRET", env),
    webhookSecret: readEnv("PORTONE_TEST_WEBHOOK_SECRET", env) || readEnv("MERCHANT_PORTONE_TEST_WEBHOOK_SECRET", env),
  };
}

export function isPortOneSandboxConfigured(env: PortOnePaymentEnvironment = process.env): boolean {
  const config = getPortOneServerConfig(env);
  return config.mode === "test" && config.storeId === PORTONE_TEST_STORE_ID &&
    config.channelKey === PORTONE_TEST_KPN_PAYMENT_CHANNEL_KEY && config.apiSecret.length >= 24;
}

export function getPortOnePublicConfig(env: PortOnePaymentEnvironment = process.env): PortOnePublicConfig {
  const config = getPortOneServerConfig(env);
  const configured = isPortOneSandboxConfigured(env);
  return {
    mode: "test",
    configured,
    storeId: configured ? config.storeId : null,
    channelKey: configured ? config.channelKey : null,
    supportedMethods: ["CARD", "EASY_PAY", "MOBILE", "TRANSFER"],
  };
}

export function createPortOnePaymentClient(env: PortOnePaymentEnvironment = process.env) {
  const config = getPortOneServerConfig(env);
  if (!isPortOneSandboxConfigured(env) || !config.apiSecret) {
    throw new Error("PortOne test payment server credentials are not configured");
  }
  return PaymentClient({ secret: config.apiSecret });
}
