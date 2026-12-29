/* Matcha Home service worker: shows alerts that arrive while the app is closed. */
const OFFLINE = 'mh-offline-v1'
self.addEventListener('install', (e) => { e.waitUntil(caches.open(OFFLINE).then((c) => c.add('/offline')).catch(() => {})); self.skipWaiting() })
self.addEventListener('activate', (e) => e.waitUntil(Promise.all([self.clients.claim(), caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== OFFLINE).map((k) => caches.delete(k))))])))

// Only when a page cannot be reached do we show the friendly offline page. Nothing signed-in is ever stored.
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.mode !== 'navigate') return
  event.respondWith(fetch(req).catch(() => caches.open(OFFLINE).then((c) => c.match('/offline')).then((r) => r || new Response('You are offline.', { status: 503, headers: { 'Content-Type': 'text/plain' } }))))
})

self.addEventListener('push', (event) => {
  let data = {}
  try { data = event.data ? event.data.json() : {} } catch (e) { data = { title: 'Matcha Home', body: event.data ? event.data.text() : '' } }
  const title = data.title || 'Matcha Home'
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || '', icon: '/icon-192.png', badge: '/icon-192.png', tag: data.tag || undefined,
    data: { link: data.link || '/dashboard/notifications' },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const link = (event.notification.data && event.notification.data.link) || '/dashboard'
  const url = new URL(link, self.location.origin).href
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) { if ('focus' in c) { c.navigate(url); return c.focus() } }
    return self.clients.openWindow(url)
  }))
})
