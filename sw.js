// Service worker minimal : rend le portfolio installable comme une application.
// Il ne met rien en cache : chaque ouverture charge toujours la dernière version en ligne.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => event.respondWith(fetch(event.request)));
