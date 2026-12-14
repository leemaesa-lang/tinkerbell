import { afterEach, describe, expect, it, vi } from "vitest";
import { canRevealMemberPartnerPreviewPhones, isSuperAdminPhoneViewer } from "./admin-phone-access";

afterEach(() => vi.unstubAllEnvs());

describe("super-admin Preview phone access", () => {
  it("fails closed for guests, non-admin roles, and an empty allowlist", () => {
    expect(isSuperAdminPhoneViewer(null, "admin-001")).toBe(false);
    expect(isSuperAdminPhoneViewer({ openId: "admin-001", role: "user" }, "admin-001")).toBe(false);
    expect(isSuperAdminPhoneViewer({ openId: "admin-001", role: "admin" }, "")).toBe(false);
  });

  it("requires an exact admin openId match in the server allowlist", () => {
    expect(isSuperAdminPhoneViewer({ openId: "admin-001", role: "admin" }, "admin-001,admin-002")).toBe(true);
    expect(isSuperAdminPhoneViewer({ openId: "admin-003", role: "admin" }, "admin-001, admin-002")).toBe(false);
    expect(isSuperAdminPhoneViewer({ openId: "admin-001", role: "admin" }, "admin-001-extra")).toBe(false);
  });

  it("skips identity allowlisting only for development Member/Partner mock Preview", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(canRevealMemberPartnerPreviewPhones(null, "")).toBe(true);
    vi.stubEnv("NODE_ENV", "test");
    expect(canRevealMemberPartnerPreviewPhones(null, "")).toBe(false);
    vi.stubEnv("NODE_ENV", "production");
    expect(canRevealMemberPartnerPreviewPhones(null, "")).toBe(false);
  });
});
