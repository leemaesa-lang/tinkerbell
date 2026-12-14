import type { Wgs84Point } from "./admin-dong-location";

export async function hasGrantedBrowserGeolocationPermission(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.permissions?.query) return false;

  try {
    const status = await navigator.permissions.query({ name: "geolocation" });
    return status.state === "granted";
  } catch {
    return false;
  }
}

/**
 * Watches location only when permission is already granted and the page is visible.
 * It never requests permission and stops while the document is hidden or on cleanup.
 */
export async function watchGrantedBrowserGeolocation(
  onPosition: (point: Wgs84Point) => void,
): Promise<() => void> {
  if (typeof navigator === "undefined" || !navigator.geolocation || !navigator.permissions?.query) {
    return () => undefined;
  }

  let permissionStatus: PermissionStatus;
  try {
    permissionStatus = await navigator.permissions.query({ name: "geolocation" });
  } catch {
    return () => undefined;
  }

  let active = true;
  let watchId: number | null = null;

  const stopWatching = () => {
    if (watchId === null) return;
    navigator.geolocation.clearWatch(watchId);
    watchId = null;
  };

  const startWatching = () => {
    if (!active || watchId !== null || permissionStatus.state !== "granted") return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;

    try {
      watchId = navigator.geolocation.watchPosition(
        ({ coords }) => {
          if (!active || !Number.isFinite(coords.latitude) || !Number.isFinite(coords.longitude)) return;
          onPosition({ latitude: coords.latitude, longitude: coords.longitude });
        },
        (error) => {
          if (error.code === 1) stopWatching();
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 15_000 },
      );
    } catch {
      watchId = null;
    }
  };

  const refreshVisibility = () => {
    if (typeof document !== "undefined" && document.visibilityState === "hidden") stopWatching();
    else startWatching();
  };
  const refreshPermission = () => {
    if (permissionStatus.state === "granted") startWatching();
    else stopWatching();
  };

  permissionStatus.addEventListener("change", refreshPermission);
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", refreshVisibility);
  if (typeof window !== "undefined") window.addEventListener("focus", refreshVisibility);
  startWatching();

  return () => {
    active = false;
    permissionStatus.removeEventListener("change", refreshPermission);
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", refreshVisibility);
    if (typeof window !== "undefined") window.removeEventListener("focus", refreshVisibility);
    stopWatching();
  };
}
