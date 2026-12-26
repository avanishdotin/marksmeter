// Keeps a copy of the page on the visitor's device. Fresh files are used when the server is awake;
// the saved copy is shown while the server sleeps, instead of the host's "Application loading" screen.
const CACHE = 'marksmeter-v13';
const SHELL = ['/', '/style.css', '/config.js', '/exams.js', '/score.js', '/cutoffs.js', '/keyfile.js', '/pdfsheet.js', '/version.js', '/analysis.js', '/card.js', '/wake.js', '/app.js'];
const ours = r => r && r.ok && r.headers.get('X-App') === 'marksmeter';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await Promise.all(SHELL.map(async path => {
      const r = await fetch(path, { cache: 'no-store' });
      if (!ours(r)) throw new Error('server not ready'); // never save the host's loading page
      await c.put(path, r);
    }));
    await self.skipWaiting();
  }));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !SHELL.includes(url.pathname)) return;
  const network = fetch(e.request);
  e.waitUntil(network.then(async r => {
    const copy = ours(r) && r.clone();
    if (copy) await (await caches.open(CACHE)).put(url.pathname, copy);
  }).catch(() => {}));
  e.respondWith((async () => {
    const cached = await caches.match(url.pathname, { cacheName: CACHE });
    if (!cached) return network.then(r => r.clone());
    const slow = new Promise(resolve => setTimeout(resolve, 2500));
    const r = await Promise.race([network.catch(() => null), slow]);
    return ours(r) ? r.clone() : cached;
  })());
});
