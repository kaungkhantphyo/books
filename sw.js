// One offline cache for the whole site. To add a book, add its folder name to BOOKS.
var CACHE = "books-v2";
var BOOKS = ["white-nights", "ivan-ilyich", "the-bet", "ridiculous-man"];
var FILES = ["./", "style.css", "icon.svg", "manifest.webmanifest"];
BOOKS.forEach(function (b) { FILES.push(b + "/", b + "/app.js", b + "/data.js"); });

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }));
  self.skipWaiting();
});
self.addEventListener("activate", function (e) {
  // Other sites on the same github.io address share this storage, so only delete our own old caches.
  e.waitUntil(caches.keys().then(function (names) {
    return Promise.all(names.filter(function (n) { return n.indexOf("books-") === 0 && n !== CACHE; }).map(function (n) { return caches.delete(n); }));
  }));
  self.clients.claim();
});
// Use the newest version when online, and the saved copy when offline.
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function (r) {
    if (r.ok) { var copy = r.clone(); e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(e.request, copy); })); }
    return r;
  }).catch(function () {
    return caches.open(CACHE).then(function (c) { return c.match(e.request, { ignoreSearch: true }); }).then(function (r) { return r || Response.error(); });
  }));
});
