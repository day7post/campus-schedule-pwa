/* Service Worker：壳文件缓存优先保证离线打开，数据文件网络优先保证更新及时 */
const CACHE = 'campus-schedule-v1';
const ASSETS = ['./', 'index.html', 'manifest.webmanifest',
                'icon.svg', 'data.enc.json'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  const isDataOrPage = url.pathname.endsWith('data.enc.json')
                    || url.pathname.endsWith('index.html')
                    || url.pathname.endsWith('/');
  if (isDataOrPage) {
    /* 网络优先：联网拿到最新数据/页面并刷新缓存，断网回退缓存 */
    e.respondWith(
      fetch(e.request)
        .then(r => {
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
          return r;
        })
        .catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
    );
  } else {
    /* 图标等静态资源：缓存优先 */
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
  }
});
