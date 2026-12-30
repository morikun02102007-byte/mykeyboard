// Service Worker tối giản: chỉ cache app shell cho yêu cầu điều hướng HTML (mode: 'navigate').
// Không can thiệp vào chunk JS/CSS của Next.js, API thời gian thực, hay luồng xác thực cookie proxy.
const CACHE_NAME = 'deskpad-shell-v2';
const APP_SHELL = ['/manifest.json', '/icon.svg', '/pwa-192x192.png', '/pwa-512x512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => undefined)
  );
  self.skipWaiting();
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
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Bỏ qua hoàn toàn khác origin, API thời gian thực, Next.js static/HMR chunks và cookie check của proxy
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/_next/') ||
    url.pathname.includes('__cookie_check')
  ) {
    return;
  }

  // Chỉ cache tài nguyên icon/manifest tĩnh; tuyệt đối không trả HTML fallback cho file JS/CSS
  if (APP_SHELL.includes(url.pathname)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response && response.status === 200 && response.type === 'basic') {
              const clone = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, clone)).catch(() => undefined);
            }
            return response;
          })
      )
    );
    return;
  }

  // Chỉ fallback trang chủ khi người dùng đang điều hướng trang HTML offline
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cached = await caches.match('/');
        return cached || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
      })
    );
  }
});
