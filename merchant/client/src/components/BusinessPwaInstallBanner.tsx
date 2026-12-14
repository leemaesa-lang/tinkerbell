import { useEffect, useState } from "react";
import { Share2, X } from "lucide-react";
import "./BusinessPwaInstallBanner.css";

interface InstallPromptChoice {
  outcome: "accepted" | "dismissed";
  platform: string;
}

interface DeferredInstallPrompt extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<InstallPromptChoice>;
  prompt(): Promise<void>;
}

const INSTALLED_STORAGE_KEY = "business_pwa_installed";
const BANNER_DELAY_MS = 2500;

function isStandaloneMode(): boolean {
  const iosNavigator = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || iosNavigator.standalone === true;
}

function isMobileDevice(): boolean {
  return window.matchMedia("(max-width: 768px)").matches
    || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

function isIosDevice(): boolean {
  return /iPhone|iPad|iPod/i.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function wasInstalled(): boolean {
  try {
    return window.localStorage.getItem(INSTALLED_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export default function BusinessPwaInstallBanner() {
  const [visible, setVisible] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<DeferredInstallPrompt | null>(null);
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (!isMobileDevice() || isStandaloneMode() || wasInstalled()) return;

    setIsIos(isIosDevice());
    const timer = window.setTimeout(() => setVisible(true), BANNER_DELAY_MS);

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as DeferredInstallPrompt);
    };
    const handleAppInstalled = () => {
      try {
        window.localStorage.setItem(INSTALLED_STORAGE_KEY, "true");
      } catch {
        // Installation state still stays suppressed for this mounted session.
      }
      setVisible(false);
      setInstructionsOpen(false);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  useEffect(() => {
    if (!instructionsOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setInstructionsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [instructionsOpen]);

  const markInstalled = () => {
    try {
      window.localStorage.setItem(INSTALLED_STORAGE_KEY, "true");
    } catch {
      // Standalone-mode detection remains the fallback when storage is unavailable.
    }
    setVisible(false);
    setInstructionsOpen(false);
    setDeferredPrompt(null);
  };

  const handleInstallClick = async () => {
    if (isIos || !deferredPrompt) {
      setInstructionsOpen(true);
      return;
    }

    setInstalling(true);
    try {
      const prompt = deferredPrompt;
      setDeferredPrompt(null);
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === "accepted") markInstalled();
    } catch {
      setInstructionsOpen(true);
    } finally {
      setInstalling(false);
    }
  };

  if (!visible) return null;

  return (
    <>
      <aside className="business-pwa-banner" aria-label="팅커벨 사장님 홈 화면 설치 안내">
        <img className="business-pwa-banner-icon" src="/icons/icon-192.png" alt="" />
        <div className="business-pwa-banner-copy">
          <strong>팅커벨 사장님</strong>
          <p>홈 화면에 추가하고 할인 쿠폰을 빠르게 관리하세요</p>
        </div>
        <button
          type="button"
          className="business-pwa-banner-action"
          onClick={() => void handleInstallClick()}
          disabled={installing}
        >
          {installing ? "여는 중" : "바로가기 추가"}
        </button>
        <button
          type="button"
          className="business-pwa-banner-close"
          aria-label="설치 안내 닫기"
          onClick={() => setVisible(false)}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </aside>

      {instructionsOpen ? (
        <div
          className="business-pwa-sheet-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.currentTarget === event.target) setInstructionsOpen(false);
          }}
        >
          <section className="business-pwa-sheet" role="dialog" aria-modal="true" aria-labelledby="business-pwa-sheet-title">
            <div className="business-pwa-sheet-heading">
              <span className="business-pwa-sheet-icon"><Share2 size={19} aria-hidden="true" /></span>
              <div>
                <h2 id="business-pwa-sheet-title">홈 화면에 추가하는 방법</h2>
                <p>팅커벨 사장님을 홈 화면에서 바로 여세요.</p>
              </div>
              <button type="button" className="business-pwa-sheet-close" aria-label="안내 닫기" onClick={() => setInstructionsOpen(false)}>
                <X size={19} aria-hidden="true" />
              </button>
            </div>
            <ol className="business-pwa-steps">
              {isIos ? (
                <>
                  <li><span>1</span><p>Safari 화면 아래의 공유 버튼을 누르세요.</p></li>
                  <li><span>2</span><p>메뉴에서 <strong>홈 화면에 추가</strong>를 선택한 뒤 추가를 누르세요.</p></li>
                </>
              ) : (
                <>
                  <li><span>1</span><p>Chrome 오른쪽 위 메뉴를 여세요.</p></li>
                  <li><span>2</span><p><strong>앱 설치</strong> 또는 <strong>홈 화면에 추가</strong>를 선택하세요.</p></li>
                </>
              )}
            </ol>
            <button type="button" className="business-pwa-sheet-confirm" onClick={() => setInstructionsOpen(false)}>확인</button>
          </section>
        </div>
      ) : null}
    </>
  );
}
