// Offline-Cache für Touchdown-Album. Bei Änderungen VERSION erhöhen.
const VERSION = "album26-v4";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png", "style.css", "sets26.js", "data.js", "engine.js", "ui.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith("album26-") || k.startsWith("dynasty26-v")) && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// Netz zuerst (damit Updates ankommen), sonst Cache – so läuft die App auch offline.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("index.html"))));
});
