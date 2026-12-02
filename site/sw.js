// Retires the offline copy of the app that lived at the site root before the app moved to /app/ (Dec 2026).
// Browsers that installed the old app check this file for updates; this version clears the old cache, unregisters
// itself and reloads open pages (an old home-screen icon then lands on the front page, which forwards to /app/).
// The app's own worker (/app/sw.js, caches named pitdog-app-…) is left alone.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => !k.startsWith('pitdog-app-')).map(k => caches.delete(k)));
    await self.registration.unregister();
    const cs = await self.clients.matchAll({ type: 'window' });
    cs.forEach(c => { try { c.navigate(c.url); } catch (err) {} });
  })());
});
