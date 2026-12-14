export const KAKAO_EXTERNAL_INSTALL_PARAM = "tkb_open_external";
export const KAKAO_EXTERNAL_HASH_PARAM = "tkb_open_hash";
export const KAKAO_EXTERNAL_FALLBACK_PARAM = "tkb_kakao_fallback";

export type KakaoInAppPlatform = "android" | "ios";

function parseWebUrl(value: string) {
  const url = new URL(value);
  if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password) {
    throw new Error("Consumer 외부 브라우저 전환에는 안전한 웹 주소만 사용할 수 있습니다.");
  }
  return url;
}

export function detectKakaoInAppPlatform(userAgent: string, maxTouchPoints = 0): KakaoInAppPlatform | null {
  if (!/kakaotalk/i.test(userAgent)) return null;
  if (/android/i.test(userAgent)) return "android";
  if (/iphone|ipad|ipod/i.test(userAgent) || (/macintosh/i.test(userAgent) && maxTouchPoints > 1)) {
    return "ios";
  }
  return null;
}

export function isKakaoExternalFallbackUrl(value: string) {
  return parseWebUrl(value).searchParams.get(KAKAO_EXTERNAL_FALLBACK_PARAM) === "1";
}

export function buildKakaoExternalLandingUrl(currentUrl: string) {
  const url = parseWebUrl(currentUrl);
  const originalHash = url.hash;
  url.hash = "";
  url.searchParams.delete(KAKAO_EXTERNAL_FALLBACK_PARAM);
  url.searchParams.set(KAKAO_EXTERNAL_INSTALL_PARAM, "1");
  if (originalHash) url.searchParams.set(KAKAO_EXTERNAL_HASH_PARAM, originalHash);
  else url.searchParams.delete(KAKAO_EXTERNAL_HASH_PARAM);
  return url.toString();
}

export function restoreKakaoExternalLandingUrl(currentUrl: string): string | null {
  const url = parseWebUrl(currentUrl);
  if (url.searchParams.get(KAKAO_EXTERNAL_INSTALL_PARAM) !== "1") return null;

  const returnHash = url.searchParams.get(KAKAO_EXTERNAL_HASH_PARAM);
  url.searchParams.delete(KAKAO_EXTERNAL_INSTALL_PARAM);
  url.searchParams.delete(KAKAO_EXTERNAL_HASH_PARAM);
  url.searchParams.delete(KAKAO_EXTERNAL_FALLBACK_PARAM);
  if (returnHash) url.hash = returnHash;
  return `${url.pathname}${url.search}${url.hash}`;
}

export function buildAndroidExternalBrowserIntent(currentUrl: string) {
  const landingUrl = parseWebUrl(buildKakaoExternalLandingUrl(currentUrl));
  const fallbackUrl = parseWebUrl(currentUrl);
  fallbackUrl.searchParams.delete(KAKAO_EXTERNAL_INSTALL_PARAM);
  fallbackUrl.searchParams.delete(KAKAO_EXTERNAL_HASH_PARAM);
  fallbackUrl.searchParams.set(KAKAO_EXTERNAL_FALLBACK_PARAM, "1");

  const scheme = landingUrl.protocol.slice(0, -1);
  const intentTarget = `${landingUrl.host}${landingUrl.pathname}${landingUrl.search}`;
  const encodedFallback = encodeURIComponent(fallbackUrl.toString());
  return `intent://${intentTarget}#Intent;scheme=${scheme};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=${encodedFallback};end`;
}

export function buildKakaoOpenExternalUrl(currentUrl: string) {
  return `kakaotalk://web/openExternal?url=${encodeURIComponent(buildKakaoExternalLandingUrl(currentUrl))}`;
}

export function isIosSafariBrowser(userAgent: string, maxTouchPoints = 0) {
  const isAppleMobile = /iphone|ipad|ipod/i.test(userAgent)
    || (/macintosh/i.test(userAgent) && maxTouchPoints > 1);
  const isKnownAlternativeBrowser = /crios|fxios|edgios|opios|duckduckgo|gsa\//i.test(userAgent);
  return isAppleMobile && /safari/i.test(userAgent) && !isKnownAlternativeBrowser;
}

export function getManualPwaInstallInstructions(userAgent: string) {
  if (/iphone|ipad|ipod/i.test(userAgent) || (/macintosh/i.test(userAgent) && /mobile/i.test(userAgent))) {
    return "Safari에서 공유 버튼을 누른 뒤 ‘홈 화면에 추가’를 선택하세요.";
  }
  if (/android/i.test(userAgent) && /samsungbrowser/i.test(userAgent)) {
    return "삼성 인터넷 메뉴에서 ‘현재 페이지 추가’를 선택한 뒤 ‘홈 화면’을 선택하세요.";
  }
  if (/android/i.test(userAgent)) {
    return "Chrome 메뉴에서 ‘앱 설치’ 또는 ‘홈 화면에 추가’를 선택하세요.";
  }
  return "브라우저 메뉴에서 ‘앱 설치’ 또는 ‘홈 화면에 추가’를 선택하세요.";
}
