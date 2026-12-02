const CACHE_NAME = "kaamigo-v2";
const OFFLINE_URL = "/offline.html";

const PRECACHE_ASSETS = [
  OFFLINE_URL,
  "/manifest.json",
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/icons/icon-maskable-512x512.png",
  "/icons/apple-touch-icon.png",
];

const BYPASS_HOST_PATTERNS = [
  "firebaseio.com",
  "googleapis.com",
  "gstatic.com",
  "firebaseapp.com",
  "razorpay.com",
  "accounts.google.com",
];

function shouldBypassRequest(request) {
  if (request.method !== "GET") return true;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return true;
  }

  // Strictly bypass cross-origin APIs (Firebase Auth/Firestore, Razorpay, Google Auth, etc.)
  if (url.origin !== self.location.origin) {
    return true;
  }

  const host = url.hostname.toLowerCase();
  if (BYPASS_HOST_PATTERNS.some((pattern) => host.includes(pattern))) {
    return true;
  }

  const path = url.pathname;
  if (
    path.startsWith("/api/") ||
    path.startsWith("/__/auth/") ||
    path.startsWith("/__/") ||
    path === "/sw.js" ||
    path.startsWith("/_next/") ||
    path.includes("hot-update")
  ) {
    return true;
  }

  // Never intercept Next.js App Router RSC payload requests
  if (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) {
    return true;
  }

  return false;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.all(
          PRECACHE_ASSETS.map((asset) =>
            cache.add(asset).catch(() => undefined)
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames.map((name) => {
            if (name !== CACHE_NAME) {
              return caches.delete(name);
            }
            return Promise.resolve(false);
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (shouldBypassRequest(request)) {
    return;
  }

  // Network-First for page navigations so Vercel deployments always serve fresh pages
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cachedOffline = await caches.match(OFFLINE_URL);
        return (
          cachedOffline ||
          new Response(
            "<!doctype html><html><body><h1>You're Offline</h1><p>Check your internet connection and retry.</p><button onclick='location.reload()'>Retry</button></body></html>",
            { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
          )
        );
      })
    );
    return;
  }

  // Stale-While-Revalidate for safe same-origin static assets (images, fonts, icons)
  const isStaticAsset =
    request.destination === "image" ||
    request.destination === "font" ||
    request.destination === "style" ||
    new URL(request.url).pathname.startsWith("/icons/") ||
    new URL(request.url).pathname.startsWith("/images/");

  if (isStaticAsset) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && response.status === 200 && response.type === "basic") {
              cache.put(request, response.clone()).catch(() => {});
            }
            return response;
          })
          .catch(() => cached);

        return cached || networkPromise;
      })
    );
  }
});
