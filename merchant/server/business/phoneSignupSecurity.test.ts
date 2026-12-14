import { Buffer } from "node:buffer";
import { describe, expect, it } from "vitest";
import {
  createIdentityAttemptNonce,
  createIdentityVerificationId,
  decryptPhoneIdentityField,
  encryptPhoneIdentityField,
  getTrustedClientAddress,
  hmacPhoneIdentity,
  normalizeKoreanMobilePhone,
  secureHexEqual,
} from "./phoneSignupSecurity";

const hashKey = "test-only-hmac-key-material-at-least-32-bytes";
const encryptionKey = Buffer.alloc(32, 0x42);

describe("phone identity data protection", () => {
  it("creates unique alphanumeric KCP-compatible verification IDs and nonces", () => {
    const id = createIdentityVerificationId();
    const nonce = createIdentityAttemptNonce();
    expect(id).toMatch(/^tbm[a-f0-9]{32}$/);
    expect(id).toHaveLength(35);
    expect(nonce).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("uses domain-separated keyed HMACs rather than storing CI or DI", () => {
    const ciHash = hmacPhoneIdentity("ci", "ci-secret-value", hashKey);
    const diHash = hmacPhoneIdentity("di", "ci-secret-value", hashKey);
    expect(ciHash).toMatch(/^[a-f0-9]{64}$/);
    expect(ciHash).not.toBe(diHash);
    expect(ciHash).not.toContain("ci-secret-value");
    expect(secureHexEqual(ciHash, hmacPhoneIdentity("ci", "ci-secret-value", hashKey))).toBe(true);
    expect(secureHexEqual(ciHash, hmacPhoneIdentity("di", "ci-secret-value", hashKey))).toBe(false);
  });

  it("encrypts phone and legal-name fields with authenticated AES-256-GCM", () => {
    const encrypted = encryptPhoneIdentityField("01012345678", encryptionKey);
    expect(encrypted).not.toContain("01012345678");
    expect(decryptPhoneIdentityField(encrypted, encryptionKey)).toBe("01012345678");
    expect(() => decryptPhoneIdentityField(encrypted, Buffer.alloc(32, 0x43))).toThrow();
  });

  it("normalizes Korean phone formats and rejects unsupported values", () => {
    expect(normalizeKoreanMobilePhone("+82 10-1234-5678")).toBe("01012345678");
    expect(normalizeKoreanMobilePhone("010-1234-5678")).toBe("01012345678");
    expect(normalizeKoreanMobilePhone("02-123-4567")).toBeNull();
  });

  it("uses X-Real-IP only behind a loopback reverse proxy", () => {
    expect(getTrustedClientAddress("127.0.0.1", "203.0.113.14")).toBe("203.0.113.14");
    expect(getTrustedClientAddress("::ffff:127.0.0.1", "2001:db8::15")).toBe("2001:db8::15");
    expect(getTrustedClientAddress("198.51.100.7", "203.0.113.14")).toBe("198.51.100.7");
    expect(getTrustedClientAddress("127.0.0.1", "spoofed-address")).toBe("127.0.0.1");
  });
});
