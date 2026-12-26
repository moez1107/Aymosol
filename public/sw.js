/* AYMO DIGITAL — Progressive Web App Service Worker */
const SW_VERSION = "aymo-pwa-v1";
const STATIC_CACHE = `${SW_VERSION}-static`;
const PAGE_CACHE = `${SW_VERSION}-pages`;

const PRECACHE_URLS = [
  "/offline.html",
  "/manifest.webmanifest",
  "/pwa-192x192.png",
  "/pwa-512x512.png",
  "/pwa-maskable-512x512.png",
  "/apple-touch-icon.png",
  "/aymo-logo.webp",
  "/favicon.png",
];

const STATIC_EXT_RE = /\.(?:js|mjs|css|png|jpg|jpeg|webp|svg|ico|woff|woff2|ttf)$/i;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: "reload" })).catch(() => undefined),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("aymo-pwa-") && k !== STATIC_CACHE && k !== PAGE_CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
  if (event.data && event.data.type === "CLEAR_CACHE") {
    event.waitUntil(
      caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))),
    );
  }
});

function shouldBypassCache(request, url) {
  if (request.method !== "GET") return true;
  if (url.protocol !== "http:" && url.protocol !== "https:") return true;
  // Never cache cross-origin authenticated calls or analytics beacons
  if (url.origin !== self.location.origin) {
    const isGoogleFonts =
      url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
    return !isGoogleFonts;
  }
  // Never cache private API endpoints, cron routes, or auth callbacks
  if (url.pathname.startsWith("/api/")) return true;
  if (request.headers.get("authorization")) return true;
  if (url.pathname.startsWith("/.well-known/")) return true;
  return false;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (shouldBypassCache(request, url)) return;

  // 1. HTML Navigation requests (public pages + portal app shells): NetworkFirst -> cached page -> offline.html
  if (request.mode === "navigate" || (request.headers.get("accept") || "").includes("text/html")) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === "basic") {
            const copy = response.clone();
            caches
              .open(PAGE_CACHE)
              .then((cache) => cache.put(request, copy))
              .catch(() => undefined);
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          const offlineFallback = await caches.match("/offline.html");
          return offlineFallback || new Response("Offline", { status: 503 });
        }),
    );
    return;
  }

  // 2. Static assets & Google Fonts: CacheFirst with background refresh for same-origin unhashed images
  const isFont = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if (
    isFont ||
    url.pathname.startsWith("/assets/") ||
    url.pathname.startsWith("/portfolio/") ||
    STATIC_EXT_RE.test(url.pathname)
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) {
          // Refresh non-hashed assets in background
          if (!isFont && !url.pathname.startsWith("/assets/")) {
            fetch(request)
              .then((resp) => {
                if (resp && resp.ok) {
                  caches
                    .open(STATIC_CACHE)
                    .then((cache) => cache.put(request, resp))
                    .catch(() => undefined);
                }
              })
              .catch(() => undefined);
          }
          return cached;
        }
        return fetch(request)
          .then((response) => {
            if (response && (response.ok || response.type === "opaque")) {
              const copy = response.clone();
              caches
                .open(STATIC_CACHE)
                .then((cache) => cache.put(request, copy))
                .catch(() => undefined);
            }
            return response;
          })
          .catch(() => new Response("", { status: 504 }));
      }),
    );
  }
});

// Web Push event handler — displays native mobile lock-screen & desktop notifications
self.addEventListener("push", (event) => {
  let payload = {
    title: "Aymo Digital",
    body: "You have a new update.",
    url: "/",
    tag: "aymo-alert",
    requireInteraction: false,
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      if (parsed && typeof parsed === "object") {
        payload = {
          title: typeof parsed.title === "string" && parsed.title ? parsed.title : payload.title,
          body: typeof parsed.body === "string" && parsed.body ? parsed.body : payload.body,
          url:
            typeof parsed.url === "string" && parsed.url.startsWith("/") && !parsed.url.startsWith("//")
              ? parsed.url
              : "/",
          tag: typeof parsed.tag === "string" && parsed.tag ? parsed.tag : payload.tag,
          requireInteraction: Boolean(parsed.requireInteraction),
        };
      }
    } catch {
      const text = event.data.text();
      if (text) payload.body = text.slice(0, 220);
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/pwa-192x192.png",
      badge: "/pwa-192x192.png",
      tag: payload.tag,
      renotify: true,
      requireInteraction: payload.requireInteraction,
      vibrate: [120, 60, 120],
      data: { url: payload.url },
    }),
  );
});

// Notification click handler so portal push/system notifications open the target URL cleanly
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client && client.url.includes(self.location.origin)) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    }),
  );
});
