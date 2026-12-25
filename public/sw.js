const CACHE_NAME = '852kit-v1';
const CORE_ASSETS = [
  '/',
  '/manifest.json',
  '/tools/split-bill/',
  '/tools/jp-tax-free/',
  '/tools/run-pace/',
  '/tools/court-split/',
  '/tools/team-balancer/',
  '/tools/unit-price/',
  '/tools/area-converter/',
  '/tools/whatsapp-link/',
  '/tools/ac-btu/',
  '/tools/weight-converter/',
  '/tools/hk-holidays/',
  '/tools/scoreboard/',
  '/tools/volumetric-weight/',
  '/tools/recipe-scaler/',
  '/tools/world-clock/',
  '/tools/paint-tile/',
  '/tools/text-helper/',
  '/tools/hotpot-planner/',
  '/tools/baggage-check/',
  '/tools/power-estimator/',
  '/tools/trip-budget/',
  '/tools/pace-finish/',
  '/tools/countdown-timer/',
  '/tools/fx-shopping/',
  '/tools/shoe-size/',
  '/tools/home-maintenance/',
  '/tools/hk-tunnel-toll/',
  '/tools/dehumidify-calc/',
  '/tools/coffee-ratio/',
  '/tools/moving-box-calc/',
  '/tools/buffet-calc/',
  '/tools/jp-pass-calc/',
  '/tools/hotel-cost-calc/',
  '/tools/activity-pass-calc/',
  '/tools/tax-free-calc/',
  '/tools/room-split-calc/',
  '/tools/packing-weight/',
  '/tools/discount-stack/',
  '/tools/fx-calc/',
  '/icons/icon-192.svg',
  '/icons/icon-512.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetchPromise = fetch(event.request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
