import { normalizeKoreanMobilePhone, normalizeIdentityValue } from "./phoneSignupSecurity";
import type { PhoneSignupChannelType } from "./phoneSignupConfig";

export type VerifiedPhoneIdentity = {
  ci: string;
  di: string;
  legalName: string;
  phoneNumber: string;
};

type PortOneIdentityLookupConfig = {
  apiSecret: string;
  channelKey: string;
  channelType: PhoneSignupChannelType;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseVerifiedPhoneIdentity(
  payload: unknown,
  expectedIdentityVerificationId: string,
  expectedChannelKey: string,
  expectedChannelType: PhoneSignupChannelType = "TEST",
): VerifiedPhoneIdentity | null {
  if (!isRecord(payload) || payload.id !== expectedIdentityVerificationId || payload.status !== "VERIFIED") return null;
  if (!isRecord(payload.channel) || payload.channel.type !== expectedChannelType || payload.channel.key !== expectedChannelKey) return null;
  if (!isRecord(payload.verifiedCustomer)) return null;

  const customer = payload.verifiedCustomer;
  if (typeof customer.ci !== "string" || typeof customer.di !== "string" ||
      typeof customer.name !== "string" || typeof customer.phoneNumber !== "string") return null;

  const ci = normalizeIdentityValue(customer.ci);
  const di = normalizeIdentityValue(customer.di);
  const legalName = normalizeIdentityValue(customer.name);
  const phoneNumber = normalizeKoreanMobilePhone(customer.phoneNumber);
  if (!ci || !di || ci.length > 512 || di.length > 512 || !legalName || legalName.length > 100 || !phoneNumber) return null;

  return { ci, di, legalName, phoneNumber };
}

export async function fetchVerifiedPhoneIdentity(
  identityVerificationId: string,
  config: PortOneIdentityLookupConfig,
  fetcher: typeof fetch = fetch,
): Promise<VerifiedPhoneIdentity | null> {
  const response = await fetcher(
    `https://api.portone.io/identity-verifications/${encodeURIComponent(identityVerificationId)}`,
    {
      method: "GET",
      headers: {
        Authorization: `PortOne ${config.apiSecret}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(10_000),
    },
  );
  if (!response.ok) throw new Error("PortOne identity lookup failed");
  const payload: unknown = await response.json();
  return parseVerifiedPhoneIdentity(payload, identityVerificationId, config.channelKey, config.channelType);
}
