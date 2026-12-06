// Service worker: notificações push + cache leve para abrir rápido.
const CACHE = "gk-v3";
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/offline.html", "/icons/icon-192.png"]))); });
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.mode === "navigate") e.respondWith(fetch(e.request).catch(() => caches.match("/offline.html")));
});
self.addEventListener("push", (e) => {
  const d = e.data ? e.data.json() : { title: "GeraKitnet", body: "" };
  e.waitUntil(self.registration.showNotification(d.title, { body: d.body, tag: d.tag, icon: "/icons/icon-192.png", badge: "/icons/badge-96.png", actions: d.actions || [], requireInteraction: !!d.actions, data: { url: d.url || "/", urls: d.urls || {} } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const d = e.notification.data || {};
  const url = (e.action && d.urls && d.urls[e.action]) || d.url || "/";
  e.waitUntil(clients.openWindow(url));
});
