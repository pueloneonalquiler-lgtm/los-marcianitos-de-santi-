/* Service worker de AREA 51 Club
   - La página: siempre busca la versión nueva en internet y, si no hay conexión, usa la copia guardada.
   - Librerías y fuentes (Supabase JS, Google Fonts): se guardan para que la web y los juegos funcionen sin internet.
   - Los datos (pedidos, stickers, premios) van siempre directo a Supabase: sin conexión se envían después. */
const CACHE = 'area51-v41';
const BASICS = ['./', './index.html', './manifest.json', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/favicon-64.png', './icons/ufo-512.png', './icons/icon-maskable-512.png'];
const CDN = ['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
  'https://fonts.googleapis.com/css2?family=Black+Ops+One&family=Special+Elite&family=Fredoka:wght@500;600;700&family=Nunito:wght@400;600;800&display=swap'];
const CDN_HOSTS = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(BASICS).catch(() => {});
    await Promise.all(CDN.map(u => fetch(u, {mode: 'cors'}).then(r => r.ok && c.put(u, r)).catch(() => {})));
  }));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Librerías y fuentes: usa la copia guardada al instante y la actualiza de fondo
  if (CDN_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== self.location.origin) return;   // Supabase, WhatsApp, QR, etc. van directo
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
