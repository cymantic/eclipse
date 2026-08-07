// Eclipse Run Sheet — offline cache
const CACHE = "eclipse-v1";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-180.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  // never cache map tiles — huge and always changing view
  if (url.hostname.includes("openstreetmap")) return;
  // cache-first with background refresh for everything else (app shell, cdnjs leaflet, google fonts)
  e.respondWith(
    caches.match(e.request).then(hit => {
      const fetched = fetch(e.request).then(res => {
        if (res && res.ok && (url.origin === location.origin ||
            url.hostname.endsWith("cdnjs.cloudflare.com") ||
            url.hostname.endsWith("fonts.googleapis.com") ||
            url.hostname.endsWith("fonts.gstatic.com"))) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || fetched;
    })
  );
});
