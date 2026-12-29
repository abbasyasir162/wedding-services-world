const CACHE_NAME = 'wedding-services-world-v36';
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.json',
  '/pwa-192x192.png?v=5',
  '/pwa-512x512.png?v=5',
  '/apple-touch-icon.png?v=5',
  '/wedding-services-world.html',
  '/about.html',
  '/contact.html',
  '/privacy.html',
  '/terms.html',
  '/assets/categories/shadi-hall.jpg',
  '/assets/categories/dhol-wala.jpg',
  '/assets/categories/qawwali-night.jpg',
  '/assets/categories/band-baja.jpg',
  '/assets/categories/rent-a-car.jpg',
  '/assets/categories/photographer.jpg',
  '/assets/categories/mehndi-wali.jpg',
  '/assets/categories/beauty-parlour.jpg',
  '/assets/categories/tent-service.jpg',
  '/assets/categories/dj-sound.jpg',
  '/assets/categories/shadi-card.jpg',
  '/assets/categories/decoration.jpg',
  '/assets/categories/atishbazi.jpg',
  '/assets/categories/waiter-service.jpg',
  '/assets/categories/dance-group.jpg',
  '/assets/categories/safai-wala.jpg',
  '/assets/categories/dancing-ghoray.jpg',
  '/assets/categories/bagi.jpg',
  '/assets/categories/limousine-car.jpg',
  '/assets/categories/salon.jpg',
];

function isValidCacheableResponse(res, pathname) {
  if (!res || res.status !== 200 || res.type !== 'basic') return false;
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (/\.(js|mjs)$/i.test(pathname)) return ct.includes('javascript') || ct.includes('ecmascript');
  if (/\.css$/i.test(pathname)) return ct.includes('text/css');
  if (/\.(json|webmanifest)$/i.test(pathname)) return ct.includes('json');
  if (/\.html$/i.test(pathname) || pathname === '/') return ct.includes('text/html');
  if (/\.(png|jpe?g|svg|webp)$/i.test(pathname)) return ct.startsWith('image/');
  return true;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(APP_SHELL.map((url) => cache.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
      .then(() =>
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
          clients.forEach((client) => client.postMessage({ type: 'SW_UPDATED' }));
        })
      )
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }

  // Never intercept cross-origin APIs, Vite dev modules, server API routes, well-known verification, or ad verification files
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/.well-known/') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/') ||
    url.pathname === '/ads.txt' ||
    url.pathname === '/app-ads.txt'
  ) return;

  // Navigation requests: network first so updates appear immediately, cached fallback offline
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => {
          if (isValidCacheableResponse(res, '/index.html')) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('/index.html').then((r) => r || caches.match('/')))
    );
    return;
  }

  // Per-country city datasets: cache-first / stale-while-revalidate for fast offline lookup
  if (url.pathname.startsWith('/data/cities/') && url.pathname.endsWith('.json')) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const fetched = fetch(req)
          .then((res) => {
            if (isValidCacheableResponse(res, url.pathname)) {
              const clone = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
            }
            return res;
          })
          .catch(() => cached);
        return cached || fetched;
      })
    );
    return;
  }

  // App code, manifests, and standalone HTML: network-first with strict MIME check to prevent cache poisoning
  if (/\.(js|mjs|css|json|webmanifest|html)$/i.test(url.pathname)) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (isValidCacheableResponse(res, url.pathname)) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches.match(req).then((cached) => {
            if (cached && isValidCacheableResponse(cached, url.pathname)) return cached;
            return caches.match(req, { ignoreSearch: true }).then((alt) =>
              alt && isValidCacheableResponse(alt, url.pathname) ? alt : Response.error()
            );
          })
        )
    );
    return;
  }

  // Images, icons, fonts: stale-while-revalidate for fast loading + background updates
  if (/\.(png|jpg|jpeg|svg|webp|woff2?)$/i.test(url.pathname)) {
    event.respondWith(
      caches
        .match(req)
        .then((cached) => cached || caches.match(req, { ignoreSearch: true }))
        .then((cached) => {
          const fetched = fetch(req)
            .then((res) => {
              if (isValidCacheableResponse(res, url.pathname)) {
                const clone = res.clone();
                caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
              }
              return res;
            })
            .catch(() => cached);
          return cached || fetched;
        })
    );
  }
});
