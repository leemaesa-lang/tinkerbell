import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const home = readFileSync(resolve(process.cwd(), "client/src/pages/Home.tsx"), "utf8");
const app = readFileSync(resolve(process.cwd(), "client/src/App.tsx"), "utf8");
const banner = readFileSync(resolve(process.cwd(), "client/src/components/PwaInstallBanner.tsx"), "utf8");
const installState = readFileSync(resolve(process.cwd(), "client/src/lib/pwa-install.ts"), "utf8");
const css = readFileSync(resolve(process.cwd(), "client/src/index.css"), "utf8");

function declarationsFor(selector: string) {
  const selectorStart = css.indexOf(selector);
  const openBrace = css.indexOf("{", selectorStart);
  const closeBrace = css.indexOf("}", openBrace);
  const body = selectorStart < 0 || openBrace < 0 || closeBrace < 0
    ? ""
    : css.slice(openBrace + 1, closeBrace);
  return Object.fromEntries(body.split(";").flatMap((declaration) => {
    const separator = declaration.indexOf(":");
    if (separator < 0) return [];
    return [[declaration.slice(0, separator).trim(), declaration.slice(separator + 1).trim()]];
  }));
}

describe("Consumer My Page install menu removal", () => {
  it("removes the install action between settlement and customer support", () => {
    const start = home.indexOf("function MyProfileView");
    const end = home.indexOf("\nfunction MyView", start);
    const profile = home.slice(start, end);
    const settlement = profile.indexOf("my-profile-settlement");
    const support = profile.indexOf('className="my-profile-support"');
    expect(settlement).toBeGreaterThanOrEqual(0);
    expect(support).toBeGreaterThan(settlement);
    expect(profile.slice(settlement, support)).toContain("파트너 정산 내역");
    expect(profile.slice(settlement, support)).not.toContain("PwaInstallAction");
    expect(profile.slice(settlement, support)).not.toContain("바로가기 추가 / 앱 설치");
    expect(profile).not.toContain("PwaInstallAction");
  });

  it("keeps the settlement and support card spacing consistent", () => {
    expect(declarationsFor(".my-profile-settlement")["margin-top"]).toBe("8px");
    expect(declarationsFor(".my-profile-support")["margin-top"]).toBe("8px");
    expect(css).not.toContain(".my-profile-pwa-entry");
  });

  it("preserves the automatic install banner and beforeinstallprompt flow", () => {
    expect(app).toContain("<PwaInstallBanner />");
    expect(banner).toContain("INSTALL_BANNER_DELAY_MS = 2500");
    expect(banner).toContain("홈 화면에 추가하고 편하게 쿠폰 받기");
    expect(banner).toContain("promptPwaInstall()");
    expect(installState).toContain('target.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt)');
    expect(installState).toContain('target.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt)');
  });
});
