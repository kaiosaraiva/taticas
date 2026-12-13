/* Service worker da Prancheta tática: deixa o app abrir sem internet.
   Ao publicar uma versão nova do app, aumente o número em VERSAO. */
const VERSAO = 'prancheta-v5';
const NUCLEO = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(NUCLEO)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return;
  const fonte = u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';
  if (u.origin !== location.origin && !fonte) return;
  e.respondWith(responder(e));
});

/* Responde do cache na hora e atualiza o cache em segundo plano. */
async function responder(e) {
  const r = e.request;
  const c = await caches.open(VERSAO);
  let guardado = await c.match(r, { ignoreSearch: true });
  if (!guardado && r.mode === 'navigate') guardado = await c.match('index.html');
  const rede = fetch(r).then(res => {
    if (res && (res.ok || res.type === 'opaque')) c.put(r, res.clone());
    return res;
  }).catch(() => null);
  if (guardado) { e.waitUntil(rede); return guardado; }
  return (await rede) || Response.error();
}
