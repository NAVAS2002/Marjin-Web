// ===================================
// MARJIN - Service Worker v1
// Offline-first con Cache Strategy
// ===================================

const CACHE_NAME    = 'marjin-v3';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/dashboard-admin.html',
  '/dashboard-worker.html',
  '/css/styles.css',
  '/css/dashboard.css',
  '/css/login.css',
  '/css/mensajeria.css',
  '/js/app.js',
  '/js/admin.js',
  '/js/worker.js',
  '/js/login.js',
  '/js/solicitantes.js',
  '/js/documentos.js',
  '/js/reportes.js',
  '/js/mensajeria.js',
  '/js/calendario.js',
  '/js/usuarios.js',
  '/js/exportar.js',
  'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap',
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js'
];

// ---- Install: pre-cache all static assets ----
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // Cache what we can, ignore failures for external resources
      return Promise.allSettled(
        STATIC_ASSETS.map(url => cache.add(url).catch(() => {}))
      );
    }).then(() => self.skipWaiting())
  );
});

// ---- Activate: clean old caches ----
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// ---- Fetch: Cache-first for static, Network-first for data ----
self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);

  // Skip non-GET and chrome-extension
  if (request.method !== 'GET' || url.protocol === 'chrome-extension:') return;

  // Network-first for navigation (HTML pages)
  if (request.mode === 'navigate') {
    e.respondWith(
      fetch(request)
        .then(res => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(request, clone));
          return res;
        })
        .catch(() => caches.match(request).then(r => r || caches.match('/index.html')))
    );
    return;
  }

  // Cache-first for static assets (CSS, JS, fonts)
  e.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((res) => {
        if (!res || res.status !== 200 || res.type === 'opaque') return res;
        const clone = res.clone();
        caches.open(CACHE_NAME).then(c => c.put(request, clone));
        return res;
      }).catch(() => new Response('Offline', { status: 503, statusText: 'Offline' }));
    })
  );
});

// ---- Push notifications ----
self.addEventListener('push', (e) => {
  const data = e.data?.json() || {};
  e.waitUntil(
    self.registration.showNotification(data.title || 'Marjin', {
      body:  data.body  || 'Tienes una nueva notificación.',
      icon:  data.icon  || '/icons/icon-192.png',
      badge: data.badge || '/icons/icon-72.png',
      tag:   data.tag   || 'marjin-notif',
      data:  { url: data.url || '/' }
    })
  );
});

// ---- Notification click ----
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    clients.openWindow(e.notification.data?.url || '/')
  );
});

// ---- Background sync (for offline task saves) ----
self.addEventListener('sync', (e) => {
  if (e.tag === 'sync-tasks') {
    e.waitUntil(syncPendingTasks());
  }
});

async function syncPendingTasks() {
  // In a real app, this would POST pending tasks to the API
  console.log('[SW] Background sync triggered for tasks');
}
