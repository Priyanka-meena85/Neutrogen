/* NutraGen Agro service worker.
   Bump SW_VERSION to invalidate all caches and force clients to update. */
const SW_VERSION = 'v4';
const SHELL_CACHE = `nz-shell-${SW_VERSION}`;
const ASSET_CACHE = `nz-assets-${SW_VERSION}`;
const API_CACHE = `nz-api-${SW_VERSION}`;
const ALL_CACHES = [SHELL_CACHE, ASSET_CACHE, API_CACHE];

const PRECACHE = [
  '/',
  '/offline.html',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
];

// Public, non-personalised GET endpoints that are safe to cache for offline use.
const CACHEABLE_API = ['/api/products', '/api/blogs', '/api/seo/public', '/api/fx-rates'];

// The page that registers this worker has already loaded its JS/CSS before the worker controls it, so those
// files would never be cached and the app would be blank offline on the next visit. Read the entry HTML and
// cache the hashed bundle files it references.
async function precacheBuildAssets() {
  try {
    const html = await (await fetch('/', { cache: 'no-store' })).text();
    const urls = [...new Set([...html.matchAll(/(?:src|href)=["'](\/assets\/[^"']+)["']/g)].map((m) => m[1]))];
    const cache = await caches.open(ASSET_CACHE);
    await Promise.all(urls.map((u) => cache.add(u).catch(() => {})));
  } catch (_) {
    /* offline during install: assets will be cached as they are fetched */
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(precacheBuildAssets)
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('nz-') && !ALL_CACHES.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
  // The page tells us which same-origin files it already loaded (route chunks, fonts, images) so they work offline too.
  if (event.data && event.data.type === 'CACHE_URLS' && Array.isArray(event.data.urls)) {
    event.waitUntil(
      caches.open(ASSET_CACHE).then((cache) =>
        Promise.all(
          event.data.urls
            .filter((u) => typeof u === 'string' && u.startsWith(self.location.origin + '/'))
            .slice(0, 80)
            .map((u) => cache.add(u).catch(() => {}))
        )
      )
    );
  }
});

function isCacheableApi(url) {
  return CACHEABLE_API.some((p) => url.pathname === p || url.pathname.startsWith(`${p}/`) || url.pathname === `${p}`);
}

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(request);
    if (res && res.ok) cache.put(request, res.clone());
    return res;
  } catch (err) {
    const cached = await cache.match(request, { ignoreVary: true });
    if (cached) return cached;
    throw err;
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request, { ignoreVary: true });
  const network = fetch(request)
    .then((res) => {
      if (res && res.ok) cache.put(request, res.clone());
      return res;
    })
    .catch(() => cached);
  return cached || network;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.headers.has('range')) return;

  // Never touch authenticated / private / sensitive routes.
  if (
    url.pathname.startsWith('/api/admin') ||
    url.pathname.startsWith('/api/buyer') ||
    url.pathname.startsWith('/api/csrf-token') ||
    url.pathname.startsWith('/uploads')
  ) {
    return;
  }

  // Public API: network-first with offline fallback.
  if (url.pathname.startsWith('/api/')) {
    if (isCacheableApi(url) && !request.headers.has('authorization')) {
      event.respondWith(networkFirst(request, API_CACHE));
    }
    return;
  }

  // Page navigations: network-first, then cached shell, then offline page.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok && !url.pathname.startsWith('/admin')) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(SHELL_CACHE);
          return (await cache.match(request, { ignoreVary: true })) || (await cache.match('/')) || (await cache.match('/offline.html'));
        })
    );
    return;
  }

  // Static assets, images, fonts: stale-while-revalidate.
  if (
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/images/') ||
    url.pathname.startsWith('/icons/') ||
    ['style', 'script', 'font', 'image'].includes(request.destination)
  ) {
    event.respondWith(staleWhileRevalidate(request, ASSET_CACHE));
  }
});
