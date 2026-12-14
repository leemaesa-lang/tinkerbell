export type StagingAudience = "consumer" | "business";
export type StagingHostAudience = StagingAudience | "admin";

type Environment = Record<string, string | undefined>;

function readEnv(name: string): string | undefined {
  const runtimeProcess = (globalThis as typeof globalThis & {
    process?: { env?: Environment };
  }).process;
  const serverValue = runtimeProcess?.env?.[name]?.trim();
  if (serverValue) return serverValue;

  // In a browser build, accept only explicitly exposed Vite variables.
  const viteEnv = (import.meta as ImportMeta & { env?: Environment }).env;
  return viteEnv?.[`VITE_${name}`]?.trim() || undefined;
}

function normalizeConfiguredOrigin(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return undefined;
    if (url.pathname !== "/" || url.search || url.hash) return undefined;
    return url.host.toLowerCase();
  } catch {
    return undefined;
  }
}

function normalizeRequestHost(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const raw = value.trim();
  if (!raw || raw.includes(",") || /[\s/@?#]/.test(raw)) return undefined;
  try {
    const url = new URL(raw.includes("://") ? raw : `https://${raw}`);
    if (url.protocol !== "https:" || url.username || url.password) return undefined;
    return url.host.toLowerCase();
  } catch {
    return undefined;
  }
}

function originHost(audience: StagingHostAudience): string | undefined {
  const name = audience === "admin"
    ? "TINKERBELL_STAGING_ADMIN_ORIGIN"
    : audience === "consumer"
      ? "TINKERBELL_STAGING_CONSUMER_ORIGIN"
      : "TINKERBELL_STAGING_BUSINESS_ORIGIN";
  const direct = normalizeConfiguredOrigin(readEnv(name));
  if (direct) return direct;
  if (audience === "admin") {
    return normalizeConfiguredOrigin(readEnv("TINKERBELL_STAGING_HQ_ORIGIN"));
  }
  return undefined;
}

/** Resolve only consumer/business staging hosts from explicit, HTTPS origins. */
export function stagingAudienceForHost(host: unknown): StagingAudience | null {
  const normalizedHost = normalizeRequestHost(host);
  if (!normalizedHost) return null;
  if (normalizedHost === originHost("consumer")) return "consumer";
  if (normalizedHost === originHost("business")) return "business";
  return null;
}

/** Exact host match; never infer staging from a hostname substring or production domain. */
export function isStagingHostForAudience(host: unknown, audience: StagingHostAudience): boolean {
  const normalizedHost = normalizeRequestHost(host);
  const configuredHost = originHost(audience);
  return normalizedHost !== undefined && configuredHost !== undefined && normalizedHost === configuredHost;
}
