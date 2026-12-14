import { afterEach, describe, expect, it, vi } from "vitest";
import {
  captureBeforeInstallPrompt,
  dismissPwaInstallBanner,
  getPwaInstallCooldownRemaining,
  getPwaInstallState,
  initializePwaInstallListeners,
  isPwaInstallDismissed,
  isPwaInstalled,
  markPwaAppInstalled,
  promptPwaInstall,
  PWA_INSTALL_DISMISSED_AT_KEY,
  PWA_INSTALL_REPROMPT_MS,
  PWA_INSTALLED_KEY,
  resetPwaInstallStateForTests,
  subscribePwaInstallState,
  type BeforeInstallPromptEventLike,
} from "./pwa-install";

function makePromptEvent(outcome: "accepted" | "dismissed" = "accepted") {
  const event = new Event("beforeinstallprompt", { cancelable: true });
  const prompt = vi.fn().mockResolvedValue(undefined);
  Object.assign(event, {
    prompt,
    userChoice: Promise.resolve({ outcome, platform: "web" }),
  });
  return { event: event as BeforeInstallPromptEventLike, prompt };
}

function makeMemoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  };
}

afterEach(() => {
  resetPwaInstallStateForTests();
  vi.unstubAllGlobals();
  try {
    window.localStorage.clear();
  } catch {
    // Some test runtimes do not expose browser storage.
  }
});

describe("Consumer PWA install prompt", () => {
  it("prevents the default prompt, then opens the stored prompt from the install action", async () => {
    const storage = makeMemoryStorage();
    const { event, prompt } = makePromptEvent();
    const onChange = vi.fn();
    const unsubscribe = subscribePwaInstallState(onChange);

    captureBeforeInstallPrompt(event);

    expect(event.defaultPrevented).toBe(true);
    expect(getPwaInstallState().promptAvailable).toBe(true);
    expect(onChange).toHaveBeenCalledOnce();
    await expect(promptPwaInstall(storage)).resolves.toBe("accepted");
    expect(prompt).toHaveBeenCalledOnce();
    expect(storage.getItem(PWA_INSTALLED_KEY)).toBe("true");
    expect(isPwaInstalled(storage)).toBe(true);
    expect(getPwaInstallState()).toMatchObject({ promptAvailable: false, installed: true });
    unsubscribe();
  });

  it("consumes a dismissed prompt without marking the app installed", async () => {
    const storage = makeMemoryStorage();
    const { event, prompt } = makePromptEvent("dismissed");
    captureBeforeInstallPrompt(event);

    await expect(promptPwaInstall(storage)).resolves.toBe("dismissed");
    expect(prompt).toHaveBeenCalledOnce();
    expect(storage.getItem(PWA_INSTALLED_KEY)).toBeNull();
    expect(getPwaInstallState().promptAvailable).toBe(false);
  });

  it("returns unavailable when the browser has not offered an install prompt", async () => {
    await expect(promptPwaInstall()).resolves.toBe("unavailable");
  });

  it("captures browser installation events before the app needs the banner state", () => {
    const target = new EventTarget() as Window;
    const cleanup = initializePwaInstallListeners(target);
    const { event } = makePromptEvent();

    target.dispatchEvent(event);
    expect(getPwaInstallState().promptAvailable).toBe(true);

    target.dispatchEvent(new Event("appinstalled"));
    expect(getPwaInstallState()).toMatchObject({ promptAvailable: false, installed: true });
    cleanup();
  });

  it("persists permanent install state after appinstalled", () => {
    const storage = makeMemoryStorage();
    const { event } = makePromptEvent();
    captureBeforeInstallPrompt(event);
    markPwaAppInstalled(storage);

    expect(getPwaInstallState()).toMatchObject({ promptAvailable: false, installed: true });
    expect(storage.getItem(PWA_INSTALLED_KEY)).toBe("true");
    expect(isPwaInstalled(storage)).toBe(true);
  });

  it("blocks banners when pwa_installed is already true", () => {
    const storage = makeMemoryStorage();
    storage.setItem(PWA_INSTALLED_KEY, "true");
    expect(isPwaInstalled(storage)).toBe(true);
  });

  it("persists standalone display-mode and iOS navigator.standalone detection", () => {
    const displayStorage = makeMemoryStorage();
    vi.stubGlobal("window", { matchMedia: vi.fn().mockReturnValue({ matches: true }) });
    vi.stubGlobal("navigator", { standalone: false });

    expect(isPwaInstalled(displayStorage)).toBe(true);
    expect(displayStorage.getItem(PWA_INSTALLED_KEY)).toBe("true");

    const iosStorage = makeMemoryStorage();
    vi.stubGlobal("window", { matchMedia: vi.fn().mockReturnValue({ matches: false }) });
    vi.stubGlobal("navigator", { standalone: true });

    expect(isPwaInstalled(iosStorage)).toBe(true);
    expect(iosStorage.getItem(PWA_INSTALLED_KEY)).toBe("true");
  });

  it("hides the banner for exactly 600 seconds after X dismissal", () => {
    const storage = makeMemoryStorage();
    const dismissedAt = 1_800_000_000_000;

    dismissPwaInstallBanner(dismissedAt, storage);

    expect(storage.getItem(PWA_INSTALL_DISMISSED_AT_KEY)).toBe(String(dismissedAt));
    expect(isPwaInstallDismissed(dismissedAt + PWA_INSTALL_REPROMPT_MS - 1, storage)).toBe(true);
    expect(getPwaInstallCooldownRemaining(dismissedAt + PWA_INSTALL_REPROMPT_MS - 1, storage)).toBe(1);
    expect(isPwaInstallDismissed(dismissedAt + PWA_INSTALL_REPROMPT_MS, storage)).toBe(false);
    expect(getPwaInstallCooldownRemaining(dismissedAt + PWA_INSTALL_REPROMPT_MS, storage)).toBe(0);
  });

  it("ignores beforeinstallprompt when pwa_installed was stored before render", () => {
    const storage = makeMemoryStorage();
    storage.setItem(PWA_INSTALLED_KEY, "true");
    vi.stubGlobal("window", {
      localStorage: storage,
      matchMedia: vi.fn().mockReturnValue({ matches: false }),
    });
    vi.stubGlobal("navigator", { standalone: false });
    const { event } = makePromptEvent();

    captureBeforeInstallPrompt(event);

    expect(event.defaultPrevented).toBe(true);
    expect(getPwaInstallState()).toMatchObject({ promptAvailable: false, installed: true });
  });

  it("persists installed state when display mode changes to standalone", () => {
    const storage = makeMemoryStorage();
    let matches = false;
    const displayMode = new EventTarget() as MediaQueryList;
    Object.defineProperty(displayMode, "matches", { get: () => matches });
    const target = new EventTarget() as Window;
    Object.defineProperty(target, "matchMedia", { value: vi.fn(() => displayMode) });
    vi.stubGlobal("window", {
      localStorage: storage,
      matchMedia: vi.fn(() => displayMode),
    });
    vi.stubGlobal("navigator", { standalone: false });
    const cleanup = initializePwaInstallListeners(target);

    matches = true;
    displayMode.dispatchEvent(new Event("change"));

    expect(storage.getItem(PWA_INSTALLED_KEY)).toBe("true");
    expect(getPwaInstallState().installed).toBe(true);
    cleanup();
  });
});
