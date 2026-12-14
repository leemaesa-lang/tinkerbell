import { Buffer } from "node:buffer";
import { hkdfSync } from "node:crypto";

export const EXPECTED_PHONE_IDENTITY_DATABASE = "tkb_staging";
export const PORTONE_TEST_STORE_ID = "store-ad8895f3-c96d-4b6b-b969-42ac2165e0e9";
export const PORTONE_TEST_KCP_IDENTITY_CHANNEL_KEY = "channel-key-c50c77bd-c84d-425a-a3f8-9b419b3dfa13";

export type PhoneSignupEnvironment = Record<string, string | undefined>;

export type PhoneSignupChannelType = "TEST" | "LIVE";
export type PhoneSignupServerConfig = {
  storeId: string;
  channelKey: string;
  channelType: PhoneSignupChannelType;
  apiSecret: string;
  hashKey: string;
  encryptionKey: Buffer;
  sessionSecret: string;
  appId: string;
};

type DatabaseTarget = { host: string; port: number; name: string };

function databaseTarget(databaseUrl: string | undefined): DatabaseTarget | null {
  if (!databaseUrl) return null;
  try {
    const parsed = new URL(databaseUrl);
    if (parsed.protocol !== "mysql:" && parsed.protocol !== "mysql2:") return null;
    const name = decodeURIComponent(parsed.pathname.replace(/^\/+/, "")).split("?")[0];
    const port = parsed.port ? Number(parsed.port) : 3306;
    if (!parsed.hostname || !name || !Number.isInteger(port)) return null;
    return { host: parsed.hostname.toLowerCase(), port, name };
  } catch {
    return null;
  }
}

function isLoopback(host: string): boolean {
  return host === "127.0.0.1" || host === "localhost" || host === "::1";
}

export function isExpectedStagingDatabase(
  databaseUrl: string | undefined,
  expectedHost: string | undefined,
): boolean {
  const target = databaseTarget(databaseUrl);
  if (!target || target.name !== EXPECTED_PHONE_IDENTITY_DATABASE) return false;

  const localStagingPorts = new Set([3307, 4306]);
  if (isLoopback(target.host) && localStagingPorts.has(target.port)) return true;

  const expected = expectedHost?.trim().toLowerCase();
  return Boolean(
    expected && target.host === expected &&
    (target.port === 3306 || target.port === 3307 || target.port === 4306),
  );
}

function decodeEncryptionKey(encoded: string | undefined): Buffer | null {
  if (!encoded || !/^[A-Za-z0-9_-]{43}$/.test(encoded)) return null;
  const decoded = Buffer.from(encoded, "base64url");
  return decoded.length === 32 && decoded.toString("base64url") === encoded ? decoded : null;
}

function deriveKey(master: string, purpose: string): Buffer {
  return Buffer.from(hkdfSync(
    "sha256",
    Buffer.from(master, "utf8"),
    Buffer.from("tinkerbell-phone-identity-staging-v1", "utf8"),
    Buffer.from(purpose, "utf8"),
    32,
  ));
}

const PRODUCTION_PHONE_IDENTITY_DATABASE = "tinkerbell_production";
const STAGING_AUTH_FLAGS = [
  "PHONE_AUTH_STAGING_ENABLED",
  "TINKERBELL_STAGING_NO_PHONE_AUTH_ENABLED",
  "TINKERBELL_STAGING_AUTH_ENABLED",
] as const;

function enabledFlag(value: string | undefined): boolean {
  return ["1", "true", "yes", "on"].includes((value ?? "").trim().toLowerCase());
}

export function isPhoneSignupProductionRuntime(env: PhoneSignupEnvironment = process.env): boolean {
  const nodeEnv = env.NODE_ENV?.trim().toLowerCase();
  const appEnv = env.APP_ENV?.trim().toLowerCase();
  const deploymentEnv = env.DEPLOYMENT_ENV?.trim().toLowerCase();
  const environmentMarkersAgree = (!appEnv || appEnv === "production") &&
    (!deploymentEnv || deploymentEnv === "production");
  const stagingAuthEnabled = STAGING_AUTH_FLAGS.some(name => enabledFlag(env[name]));
  return nodeEnv === "production" && environmentMarkersAgree && !stagingAuthEnabled;
}

function normalizedHost(hostHeader: string | undefined): string {
  if (!hostHeader) return "";
  try {
    return new URL(`http://${hostHeader}`).hostname.toLowerCase().replace(/\.$/, "");
  } catch {
    return "";
  }
}

function normalizedOrigin(originHeader: string | undefined): string | null {
  if (!originHeader) return null;
  try {
    const parsed = new URL(originHeader);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
    return parsed.origin.toLowerCase();
  } catch {
    return "";
  }
}

export function isPhoneSignupBizRequest(
  hostHeader: string | undefined,
  originHeader: string | undefined,
  env: PhoneSignupEnvironment = process.env,
): boolean {
  const host = normalizedHost(hostHeader);
  const origin = normalizedOrigin(originHeader);
  if (isPhoneSignupProductionRuntime(env)) {
    return host === "biz.tkb.ai.kr" && (origin === null || origin === "https://biz.tkb.ai.kr");
  }
  if (env.NODE_ENV?.trim().toLowerCase() === "staging" && env.PHONE_AUTH_STAGING_ENABLED === "true") {
    return host === "stage-biz.tkb.ai.kr" && (origin === null || origin === "https://stage-biz.tkb.ai.kr");
  }
  const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
  if (env.NODE_ENV?.trim().toLowerCase() !== "development" || !localHosts.has(host)) return false;
  if (origin === null) return true;
  try {
    return localHosts.has(new URL(origin).hostname.toLowerCase());
  } catch {
    return false;
  }
}

