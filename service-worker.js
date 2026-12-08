/* =========================================================
   APLIKASI KUIS UAS — SLB RUMAH MELATI
   Service Worker untuk PWA (offline support)
   ========================================================= */

const CACHE_NAME = 'slb-kuis-v6';

// File shell yang harus di-cache selalu
const SHELL_FILES = [
  './',
  './index.html',
  './kuis.html',
  './css/style.css',
  './js/app.js',
  './js/kuis.js',
  './service-worker.js',
  './manifest.json'
];

// File data JSON yang di-cache untuk offline
const DATA_FILES = [
  './data/pai.json',
  './data/bahasa.json',
  './data/matematika.json',
  './data/ipa.json',
  './data/ipu.json',
  './data/sbk.json'
];

// Gambar soal PAI (hijaiah & gerakan salat)
const ASSET_FILES = [
  './assets/pai/hijaiyah/alif.webp',
  './assets/pai/hijaiyah/ba.webp',
  './assets/pai/hijaiyah/ta.webp',
  './assets/pai/hijaiyah/tsa.webp',
  './assets/pai/hijaiyah/jim.webp',
  './assets/pai/hijaiyah/ha.webp',
  './assets/pai/hijaiyah/kha.webp',
  './assets/pai/hijaiyah/dal.webp',
  './assets/pai/hijaiyah/dzal.webp',
  './assets/pai/hijaiyah/ra.webp',
  './assets/pai/salat/takbir.webp',
  './assets/pai/salat/qiyam.webp',
  './assets/pai/salat/ruku.webp',
  './assets/pai/salat/sujud.webp',
  './assets/pai/salat/duduk.webp'
];

const ALL_FILES = [...SHELL_FILES, ...DATA_FILES, ...ASSET_FILES];

// Event: Install — cache semua file
self.addEventListener('install', (event) => {
  // Langsung aktifkan versi baru agar update tidak menunggu semua tab ditutup
  self.skipWaiting();

  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[SW] Cache shell & data files');
        return cache.addAll(ALL_FILES);
      })
      .catch((err) => {
        console.error('[SW] Gagal cache file:', err);
      })
  );
});

// Event: Activate — hapus cache lama
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    }).then(() => self.clients.claim())
  );
});

// Event: Fetch — tangani request, serve dari cache jika offline
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Hanya tangani request yang berasal dari origin yang sama
  if (url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    // ignoreSearch agar kuis.html?mapel=... tetap terlayani saat offline
    caches.match(event.request, { ignoreSearch: true })
      .then((cachedResponse) => {
        // Jika ada di cache, kembalikan dari cache
        if (cachedResponse) {
          return cachedResponse;
        }

        // Jika tidak ada di cache, coba fetch dari jaringan
        return fetch(event.request)
          .then((networkResponse) => {
            // Jika response valid, clone dan simpan ke cache
            if (networkResponse.ok) {
              const responseClone = networkResponse.clone();
              caches.open(CACHE_NAME)
                .then((cache) => {
                  cache.put(event.request, responseClone);
                });
            }
            return networkResponse;
          })
          .catch(() => {
            // Jika offline dan tidak ada di cache, tampilkan halaman offline sederhana
            if (event.request.destination === 'document') {
              return caches.match('./index.html');
            }
            return new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
          });
      })
  );
});
