export type CouponRepositoryMode = "development" | "mariadb" | "unavailable";

const stagingHosts = new Set(["127.0.0.1", "localhost"]);

function isIsolatedStagingDatabase(databaseUrl: string | undefined): boolean {
  if (!databaseUrl) return false;
  try {
    const parsed = new URL(databaseUrl);
    const databaseName = decodeURIComponent(parsed.pathname.replace(/^\/+/, ""));
    return (parsed.protocol === "mysql:" || parsed.protocol === "mariadb:")
      && stagingHosts.has(parsed.hostname.toLowerCase())
      && parsed.port === "4306"
      && databaseName === "tkb_staging";
  } catch {
    return false;
  }
}

/**
 * Production always uses the shared MariaDB repository. Staging must have the
 * authenticated shared-coupon mode and isolated tkb_staging endpoint configured;
 * a missing flag or mismatched DB fails closed instead of showing in-memory preview coupons.
 */
export function selectCouponRepositoryMode(env: NodeJS.ProcessEnv = process.env): CouponRepositoryMode {
  if (env.NODE_ENV === "production") return "mariadb";
  if (env.NODE_ENV !== "staging") return "development";
  if (env.TINKERBELL_STAGING_AUTH_ENABLED !== "1" || env.TKB_STAGING_SHARED_COUPONS !== "1") return "unavailable";
  return isIsolatedStagingDatabase(env.DATABASE_URL) ? "mariadb" : "unavailable";
}
