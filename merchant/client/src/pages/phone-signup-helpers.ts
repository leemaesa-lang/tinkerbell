import {
  CheckoutServiceErrorCode,
  GrpcErrorCode,
  TxServiceIdentityVerificationErrorCode,
  type IdentityVerificationRequest,
} from "@portone/browser-sdk/v2";

export type IdentityRequestInput = {
  storeId: string;
  channelKey: string;
  identityVerificationId: string;
  redirectUrl: string;
};

export function buildIdentityVerificationRequest(input: IdentityRequestInput): IdentityVerificationRequest {
  return {
    storeId: input.storeId,
    channelKey: input.channelKey,
    identityVerificationId: input.identityVerificationId,
    redirectUrl: input.redirectUrl,
    forceRedirect: true,
    windowType: { pc: "POPUP", mobile: "REDIRECTION" },
  };
}

const SAFE_IDENTITY_ERROR_CODES = new Set<string>([
  ...Object.values(CheckoutServiceErrorCode),
  ...Object.values(GrpcErrorCode),
  ...Object.values(TxServiceIdentityVerificationErrorCode),
]);
const SAFE_IDENTITY_ERROR_TYPES = new Set(["IdentityVerificationError", "Error", "TypeError"]);

export function safeIdentityFailureDetails(value: unknown): {
  type?: string;
  code?: string;
} {
  if (typeof value !== "object" || value === null) return {};
  const record = value as Record<string, unknown>;
  const candidateType = record.__portOneErrorType ?? record.name;
  const type = typeof candidateType === "string" && SAFE_IDENTITY_ERROR_TYPES.has(candidateType)
    ? candidateType
    : undefined;
  const code = typeof record.code === "string" && SAFE_IDENTITY_ERROR_CODES.has(record.code)
    ? record.code
    : undefined;
  return {
    ...(type ? { type } : {}),
    ...(code ? { code } : {}),
  };
}

const IDENTITY_RETURN_PARAMS = [
  "identityVerificationId",
  "identityVerificationTxId",
  "code",
  "message",
  "pgCode",
  "pgMessage",
] as const;

export function readIdentityVerificationReturn(href: string): {
  hasResult: boolean;
  hasError: boolean;
  identityVerificationId: string | null;
  cleanHref: string;
} {
  const url = new URL(href);
  const identityVerificationId = url.searchParams.get("identityVerificationId");
  const hasResult = IDENTITY_RETURN_PARAMS.some(key => url.searchParams.has(key));
  const hasError = ["code", "message", "pgCode", "pgMessage"].some(key => url.searchParams.has(key));
  for (const key of IDENTITY_RETURN_PARAMS) url.searchParams.delete(key);
  return {
    hasResult,
    hasError,
    identityVerificationId,
    cleanHref: `${url.pathname}${url.search}${url.hash}`,
  };
}
