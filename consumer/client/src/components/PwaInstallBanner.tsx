import { Share2, X } from "lucide-react";
import { useEffect, useState } from "react";
import {
  dismissPwaInstallBanner,
  getPwaInstallCooldownRemaining,
  getPwaInstallState,
  isPwaInstallDismissed,
  promptPwaInstall,
  subscribePwaInstallState,
} from "@/lib/pwa-install";
import {
  getManualPwaInstallInstructions,
  isIosSafariBrowser,
  restoreKakaoExternalLandingUrl,
} from "@/lib/kakao-inapp-browser";

const INSTALL_BANNER_DELAY_MS = 2500;

export function PwaInstallBanner() {
  const [installState, setInstallState] = useState(getPwaInstallState);
  const [delayElapsed, setDelayElapsed] = useState(false);
  const [dismissed, setDismissed] = useState(() => isPwaInstallDismissed());
  const [isPrompting, setIsPrompting] = useState(false);
  const [showManualInstructions, setShowManualInstructions] = useState(false);
  const isIosSafari = typeof navigator !== "undefined"
    && isIosSafariBrowser(navigator.userAgent, navigator.maxTouchPoints ?? 0);

  useEffect(() => {
    const unsubscribe = subscribePwaInstallState(() => {
      const nextState = getPwaInstallState();
      setInstallState(nextState);
      if (nextState.installed) {
        setDismissed(true);
        setShowManualInstructions(false);
      }
    });
    const nextState = getPwaInstallState();
    setInstallState(nextState);
    if (nextState.installed) setDismissed(true);
    return unsubscribe;
  }, []);

  useEffect(() => {
    const restoredLocation = restoreKakaoExternalLandingUrl(window.location.href);
    if (restoredLocation) window.history.replaceState(window.history.state, "", restoredLocation);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setDelayElapsed(true), INSTALL_BANNER_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const refreshInstallState = () => {
      const nextState = getPwaInstallState();
      setInstallState(nextState);
      setDismissed(nextState.installed || isPwaInstallDismissed());
      if (nextState.installed) setShowManualInstructions(false);
    };
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") refreshInstallState();
    };

    window.addEventListener("pageshow", refreshInstallState);
    window.addEventListener("popstate", refreshInstallState);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    refreshInstallState();

    return () => {
      window.removeEventListener("pageshow", refreshInstallState);
      window.removeEventListener("popstate", refreshInstallState);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, []);

  useEffect(() => {
    if (installState.installed || !dismissed) return;
    const remaining = getPwaInstallCooldownRemaining();
    if (remaining <= 0) {
      setDismissed(false);
      return;
    }

    const timer = window.setTimeout(() => {
      const nextState = getPwaInstallState();
      setInstallState(nextState);
      setDismissed(nextState.installed || isPwaInstallDismissed());
    }, remaining);
    return () => window.clearTimeout(timer);
  }, [dismissed, installState.installed]);

  const shouldShow = delayElapsed && !installState.installed && !dismissed;

  useEffect(() => {
    if (!shouldShow || !isIosSafari) return;
    setShowManualInstructions(true);
  }, [isIosSafari, shouldShow]);

  const closeBanner = () => {
    dismissPwaInstallBanner();
    setDismissed(true);
    setShowManualInstructions(false);
  };

  const handleInstall = async () => {
    if (isPrompting) return;
    if (!installState.promptAvailable) {
      setShowManualInstructions(true);
      return;
    }

    setIsPrompting(true);
    try {
      const outcome = await promptPwaInstall();
      if (outcome === "dismissed" || outcome === "unavailable") {
        setShowManualInstructions(true);
      } else {
        setShowManualInstructions(false);
      }
    } catch {
      setShowManualInstructions(true);
    } finally {
      const nextState = getPwaInstallState();
      setInstallState(nextState);
      if (nextState.installed) setDismissed(true);
      setIsPrompting(false);
    }
  };

  if (!shouldShow) return null;

  return (
    <>
      <section
        className="consumer-pwa-install-banner"
        role="region"
        aria-label="팅커벨 앱 설치 안내"
      >
        <img
          className="consumer-pwa-install-banner__icon"
          src="/icons/tinkerbell-consumer-180.png"
          alt=""
          aria-hidden="true"
        />
        <p className="consumer-pwa-install-banner__message">
          홈 화면에 추가하고 편하게 쿠폰 받기
        </p>
        <button
          type="button"
          className="consumer-pwa-install-banner__close"
          aria-label="닫기"
          onClick={closeBanner}
        >
          <X size={18} aria-hidden="true" />
        </button>
        <div className="consumer-pwa-install-banner__actions">
          <button
            type="button"
            className="consumer-pwa-install-banner__install"
            disabled={isPrompting}
            onClick={() => void handleInstall()}
          >
            {installState.promptAvailable
              ? isPrompting ? "설치 창 여는 중" : "바로 설치하기"
              : "설치 방법 보기"}
          </button>
        </div>
        {showManualInstructions && !isIosSafari && (
          <p className="consumer-pwa-install-banner__instructions" role="status">
            {getManualPwaInstallInstructions(navigator.userAgent)}
          </p>
        )}
      </section>

      {showManualInstructions && isIosSafari && (
        <div className="consumer-pwa-ios-sheet" role="presentation">
          <button
            type="button"
            className="consumer-pwa-ios-sheet__backdrop"
            aria-label="설치 안내 닫기"
            onClick={closeBanner}
          />
          <section
            className="consumer-pwa-ios-sheet__panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="consumer-pwa-ios-sheet-title"
          >
            <div className="consumer-pwa-ios-sheet__handle" aria-hidden="true" />
            <header className="consumer-pwa-ios-sheet__header">
              <div className="consumer-pwa-ios-sheet__heading">
                <img src="/icons/tinkerbell-consumer-180.png" alt="" aria-hidden="true" />
                <div>
                  <p>팅커벨 앱 설치</p>
                  <h2 id="consumer-pwa-ios-sheet-title">홈 화면에 추가하고 편하게 쿠폰 받기</h2>
                </div>
              </div>
              <button type="button" aria-label="닫기" onClick={closeBanner}>
                <X size={20} aria-hidden="true" />
              </button>
            </header>
            <p className="consumer-pwa-ios-sheet__intro">
              Safari 하단의 공유 메뉴에서 홈 화면에 추가할 수 있습니다.
            </p>
            <ol className="consumer-pwa-ios-sheet__steps">
              <li><span>1</span><Share2 size={18} aria-hidden="true" /> 공유 버튼을 누릅니다.</li>
              <li><span>2</span>메뉴에서 홈 화면에 추가를 선택합니다.</li>
              <li><span>3</span>추가를 누르면 팅커벨 아이콘이 홈 화면에 생깁니다.</li>
            </ol>
            <button className="consumer-pwa-ios-sheet__done" type="button" onClick={closeBanner}>
              확인
            </button>
          </section>
        </div>
      )}
    </>
  );
}
