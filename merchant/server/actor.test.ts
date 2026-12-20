import { describe, expect, it } from "vitest";
import { resolveActorId } from "./actor";

describe("resolveActorId", () => {
  it("uses the authenticated server subject when available", () => {
    expect(resolveActorId({ user: { openId: "oauth-user-1" } }, "browser-user")).toBe("oauth-user-1");
  });

  it("keeps the preview fallback for unauthenticated development requests", () => {
    expect(resolveActorId({ user: null }, "browser-user")).toBe("browser-user");
  });
});
