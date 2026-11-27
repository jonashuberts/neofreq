// NeoFreq Service Worker
// Strategy:
// - Never cache /api/ or cross-origin requests (100% live trading & market data)
// - Network-First for HTML/navigation so new deployments are picked up immediately
// - Cache-First for content-hashed /assets/ bundles
// - Stale-While-Revalidate for static icons and web manifest

const CACHE_PREFIX = 'neofreq-';
const CACHE_NAME = `${CACHE_PREFIX}__SW_CACHE_VERSION__`;

const APP_SHELL_PATHS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './favicon.svg',
  './favicon.png',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
];

function resolveScopeUrl(relativePath) {
  return new URL(relativePath, self.registration.scope).toString();
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        APP_SHELL_PATHS.map((path) =>
          fetch(resolveScopeUrl(path), { cache: 'reload' }).then((res) => {
            if (res && res.ok) {
              return cache.put(resolveScopeUrl(path), res);
            }
          })
        )
      )
    )
  );
  // Activate immediately instead of waiting for all tabs/PWAs to close
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Only handle GET requests
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never intercept cross-origin requests (OKX market API, external Freqtrade servers, fonts)
  if (url.origin !== self.location.origin) return;

  // Never cache the Service Worker script itself or any Freqtrade API endpoint
  if (url.pathname.endsWith('/sw.js') || url.pathname.includes('/api/')) return;

  // 1. Navigation / HTML entrypoint: Network-First (fresh deploys immediately, offline fallback)
  const isNavigation =
    request.mode === 'navigate' ||
    url.pathname.endsWith('/index.html') ||
    (request.headers.get('accept') || '').includes('text/html');

  if (isNavigation) {
    event.respondWith(
      fetch(request.url, { cache: 'no-store' })
        .then((networkRes) => {
          if (networkRes && networkRes.ok) {
            const copy = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(resolveScopeUrl('./index.html'), copy);
            });
          }
          return networkRes;
        })
        .catch(async () => {
          const cachedIndex = await caches.match(resolveScopeUrl('./index.html'));
          if (cachedIndex) return cachedIndex;
          const cachedRoot = await caches.match(resolveScopeUrl('./'));
          if (cachedRoot) return cachedRoot;
          return new Response('Offline', { status: 503, statusText: 'Offline' });
        })
    );
    return;
  }

  // 2. Content-hashed build bundles (/assets/...): Cache-First (immutable per Vite build)
  if (url.pathname.includes('/assets/')) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((networkRes) => {
          if (networkRes && networkRes.ok) {
            const copy = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return networkRes;
        });
      })
    );
    return;
  }

  // 3. Static public files (manifest, icons): Stale-While-Revalidate
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request).then((networkRes) => {
        if (networkRes && networkRes.ok) {
          const copy = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return networkRes;
      });
      if (cached) {
        networkFetch.catch(() => {});
        return cached;
      }
      return networkFetch;
    })
  );
});
