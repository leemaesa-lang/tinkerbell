import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const KM_ADMIN_COUPON_BRIDGE_PATH = "/api/internal/km-admin/coupons";
export const KM_ADMIN_COUPON_BRIDGE_SECRET_ENV = "TINKERBELL_KM_ADMIN_COUPON_BRIDGE_SECRET";
export const KM_ADMIN_COUPON_API_ORIGIN_ENV = "TINKERBELL_SHARED_STAGING_API_ORIGIN";
export const KM_ADMIN_COUPON_BRIDGE_MAX_SKEW_MS = 30_000;
export const KM_ADMIN_COUPON_BRIDGE_OPERATIONS = [
  "adminCoupons.list",
  "adminCoupons.storeOptions",
  "adminCoupons.setCouponStatus",
  "business.coupons.create",
  "business.coupons.updateDraft",
  "business.coupons.setStatus",
] as const;

export type KmAdminCouponBridgeOperation = (typeof KM_ADMIN_COUPON_BRIDGE_OPERATIONS)[number];

export type KmAdminCouponBridgePayload = {
  operation: KmAdminCouponBridgeOperation;
  input?: unknown;
};

export type KmAdminCouponBridgeHeaders = {
  actorOpenId: string;
  timestamp: string;
  nonce: string;
  signature: string;
};

export function isKmAdminCouponBridgeOperation(value: string): value is KmAdminCouponBridgeOperation {
  return (KM_ADMIN_COUPON_BRIDGE_OPERATIONS as readonly string[]).includes(value);
}

function isValidActorOpenId(value: string): boolean {
  return value.length >= 3 && value.length <= 255
    && Buffer.byteLength(value, "utf8") <= 1020
    && value.trim() === value
    && !/[\u0000-\u001f\u007f]/.test(value);
}

export function encodeKmAdminCouponActor(actorOpenId: string): string {
  if (!isValidActorOpenId(actorOpenId)) throw new TypeError("Invalid Admin actor identity");
  return Buffer.from(actorOpenId, "utf8").toString("base64url");
}

export function decodeKmAdminCouponActor(encoded: string): string | null {
  if (!/^[A-Za-z0-9_-]{4,1360}$/.test(encoded)) return null;
  try {
    const bytes = Buffer.from(encoded, "base64url");
    if (bytes.toString("base64url") !== encoded) return null;
    const actorOpenId = bytes.toString("utf8");
    if (!isValidActorOpenId(actorOpenId) || !Buffer.from(actorOpenId, "utf8").equals(bytes)) return null;
    return actorOpenId;
  } catch {
    return null;
  }
}

/** Stable JSON is used for signing the parsed request body; arrays retain their order. */
export function stableJson(value: unknown): string {
  if (value === null || typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new TypeError("Bridge payload contains a non-finite number");
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return `[${value.map(item => stableJson(item)).join(",")}]`;
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record).sort();
    return `{${keys.map(key => `${JSON.stringify(key)}:${stableJson(record[key])}`).join(",")}}`;
  }
  throw new TypeError("Bridge payload must be JSON-compatible");
}

function bodyHash(body: KmAdminCouponBridgePayload): string {
  return createHash("sha256").update(stableJson(body), "utf8").digest("hex");
}

function canonicalMessage(input: {
  method: string;
  path: string;
  actorOpenId: string;
  timestamp: string;
  nonce: string;
  body: KmAdminCouponBridgePayload;
}): string {
  return [
    input.method.toUpperCase(),
    input.path,
    input.actorOpenId,
    input.timestamp,
    input.nonce,
    bodyHash(input.body),
  ].join("\n");
}

export function signKmAdminCouponBridgeRequest(input: {
  secret: string;
  method: string;
  path: string;
  actorOpenId: string;
  timestamp: string;
  nonce: string;
  body: KmAdminCouponBridgePayload;
}): string {
  if (input.secret.trim().length < 32) throw new Error("Admin coupon bridge secret must contain at least 32 characters");
  return createHmac("sha256", input.secret)
    .update(canonicalMessage(input), "utf8")
    .digest("hex");
}

export class KmAdminCouponBridgeNonceStore {
  private readonly seen = new Map<string, number>();

  consume(nonce: string, nowMs: number, ttlMs = KM_ADMIN_COUPON_BRIDGE_MAX_SKEW_MS): boolean {
    for (const [key, expiresAt] of this.seen) {
      if (expiresAt < nowMs) this.seen.delete(key);
    }
    if (this.seen.has(nonce) || this.seen.size >= 20_000) return false;
    this.seen.set(nonce, nowMs + ttlMs);
    return true;
  }
}

export function verifyKmAdminCouponBridgeRequest(input: {
  secret: string;
  method: string;
  path: string;
  body: KmAdminCouponBridgePayload;
  headers: KmAdminCouponBridgeHeaders;
  nowMs?: number;
  nonceStore: KmAdminCouponBridgeNonceStore;
}): boolean {
  if (input.secret.trim().length < 32 || input.method.toUpperCase() !== "POST") return false;
  if (!isKmAdminCouponBridgeOperation(input.body.operation)) return false;
  if (!/^[A-Za-z0-9_-]{12,128}$/.test(input.headers.nonce)) return false;
  if (!/^[a-f0-9]{64}$/i.test(input.headers.signature)) return false;
  if (!isValidActorOpenId(input.headers.actorOpenId)) return false;
  if (!/^\d{13}$/.test(input.headers.timestamp)) return false;

  const nowMs = input.nowMs ?? Date.now();
  const timestampMs = Number(input.headers.timestamp);
  if (!Number.isSafeInteger(timestampMs) || Math.abs(nowMs - timestampMs) > KM_ADMIN_COUPON_BRIDGE_MAX_SKEW_MS) return false;

  let expected: string;
  try {
    expected = signKmAdminCouponBridgeRequest({
      secret: input.secret,
      method: input.method,
      path: input.path,
      actorOpenId: input.headers.actorOpenId,
      timestamp: input.headers.timestamp,
      nonce: input.headers.nonce,
      body: input.body,
    });
  } catch {
    return false;
  }
  const expectedBytes = Buffer.from(expected, "hex");
  const receivedBytes = Buffer.from(input.headers.signature, "hex");
  if (expectedBytes.length !== receivedBytes.length || !timingSafeEqual(expectedBytes, receivedBytes)) return false;
  return input.nonceStore.consume(input.headers.nonce, nowMs);
}
