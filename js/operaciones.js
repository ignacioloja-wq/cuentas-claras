/* Acciones que cambian los datos. Cada una valida y guarda todo junto. */
(function () {
  'use strict';
  const CC = window.CC;
  const D = CC.datos;
  const C = CC.conta;
  const exigir = (ok, texto) => { if (!ok) throw new Error(texto); };
  const siguiente = (t) => D.todos(t).reduce((m, x) => Math.max(m, x.numero || 0), 0) + 1;

  // Devuelve los productos con el stock cambiado: signo -1 al vender, +1 al devolver.
  // Lo devuelto regresa con el costo que tenía al venderse, para que las cuentas cuadren.
  const moverStock = (items, signo) => {
    const p = new Map();
    items.forEach((i) => {
      const actual = i.pid && (p.get(i.pid) || D.uno('productos', i.pid));
      if (!actual) return;
      const costo = signo > 0 ? C.costoPromedio(actual.stock, actual.costo, i.cant, i.cant * i.costo) : actual.costo;
      p.set(i.pid, { ...actual, costo, stock: CC.red3(actual.stock + signo * i.cant) });
    });
    return [...p.values()].map((v) => ({ t: 'productos', v }));
  };

  CC.op = {
    async vender({ items, descuento = 0, pago, clienteId = '', recibido = null, abono = 0, abonoMetodo = 'efectivo', fecha = CC.ahora() }) {
      exigir(items.length, 'Agregue al menos un producto a la cuenta.');
      exigir(items.every((i) => i.cant > 0), 'Todas las cantidades deben ser mayores que cero.');
      const conf = D.config();
      const tasaIva = conf.cobraIva ? conf.tasaIva : 0;
      const limpios = items.map((i) => ({ pid: i.pid || '', nombre: i.nombre, unidad: i.unidad || 'unidad', cant: i.cant, precio: i.precio, costo: i.costo, iva: !!(tasaIva && i.iva) }));
      const t = C.calcularVenta(limpios, descuento, tasaIva);
      exigir(descuento >= 0 && descuento <= t.bruto, 'El descuento no puede ser mayor que la cuenta.');
      exigir(pago !== 'fiado' || D.uno('clientes', clienteId), 'Elija a qué cliente le fía.');
      exigir(pago !== 'efectivo' || recibido === null || recibido >= t.total, 'El dinero recibido no alcanza para pagar la cuenta.');
      exigir(pago !== 'fiado' || (abono >= 0 && abono <= t.total), 'El abono no puede ser mayor que la cuenta.');
      const venta = { id: CC.uid(), numero: siguiente('ventas'), fecha, items: limpios, ...t, tasaIva, pago, clienteId: pago === 'fiado' ? clienteId : '', recibido: pago === 'efectivo' ? recibido : null, abono: pago === 'fiado' ? abono : 0, anulada: false };
      const cambios = [{ t: 'ventas', v: venta }, ...moverStock(limpios, -1)];
      if (venta.abono) cambios.push({ t: 'movimientos', v: { id: CC.uid(), fecha, tipo: 'cobro', monto: abono, metodo: abonoMetodo, clienteId, ventaId: venta.id, nota: `al llevar la venta n.º ${venta.numero}` } });
      await D.guardar(cambios);
      return venta;
    },

    async anularVenta(id) {
      const v = D.uno('ventas', id);
      exigir(v && !v.anulada, 'Esa venta ya está anulada.');
      const abonos = D.todos('movimientos').filter((m) => m.ventaId === id).map((m) => ({ t: 'movimientos', borrar: m.id }));
      await D.guardar([{ t: 'ventas', v: { ...v, anulada: true } }, ...moverStock(v.items, 1), ...abonos]);
    },

    async comprar({ items, iva = 0, pago, proveedorId = '', nota = '', fecha = CC.ahora() }) {
      exigir(items.length, 'Agregue al menos un producto a la compra.');
      exigir(items.every((i) => i.cant > 0 && i.total >= 0), 'Revise las cantidades y los costos.');
      exigir(iva >= 0, 'El IVA no puede ser negativo.');
      exigir(pago !== 'credito' || D.uno('proveedores', proveedorId), 'Para comprar a crédito, elija el proveedor.');
      const prods = new Map();
      items.forEach((i) => {
        const p = prods.get(i.pid) || D.uno('productos', i.pid);
        prods.set(i.pid, { ...p, costo: C.costoPromedio(p.stock, p.costo, i.cant, i.total), stock: CC.red3(p.stock + i.cant) });
      });
      const compra = {
        id: CC.uid(), numero: siguiente('compras'), fecha, proveedorId, pago, nota, iva,
        items: items.map((i) => ({ pid: i.pid, nombre: D.uno('productos', i.pid).nombre, cant: i.cant, total: i.total })),
        total: C.suma(items, (i) => i.total) + iva, anulada: false,
      };
      await D.guardar([{ t: 'compras', v: compra }, ...[...prods.values()].map((v) => ({ t: 'productos', v }))]);
      return compra;
    },

    async anularCompra(id) {
      const c = D.uno('compras', id);
      exigir(c && !c.anulada, 'Esa compra ya está anulada.');
      const prods = new Map();
      c.items.forEach((i) => {
        const p = prods.get(i.pid) || D.uno('productos', i.pid);
        if (!p) return;
        const stock = CC.red3(p.stock - i.cant);
        const valor = p.stock * p.costo - i.total;
        prods.set(i.pid, { ...p, stock, costo: stock > 0 && valor > 0 ? valor / stock : p.costo });
      });
      await D.guardar([{ t: 'compras', v: { ...c, anulada: true } }, ...[...prods.values()].map((v) => ({ t: 'productos', v }))]);
    },

    // Conteo físico: la diferencia se registra como pérdida o sobrante
    async ajustarStock(pid, contado, nota) {
      const p = D.uno('productos', pid);
      exigir(Number.isFinite(contado) && contado >= 0, 'Escriba cuántos hay en realidad.');
      const cant = CC.red3(contado - p.stock);
      exigir(cant !== 0, 'La cantidad es la misma que ya está registrada.');
      await D.guardar([
        { t: 'productos', v: { ...p, stock: contado } },
        { t: 'movimientos', v: { id: CC.uid(), fecha: CC.ahora(), tipo: 'ajuste', pid, cant, valor: Math.round(cant * p.costo), monto: 0, nota } },
      ]);
    },

    async mover(m) {
      exigir(m.monto > 0, 'Escriba un valor mayor que cero.');
      if (m.tipo === 'cobro' || m.tipo === 'pago') {
        const d = C.deudas();
        const saldo = (m.tipo === 'cobro' ? d.clientes.get(m.clienteId) : d.proveedores.get(m.proveedorId)) || 0;
        exigir(m.monto <= saldo, `La deuda es de ${CC.$(Math.max(saldo, 0))}. El valor no puede ser mayor.`);
      }
      await D.guardar([{ t: 'movimientos', v: { id: CC.uid(), fecha: CC.ahora(), metodo: 'efectivo', nota: '', ...m } }]);
    },
    borrarMovimiento: (id) => D.guardar([{ t: 'movimientos', borrar: id }]),

    async cuadrarCaja(contado, nota) {
      exigir(Number.isFinite(contado) && contado >= 0, 'Escriba cuánto dinero contó.');
      const esperado = C.saldos().caja;
      const c = { id: CC.uid(), fecha: CC.ahora(), esperado, contado, diferencia: contado - esperado, nota };
      await D.guardar([{ t: 'cierres', v: c }]);
      return c;
    },
    borrarCuadre: (id) => D.guardar([{ t: 'cierres', borrar: id }]),
  };
})();