function getProductionPhoneSignupServerConfig(
  env: PhoneSignupEnvironment,
): PhoneSignupServerConfig | null {
  const target = databaseTarget(env.DATABASE_URL);
  if (!target || target.name !== PRODUCTION_PHONE_IDENTITY_DATABASE || target.port !== 3306) return null;

  const storeId = env.PORTONE_STORE_ID?.trim();
  const apiSecret = env.PORTONE_API_SECRET?.trim();
  const channelKey = env.PORTONE_IDENTITY_CHANNEL_KEY?.trim();
  const sessionSecret = env.MANUS_JWT_SECRET;
  const appId = env.MANUS_PROJECT_ID?.trim();
  const masterKey = env.PHONE_IDENTITY_MASTER_KEY ?? env.TINKERBELL_DATA_ENCRYPTION_KEY ?? sessionSecret;
  if (
    !storeId ||
    !channelKey || channelKey === PORTONE_TEST_KCP_IDENTITY_CHANNEL_KEY ||
    !apiSecret || Buffer.byteLength(apiSecret, "utf8") < 24 ||
    !masterKey || Buffer.byteLength(masterKey, "utf8") < 32 ||
    !sessionSecret || Buffer.byteLength(sessionSecret, "utf8") < 32 || !appId
  ) return null;

  const hashKey = env.PHONE_IDENTITY_HASH_KEY?.trim() || deriveKey(masterKey, "hmac").toString("base64url");
  if (Buffer.byteLength(hashKey, "utf8") < 32) return null;
  const encryptionKey = decodeEncryptionKey(env.PHONE_IDENTITY_ENCRYPTION_KEY) ?? deriveKey(masterKey, "aes-256-gcm");
  return { storeId, channelKey, channelType: "LIVE", apiSecret, hashKey, encryptionKey, sessionSecret, appId };
}

export function getPhoneSignupServerConfig(
  env: PhoneSignupEnvironment = process.env,
): PhoneSignupServerConfig | null {
  if (isPhoneSignupProductionRuntime(env)) return getProductionPhoneSignupServerConfig(env);
  if (
    env.NODE_ENV?.trim().toLowerCase() === "production" ||
    env.APP_ENV?.trim().toLowerCase() === "production" ||
    env.DEPLOYMENT_ENV?.trim().toLowerCase() === "production"
  ) return null;
  if (env.NODE_ENV?.trim().toLowerCase() !== "staging" || env.PHONE_AUTH_STAGING_ENABLED !== "true") return null;
  if (!isExpectedStagingDatabase(env.DATABASE_URL, env.PHONE_IDENTITY_EXPECTED_DB_HOST)) return null;

  const storeId = (env.PORTONE_TEST_STORE_ID ?? env.MERCHANT_PORTONE_TEST_STORE_ID)?.trim();
  const apiSecret = (env.PORTONE_TEST_API_SECRET ?? env.MERCHANT_PORTONE_TEST_API_SECRET)?.trim();
  const sessionSecret = env.MANUS_JWT_SECRET;
  const appId = env.MANUS_PROJECT_ID?.trim();
  const masterKey = env.PHONE_IDENTITY_MASTER_KEY ?? env.TINKERBELL_DATA_ENCRYPTION_KEY ?? sessionSecret;
  if (
    storeId !== PORTONE_TEST_STORE_ID || !apiSecret || Buffer.byteLength(apiSecret, "utf8") < 24 ||
    !masterKey || Buffer.byteLength(masterKey, "utf8") < 32 ||
    !sessionSecret || Buffer.byteLength(sessionSecret, "utf8") < 32 || !appId
  ) return null;

  const hashKey = env.PHONE_IDENTITY_HASH_KEY?.trim() || deriveKey(masterKey, "hmac").toString("base64url");
  if (Buffer.byteLength(hashKey, "utf8") < 32) return null;
  const encryptionKey = decodeEncryptionKey(env.PHONE_IDENTITY_ENCRYPTION_KEY) ?? deriveKey(masterKey, "aes-256-gcm");
  const configuredKcpKey = env.PORTONE_TEST_KCP_IDENTITY_CHANNEL_KEY?.trim();
  const channelKey = configuredKcpKey || PORTONE_TEST_KCP_IDENTITY_CHANNEL_KEY;
  if (channelKey !== PORTONE_TEST_KCP_IDENTITY_CHANNEL_KEY) return null;

  return { storeId, channelKey, channelType: "TEST", apiSecret, hashKey, encryptionKey, sessionSecret, appId };
}
export function getPhoneSignupPublicConfig(
  env: PhoneSignupEnvironment = process.env,
): { enabled: true; storeId: string; channelKey: string } | { enabled: false } {
  const config = getPhoneSignupServerConfig(env);
  return config
    ? { enabled: true, storeId: config.storeId, channelKey: config.channelKey }
    : { enabled: false };
}
