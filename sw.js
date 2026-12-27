/* Permite usar el programa sin internet.
   Con internet pide siempre la versión más nueva; sin internet usa la copia guardada.
   Las cuentas NO se guardan aquí: están en la base de datos del navegador. */
const PREFIJO = 'cuentas-claras-';
const COPIA = PREFIJO + 'v1';
const ARCHIVOS = [
  './', 'index.html', 'manifest.webmanifest', 'css/estilos.css', 'css/imprimir.css',
  'fuentes/gabarito.woff2', 'fuentes/atkinson.woff2', 'iconos/icono.svg', 'iconos/icono-192.png', 'iconos/icono-512.png',
  'js/nucleo.js', 'js/datos.js', 'js/contabilidad.js', 'js/operaciones.js', 'js/interfaz.js', 'js/ejemplo.js', 'js/app.js',
  ...['inicio', 'vender', 'ventas', 'productos', 'compras', 'fiados', 'dinero', 'reportes', 'ajustes'].map((v) => `js/vistas/${v}.js`),
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(COPIA).then((c) => c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((l) => Promise.all(l.filter((n) => n.startsWith(PREFIJO) && n !== COPIA).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const copia = await caches.open(COPIA);
    try {
      const r = await fetch(e.request, { cache: 'no-cache' });
      if (r.ok) e.waitUntil(copia.put(e.request, r.clone()));
      return r;
    } catch (x) {
      return (await copia.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && (await copia.match('index.html'))) || Response.error();
    }
  })());
});
