/* Offline schedule: isolate caches by registration scope; never cache a failed response. */
const ROOT = new URL(self.registration.scope);
const PREFIX = 'campus-schedule:' + ROOT.href + ':';
const CACHE = PREFIX + 'v2';
const ASSETS = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg',
  'icon-192.png', 'icon-512.png', 'data.enc.json'];
const urls = new Map(ASSETS.map(p => [new URL(p, ROOT).href, p]));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    // Keep unrelated apps' caches (even the legacy unscoped cache) untouched.
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE)
      .map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
async function validResponse(response, kind) {
  if (!response.ok || response.type === 'opaque') return false;
  if (kind !== 'data.enc.json') return true;
  try {
    const value = await response.clone().json();
    return !!value && ['salt','iv','ct'].every(k => typeof value[k] === 'string' && value[k].length);
  } catch { return false; }
}
async function networkFirst(request, canonical, kind) {
  const cache = await caches.open(CACHE);
  let response;
  try {
    response = await fetch(request);
    if (await validResponse(response, kind)) {
      try { await cache.put(canonical, response.clone()); } catch { /* intentional no-op */ }
      return response;
    }
  } catch { /* intentional no-op */ }
  const saved = await cache.match(canonical);
  // Never serve HTML in response to the encrypted-data endpoint.
  const fallback = kind === './' || kind === 'index.html'
    ? await cache.match(new URL('index.html', ROOT).href) : undefined;
  return saved || fallback || response || new Response(null, { status: 503, statusText: 'Offline' });
}
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== ROOT.origin || !url.pathname.startsWith(ROOT.pathname)) return;
  url.search = ''; url.hash = '';
  const canonical = url.href;
  const kind = urls.get(canonical);
  if (!kind) return;
  if (kind === './' || kind === 'index.html' || kind === 'data.enc.json') {
    event.respondWith(networkFirst(request, canonical, kind));
  } else {
    event.respondWith(caches.open(CACHE).then(cache => cache.match(canonical).then(saved => saved || fetch(request))));
  }
});
