import {
  precacheAndRoute,
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
} from 'workbox-precaching'
import { registerRoute, NavigationRoute } from 'workbox-routing'
declare const self: ServiceWorkerGlobalScope
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
registerRoute(
  new NavigationRoute(createHandlerBoundToURL('index.html'), {
    denylist: [/\/privacy\.html(?:\?|$)/],
  }),
)
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('push', (e) => {
  const payload = e.data?.json() as { ar: string; en: string } | undefined
  const text = self.navigator.language.startsWith('ar') ? payload?.ar : payload?.en
  e.waitUntil(
    self.registration.showNotification('Football Memory', {
      body: text,
      icon: 'icon-192.png',
      tag: 'football-memory',
    }),
  )
})
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil(self.clients.openWindow(self.registration.scope + '?inbox=1'))
})
