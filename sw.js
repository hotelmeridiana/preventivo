// Service worker dell'app interna Meridiana: solo notifiche push (nessuna cache delle pagine).
// Il segnale push arriva senza contenuto: il testo si chiede al motore, con il gettone di chi ha fatto l'accesso.
var MOTORE = "https://script.google.com/macros/s/AKfycbwpf06WKj5uA_cGpVYQrpWY1qTzKflr8j6Uv9x-wndwry01Z4l0rOfj8HCXgkjdwSYe/exec";
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });

function gettone() {
  return caches.open("mer").then(function (c) { return c.match("/preventivo/__t"); }).then(function (r) { return r ? r.text() : ""; }).catch(function () { return ""; });
}
self.addEventListener("push", function (e) {
  e.waitUntil((async function () {
    var lista = [];
    try {
      var t = await gettone();
      var sub = await self.registration.pushManager.getSubscription();
      var r = await fetch(MOTORE, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"},
        body: JSON.stringify({az: "app_notifiche", t: t, endpoint: sub ? sub.endpoint : ""}), credentials: "omit", redirect: "follow"});
      var x = await r.json();
      lista = (x && x.n) || [];
    } catch (err) {}
    // Ogni segnale deve mostrare qualcosa (iPhone lo pretende).
    if (!lista.length) lista = [{titolo: "Meridiana", testo: "Ci sono novità: apri l'app.", link: "/preventivo/app/"}];
    for (var i = 0; i < lista.length; i++) {
      var n = lista[i];
      await self.registration.showNotification(n.titolo, {body: n.testo, icon: "/preventivo/app/icona-192.png", badge: "/preventivo/app/icona-192.png",
        data: {link: n.link || "/preventivo/app/"}, tag: "mer-" + Date.now() + "-" + i});
    }
  })());
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var link = (e.notification.data && e.notification.data.link) || "/preventivo/app/";
  e.waitUntil(self.clients.matchAll({type: "window", includeUncontrolled: true}).then(function (cs) {
    for (var i = 0; i < cs.length; i++) { if ("navigate" in cs[i]) { return cs[i].focus().then(function (c) { return c.navigate(link); }); } }
    return self.clients.openWindow(link);
  }));
});
