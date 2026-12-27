/* Historial de ventas. */
(function () {
  'use strict';
  const CC = window.CC, { h, $ } = CC, D = CC.datos;
  CC.vistas.ventas = {
    html() {
      const l = D.todos('ventas').filter((v) => CC.enRango(v.fecha, CC.rango)).sort((a, b) => CC.porFecha(a, b) || b.numero - a.numero);
      const buenas = l.filter((v) => !v.anulada);
      return h`${CC.titulo('Ventas')}${CC.filtroFechas()}
        <p class="resumen">${buenas.length === 1 ? '1 venta' : `${buenas.length} ventas`} por <strong>${$(CC.conta.suma(buenas, (v) => v.total))}</strong></p>
        ${CC.tabla([
          { t: 'N.º', f: (v) => v.numero },
          { t: 'Fecha', f: (v) => CC.fechaHora(v.fecha) },
          { t: 'Productos', f: (v) => v.items.map((i) => `${CC.cant(i.cant)} ${i.nombre}`).join(', ') },
          { t: 'Pago', f: (v) => (v.anulada ? 'Anulada' : v.pago === 'fiado' ? `Fiado a ${(D.uno('clientes', v.clienteId) || {}).nombre || 'cliente'}` : CC.metodos[v.pago]) },
          { t: 'Total', n: 1, f: (v) => $(v.total) },
          { t: '', n: 1, f: (v) => h`<button type="button" class="chico" data-a="ver" data-id="${v.id}">Ver</button>${v.anulada ? '' : h` <button type="button" class="chico" data-a="anular" data-id="${v.id}">Anular</button>`}` },
        ], l, 'No hay ventas en estas fechas.')}`;
    },
    acciones: {
      ver: (el) => CC.verVenta(D.uno('ventas', el.dataset.id)),
      anular: (el) => {
        const v = D.uno('ventas', el.dataset.id);
        CC.confirmar(`Anular la venta n.º ${v.numero}`, `Los productos vuelven al inventario y los ${$(v.total)} dejan de contar. La venta queda en la lista como anulada.`, 'Anular venta', async () => { await CC.op.anularVenta(v.id); CC.pintar(); CC.aviso('Venta anulada'); });
      },
    },
  };
})();
