import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const entry = readFileSync(new URL("../main.tsx", import.meta.url), "utf8");
const preview = readFileSync(new URL("../pages/PreviewWorkspacePage.tsx", import.meta.url), "utf8");
const overview = readFileSync(new URL("../pages/OverviewPage.tsx", import.meta.url), "utf8");
const serverTrpc = readFileSync(new URL("../../../server/_core/trpc.ts", import.meta.url), "utf8");

describe("local Admin preview safety", () => {
  it("does not mount the Manus login gate or automatically redirect to OAuth", () => {
    expect(entry).not.toContain("ManusAdminGate");
    expect(entry).not.toContain("startLogin");
    expect(entry).not.toContain("redirectToLoginIfUnauthorized");
  });

  it("shows the full Admin overview layout in a no-data visual preview without login prompts", () => {
    expect(preview).toContain("/overview?preview=1");
    expect(preview).not.toContain("trpc.auth.me");
    expect(preview).not.toContain("startLogin");
    expect(preview).not.toContain("Manus로 관리자 로그인");
    expect(overview).toContain('new URLSearchParams(window.location.search).get("preview") === "1"');
    expect(overview).toContain("enabled: !previewOnly");
    expect(overview).not.toContain("운영 API를 호출하지 않습니다");
    expect(overview).not.toContain("테스트 화면 미리보기:");
  });

  it("retains server-side Admin API role authorization", () => {
    expect(serverTrpc).toContain("export const adminProcedure");
  });
});
