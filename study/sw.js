// Callus Study service worker: the app works offline. Big OCR / AI files are cached the first time they're used.
const VERSION = 1;
const CACHE = 'callus-study-v' + VERSION;
const SHELL = ['./', 'index.html', 'study.css?v=1', 'js/app.js?v=1', 'js/db.js', 'js/import.js', 'js/engine.js', 'js/ai.js', 'js/voice.js', 'js/pyq.js',
  'vendor/pdfjs/pdf.min.js', 'vendor/pdfjs/pdf.worker.min.js', 'vendor/jszip.min.js', 'manifest.webmanifest', 'icons/icon-192.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('callus-study-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // Claude API calls go straight out
  const big = url.pathname.includes('/vendor/');
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (big) { const hit = await cache.match(e.request); if (hit) return hit; }
    try {
      const res = await fetch(e.request);
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    } catch { return (await cache.match(e.request)) || (await cache.match('index.html')); }
  })());
});
