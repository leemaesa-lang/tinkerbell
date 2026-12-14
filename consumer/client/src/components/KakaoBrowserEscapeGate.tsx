import { useEffect, useState } from "react";
import { Copy, ExternalLink } from "lucide-react";
import {
  buildAndroidExternalBrowserIntent,
  buildKakaoExternalLandingUrl,
  buildKakaoOpenExternalUrl,
  isKakaoExternalFallbackUrl,
  type KakaoInAppPlatform,
} from "@/lib/kakao-inapp-browser";

async function copyCurrentUrl() {
  const value = buildKakaoExternalLandingUrl(window.location.href);
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // WebViews can deny the Clipboard API; try the legacy selection method below.
  }

  const input = document.createElement("textarea");
  input.value = value;
  input.setAttribute("readonly", "");
  input.style.position = "fixed";
  input.style.opacity = "0";
  document.body.appendChild(input);
  input.select();
  const copied = document.execCommand("copy");
  input.remove();
  return copied;
}

export function KakaoBrowserEscapeGate({ platform }: { platform: KakaoInAppPlatform }) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [autoAttempted, setAutoAttempted] = useState(false);
  const fallbackLanding = isKakaoExternalFallbackUrl(window.location.href);

  useEffect(() => {
    if (platform !== "android" || fallbackLanding) return;
    setAutoAttempted(true);
    window.location.replace(buildKakaoOpenExternalUrl(window.location.href));
  }, [fallbackLanding, platform]);

  const openExternal = () => {
    if (platform === "android") {
      window.location.assign(buildAndroidExternalBrowserIntent(window.location.href));
      return;
    }
    window.location.href = buildKakaoOpenExternalUrl(window.location.href);
  };

  const handleCopy = async () => {
    const success = await copyCurrentUrl();
    setCopied(success);
    setCopyFailed(!success);
  };

  const isAndroid = platform === "android";

  return (
    <main className="consumer-kakao-escape" role="main">
      <section className="consumer-kakao-escape__card" aria-labelledby="consumer-kakao-escape-title">
        <img
          className="consumer-kakao-escape__icon"
          src="/icons/tinkerbell-consumer-180.png"
          alt="팅커벨"
          width="64"
          height="64"
        />
        <p className="consumer-kakao-escape__eyebrow">팅커벨 소비자 앱</p>
        <h1 id="consumer-kakao-escape-title">
          {isAndroid ? "외부 브라우저에서 여세요" : "Safari에서 열어 설치하세요"}
        </h1>
        <p className="consumer-kakao-escape__description">
          {isAndroid
            ? "카카오톡 외부 브라우저로 자동 전환을 시도했습니다. 이동되지 않으면 아래 버튼을 사용하세요."
            : "카카오톡 안에서는 앱 설치가 제한됩니다. Safari에서 페이지를 열어 설치 안내를 이어가세요."}
        </p>

        <div className="consumer-kakao-escape__actions">
          <button type="button" className="consumer-kakao-escape__primary" onClick={openExternal}>
            <ExternalLink size={18} aria-hidden="true" />
            {isAndroid ? "외부 브라우저로 다시 열기" : "Safari에서 열기"}
          </button>
          <button type="button" className="consumer-kakao-escape__secondary" onClick={() => void handleCopy()}>
            <Copy size={17} aria-hidden="true" />
            현재 주소 복사
          </button>
        </div>

        {isAndroid ? (
          <p className="consumer-kakao-escape__hint" role="status">
            {fallbackLanding || autoAttempted
              ? "자동으로 이동하지 않았다면 위 버튼을 누르세요. 브라우저 선택창이 나오면 Chrome 또는 삼성 인터넷을 선택하세요."
              : "Android 브라우저를 여는 중입니다."}
          </p>
        ) : (
          <div className="consumer-kakao-escape__instructions">
            <p>Safari에서 페이지가 열리지 않으면 현재 주소를 복사해 Safari 주소창에 붙여넣으세요. 카카오톡 메뉴에 다른 브라우저로 열기가 보이면 그 메뉴도 사용할 수 있습니다.</p>
            <ol>
              <li>아래에서 현재 주소를 복사합니다.</li>
              <li>Safari를 열고 주소창을 길게 눌러 붙여넣습니다.</li>
              <li>이동을 누르면 소비자 앱과 설치 안내가 열립니다.</li>
            </ol>
          </div>
        )}

        <p className="consumer-kakao-escape__copy-status" aria-live="polite">
          {copied ? "주소를 복사했습니다." : copyFailed ? "주소를 자동 복사하지 못했습니다. 주소창에서 현재 주소를 선택해 복사해 주세요." : ""}
        </p>
        {copyFailed && <code className="consumer-kakao-escape__url">{window.location.href}</code>}
      </section>
    </main>
  );
}
