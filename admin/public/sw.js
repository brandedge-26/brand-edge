self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  event.respondWith(fetch(event.request));
});

self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = {}; }
  const title = data.title || "Brand Edge Admin";
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || "",
    icon: "/icons/192x192.png",
    badge: "/icons/192x192.png",
    data: { url: data.url || "/finance" },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || "/finance";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url.includes(targetUrl) && "focus" in client) return client.focus();
      }
      if (clients[0] && "focus" in clients[0]) { clients[0].navigate(targetUrl); return clients[0].focus(); }
      return self.clients.openWindow(targetUrl);
    })
  );
});
