/* Cálculos contables. Solo leen datos y devuelven resultados: no guardan nada. */
(function () {
  'use strict';
  const CC = window.CC;
  const D = CC.datos;
  const suma = (l, f) => l.reduce((a, x) => a + f(x), 0);

  // Precio con IVA incluido. El descuento se reparte en proporción.
  const calcularVenta = (items, descuento, tasa) => {
    const linea = (i) => Math.round(i.precio * i.cant);
    const bruto = suma(items, linea);
    const conIva = suma(items.filter((i) => i.iva), linea);
    const gravado = conIva - (bruto ? Math.round((descuento * conIva) / bruto) : 0);
    const iva = tasa ? gravado - Math.round(gravado / (1 + tasa / 100)) : 0;
    return { bruto, descuento, total: bruto - descuento, iva, costo: suma(items, (i) => Math.round(i.costo * i.cant)) };
  };

  // Costo promedio ponderado al recibir mercadería
  const costoPromedio = (stock, costo, cant, totalCompra) =>
    stock <= 0 ? totalCompra / cant : (stock * costo + totalCompra) / (stock + cant);

  const ventas = () => D.todos('ventas').filter((v) => !v.anulada);
  const compras = () => D.todos('compras').filter((c) => !c.anulada);
  const cuenta = (metodo) => (metodo === 'efectivo' ? 'caja' : 'banco');

  const TIPOS = {
    gasto: ['Gasto', -1], ingreso: ['Otro ingreso', 1], cobro: ['Abono de cliente', 1], pago: ['Pago a proveedor', -1],
    aporte: ['Aporte del dueño', 1], retiro: ['Retiro del dueño', -1], iva: ['Pago de IVA', -1],
  };

  // Todo lo que entró o salió de caja y banco
  const flujos = () => {
    const r = [];
    const nombre = (t, id) => (D.uno(t, id) || {}).nombre || '';
    ventas().forEach((v) => v.pago !== 'fiado' &&
      r.push({ fecha: v.fecha, concepto: `Venta n.º ${v.numero}`, cuenta: cuenta(v.pago), monto: v.total }));
    compras().forEach((c) => c.pago !== 'credito' &&
      r.push({ fecha: c.fecha, concepto: `Compra n.º ${c.numero}${c.proveedorId ? ' a ' + nombre('proveedores', c.proveedorId) : ''}`, cuenta: cuenta(c.pago), monto: -c.total }));
    D.todos('movimientos').forEach((m) => {
      if (m.tipo === 'traslado') {
        const aBanco = m.sentido === 'banco';
        const x = { fecha: m.fecha, concepto: aBanco ? 'Depósito de caja al banco' : 'Retiro del banco a caja', id: m.id };
        r.push({ ...x, cuenta: 'caja', monto: aBanco ? -m.monto : m.monto }, { ...x, cuenta: 'banco', monto: aBanco ? m.monto : -m.monto });
      } else if (TIPOS[m.tipo]) {
        const [t, signo] = TIPOS[m.tipo];
        const quien = m.clienteId ? nombre('clientes', m.clienteId) : m.proveedorId ? nombre('proveedores', m.proveedorId) : '';
        const detalle = [m.categoria, quien, m.nota].filter(Boolean).join(', ');
        r.push({ fecha: m.fecha, concepto: detalle ? `${t}: ${detalle}` : t, cuenta: cuenta(m.metodo), monto: signo * m.monto, id: m.id });
      }
    });
    D.todos('cierres').forEach((c) => r.push({
      fecha: c.fecha, cuenta: 'caja', monto: c.diferencia, cierre: c.id,
      concepto: `Cuadre de caja: ${c.diferencia === 0 ? 'cuadró exacto' : c.diferencia > 0 ? 'sobró dinero' : 'faltó dinero'}`,
    }));
    return r.sort(CC.porFecha);
  };

  const saldos = () => {
    const s = { caja: 0, banco: 0 };
    flujos().forEach((f) => (s[f.cuenta] += f.monto));
    return s;
  };

  // Cuánto debe cada cliente (positivo) y cuánto se debe a cada proveedor
  const deudas = () => {
    const cli = new Map();
    const pro = new Map();
    const mas = (m, id, n) => m.set(id, (m.get(id) || 0) + n);
    ventas().forEach((v) => v.pago === 'fiado' && mas(cli, v.clienteId, v.total));
    compras().forEach((c) => c.pago === 'credito' && mas(pro, c.proveedorId, c.total));
    D.todos('movimientos').forEach((m) => {
      if (m.tipo === 'cobro') mas(cli, m.clienteId, -m.monto);
      if (m.tipo === 'pago') mas(pro, m.proveedorId, -m.monto);
    });
    const totales = (m) => ({
      debe: suma([...m.values()].filter((x) => x > 0), (x) => x),
      favor: -suma([...m.values()].filter((x) => x < 0), (x) => x),
    });
    return { clientes: cli, proveedores: pro, porCobrar: totales(cli), porPagar: totales(pro) };
  };

  const cuentaDe = (tipo, id) => {
    const esCli = tipo === 'clientes';
    const docs = esCli
      ? ventas().filter((v) => v.pago === 'fiado' && v.clienteId === id).map((v) => ({ fecha: v.fecha, texto: `Fiado, venta n.º ${v.numero}`, monto: v.total }))
      : compras().filter((c) => c.pago === 'credito' && c.proveedorId === id).map((c) => ({ fecha: c.fecha, texto: `Compra a crédito n.º ${c.numero}`, monto: c.total }));
    D.todos('movimientos')
      .filter((m) => (esCli ? m.tipo === 'cobro' && m.clienteId === id : m.tipo === 'pago' && m.proveedorId === id))
      .forEach((m) => docs.push({ fecha: m.fecha, texto: esCli ? 'Abono' : 'Pago', monto: -m.monto }));
    let saldo = 0;
    // A la misma hora, primero la deuda y después el abono
    return docs.sort((a, b) => -CC.porFecha(a, b) || b.monto - a.monto).map((d) => ({ ...d, saldo: (saldo += d.monto) }));
  };

  // Estado de resultados del período
  const resultado = (rango) => {
    const vs = ventas().filter((v) => CC.enRango(v.fecha, rango));
    const cs = compras().filter((v) => CC.enRango(v.fecha, rango));
    const ms = D.todos('movimientos').filter((m) => CC.enRango(m.fecha, rango));
    const total = suma(vs, (v) => v.total);
    const iva = suma(vs, (v) => v.iva);
    const netas = total - iva;
    const costo = suma(vs, (v) => v.costo);
    const categorias = {};
    ms.filter((m) => m.tipo === 'gasto').forEach((m) => {
      const c = m.categoria || 'Otros';
      categorias[c] = (categorias[c] || 0) + m.monto;
    });
    const gastos = suma(Object.values(categorias), (x) => x);
    const otros = suma(ms.filter((m) => m.tipo === 'ingreso'), (m) => m.monto);
    const ajustes = suma(ms.filter((m) => m.tipo === 'ajuste'), (m) => m.valor);
    const caja = suma(D.todos('cierres').filter((c) => CC.enRango(c.fecha, rango)), (c) => c.diferencia);
    return {
      cuantas: vs.length, total, iva, netas, costo, bruta: netas - costo,
      categorias: Object.entries(categorias).sort((a, b) => b[1] - a[1]), gastos, otros, ajustes, caja,
      utilidad: netas - costo - gastos + otros + ajustes + caja,
      ivaCompras: suma(cs, (c) => c.iva || 0), compras: suma(cs, (c) => c.total),
    };
  };

  const valorInventario = () =>
    suma(D.todos('productos').filter((p) => p.activo !== false && p.stock > 0), (p) => Math.round(p.stock * p.costo));

  // Lo que la tienda tiene, lo que debe y lo que queda (al momento)
  const balance = () => {
    const s = saldos();
    const d = deudas();
    const iva = suma(ventas(), (v) => v.iva) - suma(compras(), (c) => c.iva || 0) -
      suma(D.todos('movimientos').filter((m) => m.tipo === 'iva'), (m) => m.monto);
    const tiene = [['Dinero en caja', s.caja], ['Dinero en banco', s.banco], ['Mercadería, al costo', valorInventario()], ['Fiados por cobrar', d.porCobrar.debe]];
    if (d.porPagar.favor) tiene.push(['Saldo a favor con proveedores', d.porPagar.favor]);
    if (iva < 0) tiene.push(['IVA a favor', -iva]);
    const debe = [['Deuda con proveedores', d.porPagar.debe]];
    if (d.porCobrar.favor) debe.push(['Saldo a favor de clientes', d.porCobrar.favor]);
    if (iva > 0) debe.push(['IVA por pagar', iva]);
    const t = suma(tiene, (x) => x[1]);
    const p = suma(debe, (x) => x[1]);
    return { tiene, debe, totalTiene: t, totalDebe: p, patrimonio: t - p, iva };
  };

  const masVendidos = (rango) => {
    const m = new Map();
    ventas().filter((v) => CC.enRango(v.fecha, rango)).forEach((v) => {
      const factor = v.bruto ? v.total / v.bruto : 1; // reparte el descuento
      v.items.forEach((i) => {
        const k = i.pid || 'libre:' + i.nombre;
        const f = m.get(k) || { nombre: i.nombre, unidad: i.unidad, cant: 0, total: 0, ganancia: 0 };
        const bruto = i.precio * i.cant * factor;
        const neto = i.iva && v.tasaIva ? bruto / (1 + v.tasaIva / 100) : bruto;
        f.nombre = (i.pid && D.uno('productos', i.pid) || i).nombre;
        f.cant += i.cant;
        f.total += bruto;
        f.ganancia += neto - i.costo * i.cant;
        m.set(k, f);
      });
    });
    return [...m.values()].sort((a, b) => b.total - a.total);
  };

  const bajoStock = () =>
    D.todos('productos').filter((p) => p.activo !== false && p.stock <= (p.minimo || 0)).sort((a, b) => a.stock - b.stock);

  CC.conta = { calcularVenta, costoPromedio, ventas, compras, flujos, saldos, deudas, cuentaDe, resultado, valorInventario, balance, masVendidos, bajoStock, suma };
})();
