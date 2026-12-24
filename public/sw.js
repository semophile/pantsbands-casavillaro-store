/* Keeps the shop on the phone: the second visit opens at once on any hosting. */
const SHELL = 'shell-v1';
const MEDIA = 'media-v1';
const MEDIA_LIMIT = 700;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== MEDIA).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  ),
);

async function save(name, key, res) {
  if (!res.ok) return;
  const cache = await caches.open(name);
  await cache.put(key, res);
  if (name !== MEDIA) return;
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - MEDIA_LIMIT)).map((k) => cache.delete(k)));
}

const load = (e, name, key) =>
  fetch(e.request).then((res) => {
    e.waitUntil(save(name, key, res.clone()));
    return res;
  });

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;

  // Files whose name changes together with their content.
  if (/\/(media|assets|fonts)\//.test(url.pathname)) {
    const name = url.pathname.includes('/media/') ? MEDIA : SHELL;
    e.respondWith(caches.match(url.pathname).then((hit) => hit || load(e, name, url.pathname)));
    return;
  }

  // Stock must be fresh, but a slow network must not hold the shop.
  if (url.pathname.includes('/data/')) {
    e.respondWith(
      caches.match(url.pathname).then((hit) => {
        const net = load(e, SHELL, url.pathname);
        if (!hit) return net;
        e.waitUntil(net.catch(() => undefined));
        return Promise.race([net.catch(() => hit), new Promise((ok) => setTimeout(() => ok(hit), 1500))]);
      }),
    );
    return;
  }

  // The page, logos and the Telegram script: show what we have, refresh for the next visit.
  const key = e.request.mode === 'navigate' ? new URL('./', self.registration.scope).pathname : url.pathname;
  e.respondWith(
    caches.match(key).then((hit) => {
      const net = load(e, SHELL, key);
      if (!hit) return net;
      e.waitUntil(net.catch(() => undefined));
      return hit;
    }),
  );
});
