import { Buffer } from "node:buffer";
import { derivePhoneIdentityKey } from "./phoneSignupSecurity";

export const EXPECTED_PHONE_IDENTITY_DATABASE = "tkb_staging";
export const EXPECTED_PHONE_IDENTITY_STAGING_PORT = "4306";
export const EXPECTED_PRODUCTION_PHONE_IDENTITY_DATABASE = "tinkerbell_production";
export const STAGING_BUSINESS_IDENTITY_COOKIE = "biz_phone_identity_challenge";
export const PRODUCTION_BUSINESS_IDENTITY_COOKIE = "tinkops_business_identity_challenge";

export type PhoneSignupEnvironment = Record<string, string | undefined>;

export type PhoneSignupServerConfig = {
  storeId: string;
  channelKey: string;
  channelType: "TEST" | "LIVE";
  apiSecret: string;
  encryptionKey: Buffer;
  sessionSecret: string;
  appId: string;
};

type DatabaseTarget = { host: string; port: string; name: string };

function databaseTarget(databaseUrl: string | undefined): DatabaseTarget | null {
  if (!databaseUrl) return null;
  try {
    const parsed = new URL(databaseUrl);
    if (parsed.protocol !== "mysql:" && parsed.protocol !== "mysql2:") return null;
    const name = decodeURIComponent(parsed.pathname.replace(/^\/+/, "")).split("?")[0];
    if (!parsed.hostname || !name) return null;
    return { host: parsed.hostname.toLowerCase(), port: parsed.port || "3306", name };
  } catch {
    return null;
  }
}

function matchesDatabase(
  databaseUrl: string | undefined,
  expectedHost: string | undefined,
  expectedName: string,
  expectedPort?: string,
): boolean {
  const target = databaseTarget(databaseUrl);
  return Boolean(
    target && expectedHost &&
    target.host === expectedHost.trim().toLowerCase() &&
    (expectedPort === undefined || target.port === expectedPort) &&
    target.name === expectedName,
  );
}

export function isExpectedStagingDatabase(
  databaseUrl: string | undefined,
  expectedHost: string | undefined,
): boolean {
  return matchesDatabase(databaseUrl, expectedHost, EXPECTED_PHONE_IDENTITY_DATABASE, EXPECTED_PHONE_IDENTITY_STAGING_PORT);
}

export function isExpectedProductionDatabase(
  databaseUrl: string | undefined,
  expectedHost: string | undefined,
): boolean {
  return matchesDatabase(databaseUrl, expectedHost, EXPECTED_PRODUCTION_PHONE_IDENTITY_DATABASE);
}

export function getBusinessIdentityChallengeCookieName(
  env: PhoneSignupEnvironment = process.env,
): string {
  return env.APP_ENV === "production"
    ? PRODUCTION_BUSINESS_IDENTITY_COOKIE
    : STAGING_BUSINESS_IDENTITY_COOKIE;
}

export function getPhoneIdentityEncryptionKey(
  env: PhoneSignupEnvironment = process.env,
): Buffer | null {
  const sessionSecret = env.MANUS_JWT_SECRET;
  const appId = env.MANUS_PROJECT_ID;
  if (!sessionSecret || !appId?.trim()) return null;
  try {
    return derivePhoneIdentityKey("phone-encryption", sessionSecret, appId);
  } catch {
    return null;
  }
}

function getSharedIdentityConfig(
  env: PhoneSignupEnvironment,
  storeIdValue: string | undefined,
  channelKeyValue: string | undefined,
  apiSecretValue: string | undefined,
  channelType: PhoneSignupServerConfig["channelType"],
): PhoneSignupServerConfig | null {
  const storeId = storeIdValue?.trim();
  const channelKey = channelKeyValue?.trim();
  const apiSecret = apiSecretValue?.trim();
  const encryptionKey = getPhoneIdentityEncryptionKey(env);
  const sessionSecret = env.MANUS_JWT_SECRET;
  const appId = env.MANUS_PROJECT_ID;
  if (
    !storeId || !channelKey || !apiSecret ||
    !encryptionKey ||
    !sessionSecret || Buffer.byteLength(sessionSecret, "utf8") < 32 ||
    !appId?.trim()
  ) return null;
  return { storeId, channelKey, channelType, apiSecret, encryptionKey, sessionSecret, appId };
}

/** Existing isolated staging branch. Do not broaden its environment or DB checks. */
export function getPhoneSignupStagingConfig(
  env: PhoneSignupEnvironment = process.env,
): PhoneSignupServerConfig | null {
  const enabled =
    env.APP_ENV === "staging" &&
    env.NODE_ENV === "staging" &&
    env.PORTONE_IDENTITY_MODE === "test" &&
    isExpectedStagingDatabase(env.DATABASE_URL, env.PHONE_IDENTITY_EXPECTED_DB_HOST);
  if (!enabled) return null;
  return getSharedIdentityConfig(
    env,
    env.PORTONE_IDENTITY_STORE_ID,
    env.PORTONE_IDENTITY_CHANNEL_KEY,
    env.PORTONE_IDENTITY_API_SECRET,
    "TEST",
  );
}

/**
 * Production is deliberately disabled until an operator has matched the active
 * API contract, cookie name, and encryption/HMAC formats. The explicit gate is
 * not a secret and must only be set after that review is recorded.
 */
export function getPhoneSignupProductionConfig(
  env: PhoneSignupEnvironment = process.env,
): PhoneSignupServerConfig | null {
  if (
    env.APP_ENV !== "production" ||
    env.PORTONE_IDENTITY_MODE !== "live" ||
    env.PHONE_IDENTITY_PRODUCTION_CONTRACT_VERIFIED !== "true" ||
    !isExpectedProductionDatabase(env.DATABASE_URL, env.PHONE_IDENTITY_EXPECTED_PRODUCTION_DB_HOST)
  ) return null;

  const identityChannel = env.PORTONE_IDENTITY_CHANNEL_KEY?.trim();
  const kcpChannel = env.PORTONE_KCP_IDENTITY_CHANNEL_KEY?.trim();
  if (identityChannel && kcpChannel && identityChannel !== kcpChannel) return null;
  const channelKey = identityChannel || kcpChannel;
  return getSharedIdentityConfig(
    env,
    env.PORTONE_STORE_ID,
    channelKey,
    env.PORTONE_API_SECRET,
    "LIVE",
  );
}

export function getPhoneSignupServerConfig(
  env: PhoneSignupEnvironment = process.env,
): PhoneSignupServerConfig | null {
  if (env.APP_ENV === "staging") return getPhoneSignupStagingConfig(env);
  if (env.APP_ENV === "production") return getPhoneSignupProductionConfig(env);
  return null;
}

export function getPhoneSignupPublicConfig(
  env: PhoneSignupEnvironment = process.env,
): { enabled: true; storeId: string; channelKey: string } | { enabled: false } {
  const config = getPhoneSignupServerConfig(env);
  return config
    ? { enabled: true, storeId: config.storeId, channelKey: config.channelKey }
    : { enabled: false };
}
