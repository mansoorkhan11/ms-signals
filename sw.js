// MS Signals service worker — v3 (force fresh HTML, only cache icons)
const CACHE = "ms-signals-v3";
const SHELL = ["./icons/icon-192.png", "./icons/icon-512.png", "./manifest.webmanifest"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // API calls always network (never cache prices)
  if (url.hostname.includes("coinbase.com") || url.hostname.includes("coingecko.com")) {
    return;
  }
  // HTML: ALWAYS network (never serve stale cached HTML) — forces fresh app
  if (e.request.mode === "navigate" || url.pathname === "/" || url.pathname.endsWith("index.html")) {
    return fetch(e.request).catch(() => caches.match("./index.html"));
  }
  // Icons/assets: cache-first
  if (SHELL.some((s) => url.pathname.endsWith(s.replace("./", "")) || url.pathname.includes("/icons/"))) {
    e.respondWith(
      caches.match(e.request).then((r) => r || fetch(e.request).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res; }))
    );
    return;
  }
  // Default: network-first
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});
