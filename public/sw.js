/// Heritage Calculator service worker
/// Offline-first caching for the app shell and static assets.
///
/// The cache is versioned by the build id passed as the `?v=` query param on the
/// registration URL, so each deploy uses a fresh cache and the activate handler
/// purges every older one. This prevents a stale, hash-mismatched app shell from
/// being served after a deploy (the classic "white screen after deploy" trap).

const SW_VERSION = new URL(self.location.href).searchParams.get('v') || 'dev'
const CACHE_NAME = `heritage-calculator-${SW_VERSION}`
const CACHE_PREFIX = 'heritage-calculator-'
const PRECACHE_URLS = ['/', '/icon.svg', '/manifest.webmanifest']

self.addEventListener('install', (event) => {
  // Best-effort precache: a single failed URL must not abort the whole install.
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(url))))
  )
  // Intentionally NOT calling skipWaiting() here: a new worker waits until
  // existing clients are gone so it never serves new-cache assets into a session
  // started against the previous deploy. An "update available" prompt can opt in
  // via the SKIP_WAITING message below.
})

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
  )
})

self.addEventListener('message', (event) => {
  const data = event.data || {}

  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting()
    return
  }

  // Kill switch: purge every cache, unregister this worker, and reload
  // controlled windows so a broken deploy can be recovered without users
  // manually clearing site data.
  if (data.type === 'KILL') {
    event.waitUntil(
      (async () => {
        const keys = await caches.keys()
        await Promise.all(keys.map((key) => caches.delete(key)))
        await self.registration.unregister()
        const clients = await self.clients.matchAll({ type: 'window' })
        for (const client of clients) client.navigate(client.url)
      })()
    )
  }
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  // Only handle same-origin GET requests.
  if (request.method !== 'GET' || url.origin !== self.location.origin) {
    return
  }

  // Immutable, content-hashed build assets: cache-first is safe and fast.
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone()
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
            }
            return response
          })
      )
    )
    return
  }

  // Everything else (navigations + non-hashed assets): network-first so a new
  // deploy is picked up immediately when online, with a cached fallback offline.
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone()
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
        }
        return response
      })
      .catch(() =>
        caches
          .match(request)
          .then((cached) =>
            cached || (request.mode === 'navigate' ? caches.match('/') : undefined)
          )
      )
  )
})
