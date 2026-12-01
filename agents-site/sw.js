// Nexa service worker: makes the site installable and usable offline.
// Strategy: network first (so updates show up right away), cache as the offline fallback.
const CACHE = "nexa-shell-v4";
const SHELL = [
  "/", "/index.html", "/agents.html", "/engine.js", "/studio.js", "/404.html",
  "/dashboard/", "/dashboard/index.html", "/dashboard/app.js", "/dashboard/styles.css",
  "/manifest.webmanifest", "/icons/favicon-48.png", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/icon-maskable-512.png",
  "/aurora.css", "/aurora-motion.css", "/aurora-motion.js", "/aurora-gl.js", "/features-motion.css", "/task-mode.css", "/chat-plus.css",
  "/landing-aurora.css", "/scroll-fx.css", "/scroll-fx.js", "/dashboard/dashboard-aurora.css",
  "/privacy.html", "/terms.html", "/legal.css", "/legal.js",
];
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Fonts: cache first, they never change.
  if (FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res;
      }))
    );
    return;
  }
  if (url.origin !== location.origin || url.pathname.startsWith("/api/")) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(async () => {
        const hit = await caches.match(req, { ignoreSearch: true });
        if (hit) return hit;
        if (req.mode === "navigate") return (await caches.match("/404.html")) || (await caches.match("/agents.html"));
        return new Response("", { status: 504, statusText: "Offline" });
      })
  );
});
