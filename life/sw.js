// Life OS service worker: app shell works offline; data comes from the local copy.
var V = 'lifeos-v202';
var SHELL = ['./', 'index.html', 'tokens.css?v=20', 'app.css?v=153', 'motion.css?v=6', 'preview.js?v=2', 'core.js?v=13', 'lunar.js?v=1', 'engine.js?v=21', 'schema.js?v=50', 'views.js?v=152', 'beauty.js?v=5', 'doc.js?v=11', 'a11y.js?v=1', 'a11y.css?v=1', '../supabase.js', 'banner.jpg', 'stripe.jpg', 'icon-192.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(V).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // network first, fall back to cache (so updates show up right away when online)
  e.respondWith(fetch(e.request).then(function (r) { var c = r.clone(); caches.open(V).then(function (ca) { ca.put(e.request, c); }); return r; }).catch(function () { return caches.match(e.request).then(function (m) { return m || caches.match('index.html'); }); }));
});
// Push reminders (24/12): show the message, open the app on tap
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Journey 2027', { body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', data: { url: d.url || './' }, tag: d.tag }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close(); var url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) { if ('focus' in cs[i]) { cs[i].navigate ? cs[i].navigate(url) : 0; return cs[i].focus(); } }
    return self.clients.openWindow(url);
  }));
});
