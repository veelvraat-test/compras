/* test.compras service worker – generated at build time (see vite.config.ts).
 * Caches the app shell for offline use. A new version waits until the user
 * taps "Odśwież" in the app (no surprise reloads). */
const VERSION = '5e27e4ee4e1e';
const APP = 'test.compras';
const CACHE = `${APP}-${VERSION}`;
const ASSETS = ["./","./icons/apple-touch-icon.png","./icons/favicon-32.png","./icons/icon-192.png","./icons/icon-512.png","./icons/icon-maskable-192.png","./icons/icon-maskable-512.png","./icons/icon-maskable.svg","./icons/icon.svg","./icons/shortcut-zakup-192.png","./icons/shortcut-zakup-96.png","./icons/shortcut-zakup.svg","./index.html","./manifest.webmanifest"];

self.addEventListener('install', (event) => {
  // `cache: 'reload'` bypasses the HTTP cache, so a new version never stores stale files.
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(`${APP}-`) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data && event.data.type === 'GET_VERSION') event.ports[0]?.postMessage(VERSION);
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // /<app>/test/ inside this worker's scope is the old test address (the test
  // build moved to veelvraat-test.github.io): it leads to the new one and has a
  // worker of its own that retires the old test app. Leave it to the network,
  // also /<app>/test without the slash (the server redirects it to test/).
  const testPath = new URL('test', self.registration.scope).pathname;
  if (url.pathname === testPath || url.pathname.startsWith(`${testPath}/`)) return;
  // Manifest and icons: network first. Android reads them to build and update
  // the home-screen icon; serving an old release's copies from the cache would
  // keep a stale icon. Offline, the cached copy is still used.
  if (url.pathname.endsWith('.webmanifest') || url.pathname.includes('/icons/')) {
    event.respondWith(
      fetch(req, { cache: 'no-cache' }).catch(() =>
        caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true })).then((hit) => hit || Response.error()),
      ),
    );
    return;
  }
  // App shell: serve the cached version of this release; the page itself is the
  // entry point, so navigations fall back to the cached index.html.
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const shell = await cache.match('./');
        if (shell) return shell;
      }
      return fetch(req);
    }),
  );
});
