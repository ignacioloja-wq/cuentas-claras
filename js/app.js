/* Arranque: menú, cambio de pantalla y modo sin internet. */
(function () {
  'use strict';
  const CC = window.CC, { h } = CC;
  const MENU = [
    ['inicio', 'Inicio', 'M3 11l9-7 9 7v9h-6v-6H9v6H3z'], ['vender', 'Vender', 'M3 5h3l2 10h10l3-7H7M9 20h.01M17 20h.01'],
    ['fiados', 'Fiados', 'M5 3h14v18H5zM9 3v18M12 8h4M12 12h4'], ['productos', 'Productos', 'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8'],
    ['dinero', 'Dinero', 'M2 6h20v12H2zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5M6 12h.01M18 12h.01'], ['compras', 'Compras', 'M2 6h12v10H2zM14 10h4l4 3v3h-8M6 19h.01M17 19h.01'],
    ['ventas', 'Ventas', 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6'], ['reportes', 'Reportes', 'M4 20h16M7 20v-7M12 20V5M17 20v-10'],
    ['ajustes', 'Ajustes', 'M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4'],
  ];
  const icono = (d) => h`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const enlace = ([r, t, i], clase) => h`<a href="#/${r}" data-r="${r}" class="${clase || ''}">${icono(i)}<span>${t}</span></a>`;
  const raiz = document.getElementById('contenido');
  let actual = '';

  document.getElementById('menu').innerHTML = h`${MENU.map((m, i) => enlace(m, i > 3 ? 'extra' : ''))}<button type="button" id="mas">${icono('M5 12h.01M12 12h.01M19 12h.01')}<span>Más</span></button>`.s;
  document.getElementById('mas').onclick = () => {
    const d = CC.ventana('Más opciones', h`<nav class="mas">${MENU.slice(4).map((m) => enlace(m))}</nav>`);
    d.querySelector('nav').onclick = (e) => { if (e.target.closest('a')) d.close(); };
  };

  CC.pintar = () => {
    const r = location.hash.replace('#/', '');
    const nueva = CC.vistas[r] ? r : 'inicio';
    const vista = CC.vistas[nueva];
    const conf = CC.datos.config();
    CC.simbolo = conf.simbolo;
    document.getElementById('tienda').textContent = conf.nombre || 'Su tienda';
    raiz.innerHTML = h`<div class="vista v-${nueva}">${vista.html()}</div>`.s;
    if (vista.montar) vista.montar(raiz);
    document.querySelectorAll('#menu a').forEach((a) => (a.dataset.r === nueva ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    document.getElementById('mas').classList.toggle('activo', MENU.findIndex((m) => m[0] === nueva) > 3);
    document.title = `${MENU.find((m) => m[0] === nueva)[1]} | Cuentas Claras`;
    if (nueva !== actual) scrollTo(0, 0);
    actual = nueva;
  };

  raiz.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-a]');
    if (!el || el.disabled) return;
    const f = CC.vistas[actual].acciones[el.dataset.a] || CC.accionesComunes[el.dataset.a];
    try { if (f) await f(el); } catch (x) { CC.aviso(x.message, true); }
  });

  (async () => {
    await CC.datos.abrir(() => { if (!document.querySelector('dialog[open]')) CC.pintar(); });
    addEventListener('hashchange', () => {
      document.querySelectorAll('dialog[open]').forEach((d) => d.close());
      CC.pintar();
    });
    CC.pintar();
    if (!CC.datos.persistente) {
      const n = document.getElementById('sin-guardar');
      n.hidden = false;
    } else if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  })();
})();
