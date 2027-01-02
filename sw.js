// Offline cache for the app shell. Bump VERSION with each release so phones
// pick up the new files; data never goes through here (it lives in the
// browser's storage or Firestore).
const VERSION = 'v278';
const CACHE = 'preop-ward-' + VERSION;
const SHELL = [
  './',
  'index.html',
  'config.js',
  'manifest.webmanifest',
  'css/app.css',
  'js/util.js',
  'js/ot-history.js',
  'js/data.js',
  'js/store.js',
  'js/print.js',
  'js/share.js',
  'js/wa-import.js',
  'js/ppt-import.js',
  'js/dc-pages.js',
  'js/vendor/pptxgen.bundle.js',
  'js/vendor/jspdf.umd.min.js',
  'js/vendor/jspdf.autotable.min.js',
  'js/share-pdf.js',
  'js/crop.js',
  'js/dc-import.js',
  'js/ot-import.js',
  'js/demo.js',
  'js/clear.js',
  'js/paste.js',
  'js/nav-gestures.js',
  'js/ta-keys.js',
  'js/report-deck.js',
  'js/census-more.js',
  'js/vendor/pdfjs/pdf.min.js',
  'js/vendor/pdfjs/pdf.worker.min.js',
  'js/consent.js',
  'js/phone-pdf.js',
  'js/opnote.js',
  'js/opnote-more.js',
  'js/deck-engine.js',
  'js/report-ocr.js',
  'js/bed-arrange.js',
  'js/voice.js',
  'js/notify.js', 'js/classify.js', 'js/forms-pdf.js', 'js/page-help.js',
  'js/app.js',
  'js/update.js',
  'assets/letterhead.jpg',
  'assets/templates/operative-notes.docx',
  'assets/andry-tree.svg',
  'assets/icons/callus-tree.svg',
  'assets/icons/apple-touch-icon.png',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('preop-ward-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Reminders (js/notify.js): a tap opens the app on that page.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const hash = e.notification.data?.hash || '#/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const w = list[0];
    if (w) { w.navigate ? w.navigate(new URL(hash, w.url).href).catch(() => {}) : null; return w.focus(); }
    return self.clients.openWindow('./' + hash);
  }));
});

// Same-origin files: network first so updates show up, cache when offline.
// Everything else (Firebase, Google sign-in) goes straight to the network.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.includes('/__/') || url.pathname.includes('/study/')) return; // Google sign-in pages: never cached
  e.respondWith(
    // Always ask the server first (no-cache = revalidate), so a new release
    // never runs with files the browser kept from the previous one.
    fetch(e.request, { cache: 'no-cache' })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))),
  );
});
