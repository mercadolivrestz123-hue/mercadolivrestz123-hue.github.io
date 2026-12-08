/* Órbita Jogos – service worker simples: rede primeiro, cópia local se a internet cair. */
var C = "orbita-v1";
self.addEventListener("install", function (e) { self.skipWaiting(); e.waitUntil(caches.open(C).then(function (c) { return c.addAll(["/", "/assets/site.css", "/assets/kit.css", "/assets/kit.js", "/assets/fonts/inter.woff2", "/assets/fonts/unbounded.woff2", "/404.html"]); })); });
self.addEventListener("activate", function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== C; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener("fetch", function (e) {
  var r = e.request; if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(function (res) { if (res.ok) { var cp = res.clone(); caches.open(C).then(function (c) { c.put(r, cp); }); } return res; })
    .catch(function () { return caches.match(r).then(function (m) { return m || (r.mode === "navigate" ? caches.match("/404.html") : undefined); }); }));
});
