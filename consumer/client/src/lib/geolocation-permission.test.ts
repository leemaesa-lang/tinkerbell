import { afterEach, describe, expect, it, vi } from "vitest";
import { hasGrantedBrowserGeolocationPermission, watchGrantedBrowserGeolocation } from "./geolocation-permission";

type PermissionMock = PermissionStatus & { change: (next?: PermissionState) => void };

function installBrowserMocks(permissionState: PermissionState, visibilityState: DocumentVisibilityState = "visible") {
  let currentPermissionState = permissionState;
  let lastSuccess: PositionCallback | undefined;
  const permissionListeners = new Set<() => void>();
  const visibilityListeners = new Set<() => void>();
  const focusListeners = new Set<() => void>();
  const permission = {
    get state() { return currentPermissionState; },
    onchange: null,
    addEventListener: vi.fn((_type: string, listener: EventListenerOrEventListenerObject) => {
      permissionListeners.add(listener as () => void);
    }),
    removeEventListener: vi.fn((_type: string, listener: EventListenerOrEventListenerObject) => {
      permissionListeners.delete(listener as () => void);
    }),
    change: (next?: PermissionState) => {
      if (next) currentPermissionState = next;
      permissionListeners.forEach((listener) => listener());
    },
  } as unknown as PermissionMock;
  const watchPosition = vi.fn((success: PositionCallback) => {
    lastSuccess = success;
    return 42;
  });
  const clearWatch = vi.fn();
  const documentMock = {
    visibilityState,
    addEventListener: vi.fn((_type: string, listener: EventListenerOrEventListenerObject) => {
      visibilityListeners.add(listener as () => void);
    }),
    removeEventListener: vi.fn((_type: string, listener: EventListenerOrEventListenerObject) => {
      visibilityListeners.delete(listener as () => void);
    }),
    changeVisibility: (next: DocumentVisibilityState) => {
      documentMock.visibilityState = next;
      visibilityListeners.forEach((listener) => listener());
    },
  };
  const windowMock = {
    addEventListener: vi.fn((_type: string, listener: EventListenerOrEventListenerObject) => {
      focusListeners.add(listener as () => void);
    }),
    removeEventListener: vi.fn((_type: string, listener: EventListenerOrEventListenerObject) => {
      focusListeners.delete(listener as () => void);
    }),
    focus: () => focusListeners.forEach((listener) => listener()),
  };

  vi.stubGlobal("navigator", {
    permissions: { query: vi.fn().mockResolvedValue(permission) },
    geolocation: { watchPosition, clearWatch },
  });
  vi.stubGlobal("document", documentMock);
  vi.stubGlobal("window", windowMock);
  return { permission, watchPosition, clearWatch, documentMock, getLastSuccess: () => lastSuccess };
}

afterEach(() => vi.unstubAllGlobals());

describe("browser geolocation permission and foreground watcher", () => {
  it.each(["granted", "prompt", "denied"] as const)("returns true only when permission is already %s", async (state) => {
    vi.stubGlobal("navigator", {
      permissions: { query: vi.fn().mockResolvedValue({ state }) },
    });
    expect(await hasGrantedBrowserGeolocationPermission()).toBe(state === "granted");
  });

  it("returns false when the Permissions API is unavailable or throws", async () => {
    vi.stubGlobal("navigator", {});
    expect(await hasGrantedBrowserGeolocationPermission()).toBe(false);
    vi.stubGlobal("navigator", {
      permissions: { query: vi.fn().mockRejectedValue(new Error("unsupported")) },
    });
    expect(await hasGrantedBrowserGeolocationPermission()).toBe(false);
  });

  it.each(["prompt", "denied"] as const)("does not start a watch or request a position when permission is %s", async (state) => {
    const { watchPosition } = installBrowserMocks(state);
    const cleanup = await watchGrantedBrowserGeolocation(vi.fn());
    expect(watchPosition).not.toHaveBeenCalled();
    cleanup();
  });

  it("starts automatically when permission changes to granted and stops when revoked", async () => {
    const { permission, watchPosition, clearWatch } = installBrowserMocks("prompt");
    const cleanup = await watchGrantedBrowserGeolocation(vi.fn());
    expect(watchPosition).not.toHaveBeenCalled();

    permission.change("granted");
    expect(watchPosition).toHaveBeenCalledTimes(1);
    permission.change("denied");
    expect(clearWatch).toHaveBeenCalledWith(42);
    permission.change("granted");
    expect(watchPosition).toHaveBeenCalledTimes(2);

    cleanup();
    expect(clearWatch).toHaveBeenCalledTimes(2);
  });

  it("streams fresh positions only while visible and clears the watcher when hidden or cleaned up", async () => {
    const { watchPosition, clearWatch, documentMock, getLastSuccess } = installBrowserMocks("granted");
    const onPosition = vi.fn();
    const cleanup = await watchGrantedBrowserGeolocation(onPosition);
    expect(watchPosition).toHaveBeenCalledTimes(1);
    expect(watchPosition).toHaveBeenCalledWith(expect.any(Function), expect.any(Function), {
      enableHighAccuracy: true,
      maximumAge: 0,
      timeout: 15_000,
    });

    getLastSuccess()?.({ coords: { latitude: 37.4, longitude: 126.9 } } as GeolocationPosition);
    expect(onPosition).toHaveBeenCalledWith({ latitude: 37.4, longitude: 126.9 });

    documentMock.changeVisibility("hidden");
    expect(clearWatch).toHaveBeenCalledWith(42);
    documentMock.changeVisibility("visible");
    expect(watchPosition).toHaveBeenCalledTimes(2);
    cleanup();
    expect(clearWatch).toHaveBeenCalledTimes(2);
  });

  it("does not start on a hidden page until it becomes visible", async () => {
    const { watchPosition, documentMock } = installBrowserMocks("granted", "hidden");
    const cleanup = await watchGrantedBrowserGeolocation(vi.fn());
    expect(watchPosition).not.toHaveBeenCalled();
    documentMock.changeVisibility("visible");
    expect(watchPosition).toHaveBeenCalledTimes(1);
    cleanup();
  });
});
