// Leia's Planner 2027 service worker: app shell works offline; data comes from the local copy.
var V = 'planner27-v6';
var SHELL = ['./', 'index.html', 'tokens.css?v=1', 'app.css?v=1', 'planner.css?v=2', 'theme.css?v=2', 'motion.css?v=2', 'preview.js?v=1', 'core.js?v=1', 'engine.js?v=1', 'schema.js?v=1', 'views.js?v=6', '../supabase.js', 'icon-192.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(V).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('planner27-') === 0 && k !== V; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.indexOf('/planner/') < 0) return;
  e.respondWith(fetch(e.request).then(function (r) { var c = r.clone(); caches.open(V).then(function (ca) { ca.put(e.request, c); }); return r; }).catch(function () { return caches.match(e.request).then(function (m) { return m || caches.match('index.html'); }); }));
});
