self.addEventListener("push", event => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "اكتشف الجديد من راجح شال" };
  }

  const title = data.title || "تحديث جديد من راجح شال";
  const options = {
    body: data.body || "وصلت تشكيلات جديدة إلى المتجر",
    icon: data.icon || "/favicon.ico",
    badge: data.icon || "/favicon.ico",
    tag: data.tag || "rajih-shal-update",
    renotify: true,
    dir: "rtl",
    lang: "ar",
    data: { url: data.url || "/" },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const targetUrl = new URL(event.notification.data?.url || "/", self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(clientList => {
      const existingClient = clientList.find(client => "focus" in client);
      if (existingClient) {
        existingClient.navigate(targetUrl);
        return existingClient.focus();
      }
      return self.clients.openWindow(targetUrl);
    }),
  );
});
