// Sawt — service worker minimal (permet d'installer l'appli sur l'écran d'accueil)
const C = "sawt-v1";
self.addEventListener("install", (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(["/", "/index.html", "/manifest.json", "/icon-192.png"]))));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).pathname.startsWith("/api/")) return;
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});
