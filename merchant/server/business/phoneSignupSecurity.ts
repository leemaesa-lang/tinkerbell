import { Buffer } from "node:buffer";
import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";

export type PhoneIdentityHmacPurpose = "ci" | "di" | "nonce" | "client-rate";

export function getTrustedClientAddress(remoteAddress: string | undefined, xRealIp: unknown): string {
  const remote = (remoteAddress ?? "unknown").replace(/^::ffff:/i, "");
  if (remote !== "127.0.0.1" && remote !== "::1") return remote;
  const forwarded = typeof xRealIp === "string" ? xRealIp.trim() : "";
  return forwarded && isIP(forwarded) ? forwarded : remote;
}

export function normalizeIdentityValue(value: string): string {
  return value.normalize("NFKC").trim();
}

export function hmacPhoneIdentity(
  purpose: PhoneIdentityHmacPurpose,
  value: string,
  key: string,
): string {
  if (Buffer.byteLength(key, "utf8") < 32) throw new Error("Phone identity HMAC key is unavailable");
  return createHmac("sha256", key)
    .update(`tinkerbell-phone-identity:${purpose}:v1\0${normalizeIdentityValue(value)}`, "utf8")
    .digest("hex");
}

export function createIdentityVerificationId(): string {
  // 35 ASCII alphanumeric characters, within KCP's 40-character order-ID limit.
  return `tbm${randomBytes(16).toString("hex")}`;
}

export function createIdentityAttemptNonce(): string {
  return randomBytes(32).toString("base64url");
}

export function secureHexEqual(left: string, right: string): boolean {
  if (!/^[a-f0-9]{64}$/.test(left) || !/^[a-f0-9]{64}$/.test(right)) return false;
  const leftBytes = Buffer.from(left, "hex");
  const rightBytes = Buffer.from(right, "hex");
  return leftBytes.length === rightBytes.length && timingSafeEqual(leftBytes, rightBytes);
}

export function encryptPhoneIdentityField(plaintext: string, key: Buffer): string {
  if (key.length !== 32) throw new Error("Phone identity encryption key must be 32 bytes");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), ciphertext.toString("base64url")].join(".");
}

export function decryptPhoneIdentityField(encoded: string, key: Buffer): string {
  if (key.length !== 32) throw new Error("Phone identity encryption key must be 32 bytes");
  const [version, ivText, tagText, ciphertextText, extra] = encoded.split(".");
  if (version !== "v1" || !ivText || !tagText || ciphertextText === undefined || extra !== undefined) {
    throw new Error("Unsupported phone identity ciphertext format");
  }
  const iv = Buffer.from(ivText, "base64url");
  const tag = Buffer.from(tagText, "base64url");
  const ciphertext = Buffer.from(ciphertextText, "base64url");
  if (iv.length !== 12 || tag.length !== 16) throw new Error("Invalid phone identity ciphertext");
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}

export function normalizeKoreanMobilePhone(value: string): string | null {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("82")) digits = `0${digits.slice(2)}`;
  return /^01[016789]\d{7,8}$/.test(digits) ? digits : null;
}
