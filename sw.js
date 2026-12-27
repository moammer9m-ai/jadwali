/* Works with no internet: every file is cached on first open. Change CACHE on every update. */
const CACHE = "jadwali-1.1";
const FILES = ["./", "index.html", "app.css", "manifest.webmanifest", "img/icon-180.png", "img/icon-192.png", "img/icon-512.png",
  "fonts/IBMPlexSansArabic-Regular.woff", "fonts/IBMPlexSansArabic-SemiBold.woff", "fonts/IBMPlexSansArabic-Bold.woff",
  ...["app", "version", "logic", "store", "ui", "chart", "icons", ...["today", "habits", "tasks", "money", "quran", "work", "health", "home", "self", "stats", "more"].map((v) => "views/" + v)].map((f) => `js/${f}.js`)];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("jadwali-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
/* A file the browser has thrown away is fetched again and kept, so the app stays ready for no internet. */
const LISTED = new Set(FILES.map((f) => new URL(f, self.registration.scope).href));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url); if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(e.request, { ignoreSearch: true }); if (hit) return hit;
    const res = await fetch(e.request), key = url.origin + url.pathname;
    if (res.status === 200 && LISTED.has(key)) c.put(key, res.clone()).catch(() => {});
    return res;
  }));
});
