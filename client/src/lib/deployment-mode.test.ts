import { describe, expect, it } from "vitest";
import { resolveAdminDataMode } from "./deployment-mode";

describe("resolveAdminDataMode", () => {
  it("keeps local development on the isolated Preview mode", () => {
    expect(resolveAdminDataMode(true, true)).toBe("preview");
  });

  it("fails closed for production builds unless the API opt-in is explicit", () => {
    expect(resolveAdminDataMode(false, false)).toBe("unavailable");
  });

  it("allows an explicitly opted-in self-hosted production build without Vercel metadata", () => {
    expect(resolveAdminDataMode(false, true)).toBe("production");
  });
});
