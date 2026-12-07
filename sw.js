const CACHE = 'rutina-v3';
const FILES = ['./', './index.html', './estilos.css', './app.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];

// Netlify puede redirigir (/index.html -> /). Una respuesta "redirigida" guardada
// en caché rompe la carga sin internet, así que la copiamos limpia.
async function limpia(res) {
  if (!res.redirected) return res;
  const body = await res.blob();
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    for (const f of FILES) {
      const res = await fetch(f, { cache: 'reload' });
      if (!res.ok) throw new Error('No se pudo guardar ' + f);
      await c.put(f, await limpia(res));
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== location.origin) return;

  e.respondWith((async () => {
    const c = await caches.open(CACHE);

    // Páginas: con internet, la versión nueva; sin internet, la guardada.
    if (req.mode === 'navigate') {
      try {
        const res = await fetch(req);
        if (res.ok) c.put('./index.html', await limpia(res.clone()));
        return res;
      } catch (err) {
        return (await c.match('./index.html')) || (await c.match('./')) || Response.error();
      }
    }

    // Archivos: se sirve lo guardado y se actualiza en segundo plano.
    const guardado = await c.match(req, { ignoreSearch: true });
    const red = fetch(req).then(async r => {
      if (r.ok) await c.put(req, await limpia(r.clone()));
      return r;
    }).catch(() => null);
    e.waitUntil(red);
    return guardado || (await red) || Response.error();
  })());
});