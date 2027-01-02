const CACHE_NAME = '852kit-v217';
const CORE_ASSETS = [
  '/',
  '/contact/',
  '/privacy/',
  '/tools/ghost-leg/',
  '/tools/parking-cost/',
  '/tools/sic-bo-odds/',
  '/tools/flower-gift-guide/',
  '/tools/what-to-eat-today/',
  '/tools/job-package-compare/',
  '/manifest.json',
  '/tools/hk-food-calories/',
  '/tools/cha-chaan-teng-order/',
  '/tools/lai-see-budget/',
  '/tools/split-bill/',
  '/tools/team-balancer/',
  '/tools/unit-price/',
  '/tools/area-converter/',
  '/tools/whatsapp-link/',
  '/tools/weight-converter/',
  '/tools/scoreboard/',
  '/tools/amount-in-words/',
  '/tools/hotpot-planner/',
  '/tools/festival-banquet/',
  '/tools/wedding-banquet/',
  '/tools/furniture-layout/',
  '/tools/buffet-calc/',
  '/tools/skincare-calc/',
  '/tools/cake-size/',
  '/tools/volumetric-weight/',
  '/tools/ring-size/',
  '/tools/mens-size/',
  '/tools/womens-size/',
  '/tools/run-pace/',
  '/tools/court-split/',
  '/tools/ac-btu/',
  '/tools/recipe-scaler/',
  '/tools/world-clock/',
  '/tools/tree-planting-intervals/',
  '/tools/paint-tile/',
  '/tools/baggage-check/',
  '/tools/power-estimator/',
  '/tools/trip-budget/',
  '/tools/moving-box-calc/',
  '/tools/hotel-cost-calc/',
  '/tools/room-split-calc/',
  '/tools/discount-stack/',
  '/tools/fx-calc/',
  '/tools/feet-inch-calc/',
  '/tools/furniture-lift-check/',
  '/tools/message-template-generator/',
  '/tools/decision-wheel/',
  '/tools/lunar-calendar/',
  '/tools/mark-six-random/',
  '/tools/tau-ha-la/',
  '/tools/breathing-guide/',
  '/tools/bubble-wrap/',
  '/tools/tap-counter/',
  '/tools/shoot-the-dragon-gate/',
  '/tools/big-text-card/',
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
  if (url.pathname === '/tools/text-helper' || url.pathname === '/tools/text-helper/') return;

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
