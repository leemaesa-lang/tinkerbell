import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";

const repositoryRoot = fileURLToPath(new URL("../../../..", import.meta.url));
const publicRoot = resolve(repositoryRoot, "consumer/client/public");
const consumerRoot = resolve(repositoryRoot, "consumer/client");
const manifest = JSON.parse(readFileSync(resolve(publicRoot, "manifest.webmanifest"), "utf8"));
const html = readFileSync(resolve(consumerRoot, "index.html"), "utf8");
const serviceWorker = readFileSync(resolve(publicRoot, "service-worker.js"), "utf8");
const entry = readFileSync(resolve(consumerRoot, "src/main.tsx"), "utf8");
const home = readFileSync(resolve(consumerRoot, "src/pages/Home.tsx"), "utf8");
const app = readFileSync(resolve(consumerRoot, "src/App.tsx"), "utf8");
const installBanner = readFileSync(resolve(consumerRoot, "src/components/PwaInstallBanner.tsx"), "utf8");
const installState = readFileSync(resolve(consumerRoot, "src/lib/pwa-install.ts"), "utf8");
const kakaoGate = readFileSync(resolve(consumerRoot, "src/components/KakaoBrowserEscapeGate.tsx"), "utf8");
const kakaoBridge = readFileSync(resolve(consumerRoot, "src/lib/kakao-inapp-browser.ts"), "utf8");
const css = readFileSync(resolve(consumerRoot, "src/index.css"), "utf8");
const consumerInstallers = [
  "deploy/external-server/install-sobija.sh",
  "deploy/external-server/install-sobija-live-location.sh",
].map((path) => readFileSync(resolve(repositoryRoot, path), "utf8"));

describe("Consumer PWA static contract", () => {
  it("uses the required standalone app identity and existing Consumer icon paths", () => {
    expect(manifest).toMatchObject({
      name: "팅커벨",
      short_name: "팅커벨",
      start_url: "/",
      display: "standalone",
    });
    expect(manifest.icons).toEqual(expect.arrayContaining([
      expect.objectContaining({ src: "/icons/tinkerbell-consumer-192.png", sizes: "192x192", type: "image/png" }),
      expect.objectContaining({ src: "/icons/tinkerbell-consumer-512.png", sizes: "512x512", type: "image/png" }),
    ]));
    for (const path of [
      "/icons/tinkerbell-consumer-32.png",
      "/icons/tinkerbell-consumer-180.png",
      "/icons/tinkerbell-consumer-192.png",
      "/icons/tinkerbell-consumer-512.png",
      "/favicon.ico",
    ]) {
      expect(existsSync(resolve(publicRoot, `.${path}`))).toBe(true);
    }
  });

  it("captures installation before React mounts and leaves API requests uncached", () => {
    expect(entry).toContain("initializePwaInstallListeners(window)");
    expect(entry.indexOf("initializePwaInstallListeners(window)")).toBeLessThan(entry.indexOf("createRoot("));
    expect(entry).toContain('register("/service-worker.js", { scope: "/" })');
    expect(serviceWorker).toContain('url.pathname === "/api" || url.pathname.startsWith("/api/")');
    expect(serviceWorker).toContain('url.origin !== self.location.origin');
    expect(serviceWorker).toContain('request.mode === "navigate"');
    const profile = home.slice(home.indexOf("function MyProfileView"), home.indexOf("\nfunction MyView"));
    expect(profile).not.toContain("PwaInstallAction");
    expect(profile).not.toContain("바로가기 추가 / 앱 설치");
    expect(installState).toContain('target.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt)');
  });

  it("shows the official-icon banner after 2.5 seconds with only an X dismissal", () => {
    expect(app).toContain("!isAdminPreview && !isMerchantPreview && <PwaInstallBanner />");
    expect(installBanner).toContain("INSTALL_BANNER_DELAY_MS = 2500");
    expect(installBanner).toContain("/icons/tinkerbell-consumer-180.png");
    expect(installBanner).toContain("홈 화면에 추가하고 편하게 쿠폰 받기");
    expect(installBanner).toContain("바로 설치하기");
    expect(installBanner).toContain('aria-label="닫기"');
    expect(installBanner).toContain("dismissPwaInstallBanner()");
    expect(installBanner).not.toContain("오늘 그만보기");
    expect(installBanner).toContain("promptPwaInstall()");
    expect(css).toContain(".consumer-pwa-install-banner");
    expect(installState).toContain("PWA_INSTALL_REPROMPT_MS = 10 * 60 * 1000");
  });

  it("permanently suppresses the banner after any installed signal", () => {
    expect(installState).toContain('PWA_INSTALLED_KEY = "pwa_installed"');
    expect(installState).toContain('readStorageValue(storage, PWA_INSTALLED_KEY) === "true"');
    expect(installState).toContain('window.matchMedia("(display-mode: standalone)")');
    expect(installState).toContain("navigatorWithStandalone?.standalone === true");
    expect(installState).toContain('target.addEventListener("appinstalled", handleAppInstalled)');
    expect(installState).toContain('if (outcome === "accepted") markPwaAppInstalled(storage)');
    expect(installState).toContain("if (isPwaInstalled())");
  });

  it("opens Kakao Android links with openExternal and preserves the original route", () => {
    expect(app).toContain("detectKakaoInAppPlatform(navigator.userAgent");
    expect(app).toContain("<KakaoBrowserEscapeGate platform={kakaoInAppPlatform} />");
    expect(kakaoBridge).toContain("/kakaotalk/i");
    expect(kakaoBridge).toContain("kakaotalk://web/openExternal?url=");
    expect(kakaoGate).toContain("window.location.replace(buildKakaoOpenExternalUrl(window.location.href))");
    expect(kakaoGate).toContain("window.location.assign(buildAndroidExternalBrowserIntent(window.location.href))");
    expect(kakaoGate).toContain("Safari에서 열기");
    expect(kakaoGate).toContain("현재 주소 복사");
    expect(kakaoGate).toContain("Safari를 열고 주소창을 길게 눌러 붙여넣습니다.");
  });

  it("provides the iOS Safari share-sheet guide and restores the handoff URL", () => {
    expect(installBanner).toContain("isIosSafariBrowser(navigator.userAgent");
    expect(installBanner).toContain("consumer-pwa-ios-sheet");
    expect(installBanner).toContain("Safari 하단의 공유 메뉴");
    expect(installBanner).toContain("홈 화면에 추가를 선택합니다");
    expect(kakaoBridge).toContain("isIosSafariBrowser");
    expect(kakaoBridge).toContain("buildKakaoExternalLandingUrl(currentUrl)");
    expect(installBanner).toContain("restoreKakaoExternalLandingUrl(window.location.href)");
    expect(css).toContain(".consumer-pwa-ios-sheet__panel");
  });

  it("keeps both deployment installers aligned with the remaining automatic install banner", () => {
    for (const installer of consumerInstallers) {
      expect(installer).not.toContain('fail "Consumer 앱 설치 버튼이 없습니다."');
      expect(installer).toContain("grep -qF '바로 설치하기'");
      expect(installer).not.toContain('|| fail "Consumer 자동 설치 배너의 당일 닫기 항목이 없습니다."');
      expect(installer).toContain("my-profile-pwa-entry");
    }
  });
});
