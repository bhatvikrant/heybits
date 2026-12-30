/* Part of the service worker (vite.config.ts, importScripts): shows the evening reminder and opens the app from it. */
self.addEventListener("push", (event) => {
  let m = {};
  try { m = event.data.json(); } catch { /* shown with the words below */ }
  event.waitUntil(self.registration.showNotification(m.title || "How was today?", {
    body: m.body, icon: "/icon-192.png", tag: "evening", data: { url: m.url || "/" },
  }));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/", self.location.origin);
  if (url.origin !== self.location.origin) return;
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const app = open.find((c) => new URL(c.url).origin === url.origin);
    if (!app) return self.clients.openWindow(url.href);
    await app.focus().catch(() => {});
    // somewhere else in the app: on to Today
    if (new URL(app.url).pathname !== url.pathname) await app.navigate(url.href).catch(() => {});
  })());
});
