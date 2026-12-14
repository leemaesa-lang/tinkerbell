const CACHE_PREFIX = "tinkerbell-consumer-pwa-";
const CACHE_NAME = `${CACHE_PREFIX}v1`;
const CORE_ASSETS = [
  "/",
  "/manifest.webmanifest",
  "/favicon.ico",
  "/icons/tinkerbell-consumer-32.png",
  "/icons/tinkerbell-consumer-180.png",
  "/icons/tinkerbell-consumer-192.png",
  "/icons/tinkerbell-consumer-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(CORE_ASSETS.map(async (path) => {
      try {
        const response = await fetch(path, { cache: "reload" });
        if (response.ok) await cache.put(path, response);
      } catch {
        // 네트워크가 없는 첫 실행에서는 설치를 막지 않습니다.
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/api" || url.pathname.startsWith("/api/") || url.pathname.startsWith("/__")) return;

  const isAppShell = request.mode === "navigate";
  const isStaticAsset = url.pathname.startsWith("/assets/")
    || url.pathname.startsWith("/icons/")
    || url.pathname === "/manifest.webmanifest"
    || url.pathname === "/favicon.ico";
  if (!isAppShell && !isStaticAsset) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (response.ok && response.type === "basic") {
        const cacheKey = isAppShell ? "/" : request;
        await cache.put(cacheKey, response.clone());
      }
      return response;
    } catch {
      const cacheKey = isAppShell ? "/" : request;
      return (await cache.match(cacheKey)) ?? Response.error();
    }
  })());
});
