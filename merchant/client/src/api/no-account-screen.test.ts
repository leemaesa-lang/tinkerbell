import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const homeSource = readFileSync(new URL("../Home.tsx", import.meta.url), "utf8");

describe("Business unlinked staging state", () => {
  it("does not expose the first-account registration form or its create mutation", () => {
    expect(homeSource).not.toContain("첫 사업자 계정을 등록해 주세요");
    expect(homeSource).not.toContain("liveFirstAccountForm");
    expect(homeSource).not.toContain("createFirstLiveAccount");
    expect(homeSource).not.toContain("trpc.business.accounts.create.useMutation()");
  });

  it("removes the unlinked empty shell and keeps Preview data dev-host-only", () => {
    expect(homeSource).toContain("const demoMode = import.meta.env.DEV");
    expect(homeSource).toContain("if (!liveAccount && !isPreviewOnly) return null;");
    expect(homeSource).toContain('window.location.hostname.endsWith(".sg2.manus.computer")');
    expect(homeSource).toContain('new URLSearchParams(window.location.search).get("demo") === "1"');
    expect(homeSource).toContain("const isPreviewOnly = false;");
    expect(homeSource).not.toContain('if (!liveAccount) return <>{pageHeading("오늘 운영", "")}');
    expect(homeSource).toContain('const renderSettingsPage = () => !liveAccount');
    expect(homeSource).toContain("const canWrite =");
    expect(homeSource).toContain("function createGraceCoffeePreviewDatabase()");
    expect(homeSource).toContain("demoMode ? createGraceCoffeePreviewDatabase() : loadDatabase()");
  });
});
