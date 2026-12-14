export interface BeforeInstallPromptEventLike extends Event {
  prompt: () => Promise<void> | void;
  userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform?: string;
  }>;
}

export type PwaInstallOutcome = "accepted" | "dismissed" | "unavailable";
type PwaInstallListener = () => void;
type PwaStorage = Pick<Storage, "getItem" | "setItem">;

export const PWA_INSTALL_DISMISSED_AT_KEY = "tinkerbell_pwa_install_dismissed_at_v2";
export const PWA_INSTALLED_KEY = "pwa_installed";
export const PWA_INSTALL_REPROMPT_MS = 10 * 60 * 1000;
const LEGACY_PWA_INSTALL_ACCEPTED_KEY = "tinkerbell_pwa_install_accepted_v1";

let deferredInstallPrompt: BeforeInstallPromptEventLike | null = null;
let installedByEvent = false;
const listeners = new Set<PwaInstallListener>();

function getBrowserStorage(): PwaStorage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function readStorageValue(storage: PwaStorage | null | undefined, key: string) {
  if (!storage) return null;
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorageValue(storage: PwaStorage | null | undefined, key: string, value: string) {
  if (!storage) return;
  try {
    storage.setItem(key, value);
  } catch {
    // The install prompt remains usable when browser storage is unavailable.
  }
}

function persistPwaInstalled(storage = getBrowserStorage()) {
  writeStorageValue(storage, PWA_INSTALLED_KEY, "true");
  writeStorageValue(storage, LEGACY_PWA_INSTALL_ACCEPTED_KEY, "1");
}

function notifyPwaInstallListeners() {
  for (const listener of listeners) listener();
}

export function getPwaInstallCooldownRemaining(now = Date.now(), storage = getBrowserStorage()) {
  const stored = readStorageValue(storage, PWA_INSTALL_DISMISSED_AT_KEY);
  if (!stored) return 0;

  const dismissedAt = Number(stored);
  if (!Number.isFinite(dismissedAt) || dismissedAt <= 0) return 0;
  return Math.max(0, PWA_INSTALL_REPROMPT_MS - Math.max(0, now - dismissedAt));
}

export function isPwaInstallDismissed(now = Date.now(), storage = getBrowserStorage()) {
  return getPwaInstallCooldownRemaining(now, storage) > 0;
}

export function dismissPwaInstallBanner(now = Date.now(), storage = getBrowserStorage()) {
  writeStorageValue(storage, PWA_INSTALL_DISMISSED_AT_KEY, String(now));
}

export function isPwaInstalled(storage = getBrowserStorage()) {
  if (
    installedByEvent
    || readStorageValue(storage, PWA_INSTALLED_KEY) === "true"
    || readStorageValue(storage, LEGACY_PWA_INSTALL_ACCEPTED_KEY) === "1"
  ) {
    return true;
  }

  if (typeof window === "undefined") return false;
  const standaloneDisplay = typeof window.matchMedia === "function"
    && window.matchMedia("(display-mode: standalone)").matches;
  const navigatorWithStandalone = typeof navigator === "undefined"
    ? null
    : navigator as Navigator & { standalone?: boolean };
  const iosStandalone = navigatorWithStandalone?.standalone === true;
  if (!standaloneDisplay && !iosStandalone) return false;

  persistPwaInstalled(storage);
  return true;
}

export function getPwaInstallState() {
  return {
    promptAvailable: deferredInstallPrompt !== null,
    installed: isPwaInstalled(),
  };
}

export function subscribePwaInstallState(listener: PwaInstallListener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function captureBeforeInstallPrompt(event: BeforeInstallPromptEventLike) {
  event.preventDefault();
  if (isPwaInstalled()) {
    deferredInstallPrompt = null;
    notifyPwaInstallListeners();
    return;
  }
  deferredInstallPrompt = event;
  notifyPwaInstallListeners();
}

export function markPwaAppInstalled(storage = getBrowserStorage()) {
  deferredInstallPrompt = null;
  installedByEvent = true;
  persistPwaInstalled(storage);
  notifyPwaInstallListeners();
}

export async function promptPwaInstall(storage = getBrowserStorage()): Promise<PwaInstallOutcome> {
  const promptEvent = deferredInstallPrompt;
  if (!promptEvent) return "unavailable";

  deferredInstallPrompt = null;
  notifyPwaInstallListeners();

  await promptEvent.prompt();
  const { outcome } = await promptEvent.userChoice;
  if (outcome === "accepted") markPwaAppInstalled(storage);
  else notifyPwaInstallListeners();
  return outcome;
}

export function initializePwaInstallListeners(target: Window = window) {
  const handleBeforeInstallPrompt = (event: Event) => {
    captureBeforeInstallPrompt(event as BeforeInstallPromptEventLike);
  };
  const handleAppInstalled = () => markPwaAppInstalled();
  const displayModeQuery = typeof target.matchMedia === "function"
    ? target.matchMedia("(display-mode: standalone)")
    : null;
  const handleDisplayModeChange = () => {
    if (displayModeQuery?.matches) markPwaAppInstalled();
    else notifyPwaInstallListeners();
  };

  target.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
  target.addEventListener("appinstalled", handleAppInstalled);
  if (displayModeQuery?.matches) markPwaAppInstalled();
  if (displayModeQuery?.addEventListener) {
    displayModeQuery.addEventListener("change", handleDisplayModeChange);
  } else if (displayModeQuery?.addListener) {
    displayModeQuery.addListener(handleDisplayModeChange);
  }

  return () => {
    target.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    target.removeEventListener("appinstalled", handleAppInstalled);
    if (displayModeQuery?.removeEventListener) {
      displayModeQuery.removeEventListener("change", handleDisplayModeChange);
    } else if (displayModeQuery?.removeListener) {
      displayModeQuery.removeListener(handleDisplayModeChange);
    }
  };
}

export function resetPwaInstallStateForTests() {
  deferredInstallPrompt = null;
  installedByEvent = false;
  listeners.clear();
}
