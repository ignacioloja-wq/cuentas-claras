/* Reportes: resultado del período, balance, más vendidos y exportación. */
(function () {
  'use strict';
  const CC = window.CC, { h, $ } = CC, D = CC.datos, C = CC.conta;
  const fila = (t, v, clase) => h`<tr class="${clase || ''}"><td>${t}</td><td class="n ${v < 0 ? 'rojo' : ''}">${$(v)}</td></tr>`;
  const usd = (c) => Math.round(c) / 100;
  const enFechas = (t) => D.todos(t).filter((x) => CC.enRango(x.fecha, CC.rango)).sort((a, b) => -CC.porFecha(a, b));
  const quien = (t, id) => (D.uno(t, id) || {}).nombre || '';

  CC.vistas.reportes = {
    html() {
      const r = C.resultado(CC.rango);
      const b = C.balance();
      const conf = D.config();
      return h`${CC.titulo('Reportes', h`<button type="button" class="boton" data-a="imprimir">Imprimir</button>`)}${CC.filtroFechas()}
      <p class="solo-papel">${conf.nombre} ${conf.ruc ? `RUC ${conf.ruc}` : ''}. Del ${CC.fecha(CC.rango.desde)} al ${CC.fecha(CC.rango.hasta)}.</p>
      <div class="dos"><section><h2>¿Gané o perdí?</h2><table class="estado"><tbody>
        ${fila('Ventas', r.total)}${r.iva ? fila('IVA cobrado, que no es suyo', -r.iva) : ''}${fila('Costo de lo vendido', -r.costo)}${fila('Ganancia en ventas', r.bruta, 'sub')}
        ${r.categorias.map(([c, m]) => fila(c, -m))}${r.otros ? fila('Otros ingresos', r.otros) : ''}${r.ajustes ? fila(r.ajustes < 0 ? 'Mercadería perdida o dañada' : 'Mercadería sobrante', r.ajustes) : ''}${r.caja ? fila(r.caja < 0 ? 'Faltante de caja' : 'Sobrante de caja', r.caja) : ''}
        ${fila(r.utilidad < 0 ? 'Pérdida del período' : 'Ganancia del período', r.utilidad, 'total')}</tbody></table>
        ${conf.cobraIva ? h`<p class="nota">IVA en ventas ${$(r.iva)}, menos IVA en compras ${$(r.ivaCompras)}: ${$(r.iva - r.ivaCompras)}.</p>` : ''}</section>
      <section><h2>Lo que tiene la tienda hoy</h2><table class="estado"><tbody>${b.tiene.map(([t, v]) => fila(t, v))}${fila('Total que tiene', b.totalTiene, 'sub')}${b.debe.map(([t, v]) => fila(t, -v))}${fila('Lo que es suyo', b.patrimonio, 'total')}</tbody></table></section></div>
      <h2>Lo más vendido</h2>${CC.tabla([{ t: 'Producto', f: (p) => p.nombre }, { t: 'Cantidad', n: 1, f: (p) => CC.cant(p.cant) }, { t: 'Vendió', n: 1, f: (p) => $(p.total) }, { t: 'Ganó', n: 1, f: (p) => h`<span class="${p.ganancia < 0 ? 'rojo' : ''}">${$(p.ganancia)}</span>` }], C.masVendidos(CC.rango).slice(0, 20), 'No hay ventas en estas fechas.')}
      <section class="noimprime"><h2>Pasar a Excel</h2><p>Descarga los datos de las fechas elegidas en un archivo que abre Excel o Google Sheets.</p><div class="acciones izq">${[['ventas', 'Ventas'], ['compras', 'Compras'], ['dinero', 'Dinero'], ['productos', 'Productos'], ['clientes', 'Fiados']].map(([k, t]) => h`<button type="button" class="boton" data-a="csv" data-k="${k}">${t}</button>`)}</div></section>`;
    },
    acciones: {
      imprimir: () => window.print(),
      csv: (el) => {
        const d = C.deudas();
        const filas = {
          ventas: () => [['Número', 'Fecha', 'Estado', 'Pago', 'Cliente', 'Producto', 'Cantidad', 'Precio', 'Subtotal', 'Descuento de la venta', 'IVA de la venta', 'Total de la venta'],
            ...enFechas('ventas').flatMap((v) => v.items.map((i, k) => [v.numero, CC.fechaHora(v.fecha), v.anulada ? 'Anulada' : 'Válida', CC.metodos[v.pago], quien('clientes', v.clienteId), i.nombre, i.cant, usd(i.precio), usd(i.precio * i.cant), k ? '' : usd(v.descuento), k ? '' : usd(v.iva), k ? '' : usd(v.total)]))],
          compras: () => [['Número', 'Fecha', 'Estado', 'Pago', 'Proveedor', 'Nota', 'Producto', 'Cantidad', 'Costo', 'IVA de la compra', 'Total de la compra'],
            ...enFechas('compras').flatMap((v) => v.items.map((i, k) => [v.numero, CC.fechaHora(v.fecha), v.anulada ? 'Anulada' : 'Válida', CC.metodos[v.pago], quien('proveedores', v.proveedorId), v.nota, i.nombre, i.cant, usd(i.total), k ? '' : usd(v.iva), k ? '' : usd(v.total)]))],
          dinero: () => [['Fecha', 'Concepto', 'Cuenta', 'Entró', 'Salió'], ...C.flujos().filter((f) => CC.enRango(f.fecha, CC.rango)).reverse().map((f) => [CC.fechaHora(f.fecha), f.concepto, f.cuenta, f.monto > 0 ? usd(f.monto) : 0, f.monto < 0 ? usd(-f.monto) : 0])],
          productos: () => [['Código', 'Producto', 'Categoría', 'Unidad', 'Costo', 'Precio', 'Hay', 'Valor al costo'], ...CC.activos('productos').map((p) => [p.codigo, p.nombre, p.categoria, p.unidad, Math.round(p.costo * 100) / 10000, usd(p.precio), p.stock, usd(p.stock * p.costo)])],
          clientes: () => [['Cliente', 'Teléfono', 'Debe'], ...CC.activos('clientes').map((c) => [c.nombre, c.telefono, usd(d.clientes.get(c.id) || 0)])],
        }[el.dataset.k]();
        CC.csv(`${el.dataset.k}-${CC.dia()}.csv`, filas);
      },
    },
  };
})();
