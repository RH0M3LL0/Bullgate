/* Minimal service worker: makes the site installable. It does not cache pages, so money screens are never stale. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',()=>{});
