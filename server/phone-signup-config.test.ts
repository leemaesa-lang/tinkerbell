import { describe, expect, it } from "vitest";
import {
  getPhoneSignupPublicConfig,
  getPhoneSignupServerConfig,
  isPhoneSignupBizRequest,
  isPhoneSignupProductionRuntime,
  PORTONE_TEST_KCP_IDENTITY_CHANNEL_KEY,
  PORTONE_TEST_STORE_ID,
  type PhoneSignupEnvironment,
} from "../merchant/server/business/phoneSignupConfig";

function liveEnv(overrides: PhoneSignupEnvironment = {}): PhoneSignupEnvironment {
  return {
    NODE_ENV: "production",
    APP_ENV: "production",
    DATABASE_URL: "mysql://fixture:fixture@db.example:3306/tinkerbell_production",
    PORTONE_STORE_ID: "store-live-fixture",
    PORTONE_API_SECRET: "p".repeat(32),
    PORTONE_IDENTITY_CHANNEL_KEY: "channel-key-live-fixture",
    TINKERBELL_DATA_ENCRYPTION_KEY: "m".repeat(32),
    MANUS_JWT_SECRET: "s".repeat(32),
    MANUS_PROJECT_ID: "fixture-project",
    ...overrides,
  };
}

function stagingEnv(overrides: PhoneSignupEnvironment = {}): PhoneSignupEnvironment {
  return {
    NODE_ENV: "staging",
    PHONE_AUTH_STAGING_ENABLED: "true",
    DATABASE_URL: "mysql://fixture:fixture@127.0.0.1:4306/tkb_staging",
    PORTONE_TEST_STORE_ID,
    PORTONE_TEST_API_SECRET: "p".repeat(32),
    PORTONE_TEST_KCP_IDENTITY_CHANNEL_KEY,
    TINKERBELL_DATA_ENCRYPTION_KEY: "m".repeat(32),
    MANUS_JWT_SECRET: "s".repeat(32),
    MANUS_PROJECT_ID: "fixture-project",
    ...overrides,
  };
}

describe("Biz phone signup production configuration", () => {
  it("enables LIVE only with explicit production markers, production DB, and live credentials", () => {
    const env = liveEnv();
    expect(isPhoneSignupProductionRuntime(env)).toBe(true);
    expect(getPhoneSignupServerConfig(env)?.channelType).toBe("LIVE");
    expect(getPhoneSignupPublicConfig(env).enabled).toBe(true);
  });

  it("allows production when optional app/deployment markers are absent", () => {
    const env = liveEnv({ APP_ENV: undefined, DEPLOYMENT_ENV: undefined });
    expect(isPhoneSignupProductionRuntime(env)).toBe(true);
    expect(getPhoneSignupServerConfig(env)?.channelType).toBe("LIVE");
  });

  it("rejects staging/test flags and conflicting deployment markers in production", () => {
    expect(isPhoneSignupProductionRuntime(liveEnv({ PHONE_AUTH_STAGING_ENABLED: "true" }))).toBe(false);
    expect(getPhoneSignupServerConfig(liveEnv({ TINKERBELL_STAGING_NO_PHONE_AUTH_ENABLED: "1" }))).toBeNull();
    expect(getPhoneSignupServerConfig(liveEnv({ DEPLOYMENT_ENV: "staging" }))).toBeNull();
  });

  it("rejects the staging database, test channel key, and incomplete production config", () => {
    expect(getPhoneSignupServerConfig(liveEnv({ DATABASE_URL: "mysql://fixture:fixture@db.example:3306/tkb_staging" }))).toBeNull();
    expect(getPhoneSignupServerConfig(liveEnv({ PORTONE_STORE_ID: "" }))).toBeNull();
    const collidingLiveStoreIdEnv = liveEnv({ PORTONE_STORE_ID: PORTONE_TEST_STORE_ID });
    expect(getPhoneSignupServerConfig(collidingLiveStoreIdEnv)?.channelType).toBe("LIVE");
    expect(getPhoneSignupPublicConfig(collidingLiveStoreIdEnv).enabled).toBe(true);
    expect(getPhoneSignupServerConfig(liveEnv({ PORTONE_IDENTITY_CHANNEL_KEY: PORTONE_TEST_KCP_IDENTITY_CHANNEL_KEY }))).toBeNull();
    expect(getPhoneSignupServerConfig(liveEnv({ PORTONE_API_SECRET: "short" }))).toBeNull();
  });

  it("keeps staging on TEST credentials and the staging-only database", () => {
    expect(getPhoneSignupServerConfig(stagingEnv())?.channelType).toBe("TEST");
    expect(getPhoneSignupServerConfig(stagingEnv({ NODE_ENV: "production" }))).toBeNull();
  });

  it("is callable only from the Biz host/origin in production", () => {
    const env = liveEnv();
    expect(isPhoneSignupBizRequest("biz.tkb.ai.kr", "https://biz.tkb.ai.kr", env)).toBe(true);
    expect(isPhoneSignupBizRequest("biz.tkb.ai.kr:443", undefined, env)).toBe(true);
    expect(isPhoneSignupBizRequest("tkb.ai.kr", "https://tkb.ai.kr", env)).toBe(false);
    expect(isPhoneSignupBizRequest("biz.tkb.ai.kr", "https://tkb.ai.kr", env)).toBe(false);
    expect(isPhoneSignupBizRequest("km.tkb.ai.kr", undefined, env)).toBe(false);
  });
});
