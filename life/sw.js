// Life OS service worker: app shell works offline; data comes from the local copy.
var V = 'lifeos-v140';
var SHELL = ['./', 'index.html', 'tokens.css?v=15', 'app.css?v=105', 'motion.css?v=4', 'preview.js?v=2', 'core.js?v=9', 'lunar.js?v=1', 'engine.js?v=18', 'schema.js?v=37', 'views.js?v=109', 'doc.js?v=7', '../supabase.js', 'banner.jpg', 'stripe.jpg', 'icon-192.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(V).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // network first, fall back to cache (so updates show up right away when online)
  e.respondWith(fetch(e.request).then(function (r) { var c = r.clone(); caches.open(V).then(function (ca) { ca.put(e.request, c); }); return r; }).catch(function () { return caches.match(e.request).then(function (m) { return m || caches.match('index.html'); }); }));
});
