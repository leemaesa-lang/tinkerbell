import { describe, expect, it } from "vitest";
import {
  buildAndroidExternalBrowserIntent,
  buildKakaoExternalLandingUrl,
  buildKakaoOpenExternalUrl,
  detectKakaoInAppPlatform,
  getManualPwaInstallInstructions,
  isIosSafariBrowser,
  isKakaoExternalFallbackUrl,
  restoreKakaoExternalLandingUrl,
} from "./kakao-inapp-browser";

const androidKakaoUa = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 KAKAOTALK/10.8.3 (INAPP)";
const iosKakaoUa = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 KAKAOTALK/10.8.2 (INAPP)";

describe("Consumer KakaoTalk in-app browser handoff", () => {
  it("detects Android and iOS KakaoTalk User-Agent values only", () => {
    expect(detectKakaoInAppPlatform(androidKakaoUa)).toBe("android");
    expect(detectKakaoInAppPlatform(iosKakaoUa)).toBe("ios");
    expect(detectKakaoInAppPlatform("Mozilla/5.0 (Linux; Android 14) Chrome/126")).toBeNull();
    expect(detectKakaoInAppPlatform("KAKAOTALK desktop shell")).toBeNull();
    expect(detectKakaoInAppPlatform("Mozilla/5.0 (Macintosh) KAKAOTALK", 5)).toBe("ios");
  });

  it("builds an Android https intent without pinning Chrome and provides a Kakao fallback URL", () => {
    const intent = buildAndroidExternalBrowserIntent("https://tkb.ai.kr/coupons?sort=popular#detail-7");
    expect(intent).toMatch(/^intent:\/\/tkb\.ai\.kr\/coupons\?/);
    expect(intent).toContain("scheme=https");
    expect(intent).toContain("action=android.intent.action.VIEW");
    expect(intent).toContain("category=android.intent.category.BROWSABLE");
    expect(intent).toContain("tkb_open_external=1");
    expect(intent).not.toContain("package=com.android.chrome");

    const encodedFallback = intent.match(/S\.browser_fallback_url=([^;]+);end$/)?.[1];
    expect(encodedFallback).toBeTruthy();
    const fallback = decodeURIComponent(encodedFallback!);
    expect(isKakaoExternalFallbackUrl(fallback)).toBe(true);
    expect(fallback).toContain("/coupons?sort=popular");
    expect(fallback).toContain("#detail-7");
  });

  it("preserves path, query and hash on the external landing, then removes only handoff parameters", () => {
    const marked = buildKakaoExternalLandingUrl("https://tkb.ai.kr/meetups?sort=nearby#club-3");
    const markedUrl = new URL(marked);
    expect(markedUrl.pathname).toBe("/meetups");
    expect(markedUrl.searchParams.get("sort")).toBe("nearby");
    expect(markedUrl.searchParams.get("tkb_open_external")).toBe("1");
    expect(markedUrl.searchParams.get("tkb_open_hash")).toBe("#club-3");
    expect(restoreKakaoExternalLandingUrl(marked)).toBe("/meetups?sort=nearby#club-3");
    expect(restoreKakaoExternalLandingUrl("https://tkb.ai.kr/meetups?sort=nearby")).toBeNull();
  });

  it("creates a user-gesture Kakao external-open link with the original route preserved", () => {
    const link = buildKakaoOpenExternalUrl("https://tkb.ai.kr/stores/abc?from=kakao#coupon");
    expect(link.startsWith("kakaotalk://web/openExternal?url=")).toBe(true);
    const encodedTarget = link.slice("kakaotalk://web/openExternal?url=".length);
    const target = new URL(decodeURIComponent(encodedTarget));
    expect(target.pathname).toBe("/stores/abc");
    expect(target.searchParams.get("from")).toBe("kakao");
    expect(target.searchParams.get("tkb_open_external")).toBe("1");
    expect(target.searchParams.get("tkb_open_hash")).toBe("#coupon");
  });

  it("gives browser-specific manual installation guidance", () => {
    expect(getManualPwaInstallInstructions(iosKakaoUa)).toContain("Safari");
    expect(getManualPwaInstallInstructions("Mozilla/5.0 (Linux; Android 14) SamsungBrowser/25")).toContain("삼성 인터넷");
    expect(getManualPwaInstallInstructions("Mozilla/5.0 (Linux; Android 14) Chrome/126")).toContain("Chrome");
  });

  it("detects iOS Safari but excludes alternative iOS browsers", () => {
    const safariUa = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
    const chromeIosUa = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0.0.0 Mobile/15E148 Safari/604.1";

    expect(isIosSafariBrowser(safariUa)).toBe(true);
    expect(isIosSafariBrowser(chromeIosUa)).toBe(false);
    expect(isIosSafariBrowser("Mozilla/5.0 (Macintosh; Intel Mac OS X) Safari/605.1.15", 5)).toBe(true);
  });
});
