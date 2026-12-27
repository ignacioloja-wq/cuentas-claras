/* Compras de mercadería y proveedores. */
(function () {
  'use strict';
  const CC = window.CC, { h, $ } = CC, D = CC.datos, C = CC.conta;
  const prov = (id) => (D.uno('proveedores', id) || {}).nombre || 'Sin proveedor';

  const nueva = () => {
    if (!CC.activos('productos').length) return CC.aviso('Primero agregue los productos que va a comprar, en Productos.', true);
    const items = [];
    let elegido = '';
    const conf = D.config();
    const d = CC.ventana('Registrar compra', h`<form class="linea"><div class="campo"><label for="k_p">Producto</label><input id="k_p" list="k_l" autocomplete="off" placeholder="Escriba el nombre o el código"><datalist id="k_l">${CC.activos('productos').map((p) => h`<option value="${p.nombre}"></option>`)}</datalist></div>
      <div class="campo corto"><label for="k_c">Cantidad</label><input id="k_c" inputmode="decimal"></div><div class="campo corto"><label for="k_t">Costo de todo</label><input id="k_t" inputmode="decimal" placeholder="0,00"></div><button class="boton">Agregar</button></form>
      <p class="nota">Si una caja de 24 costó $12, escriba cantidad 24 y costo 12. El costo por unidad se calcula solo.</p><div id="k_i"></div>
      <div class="campos"><div class="campo"><label for="k_v">Proveedor</label><div class="junto"><select id="k_v"></select><button type="button" class="boton" id="k_n">Nuevo</button></div></div>
      <div class="campo corto"><label for="k_m">Cómo paga</label><select id="k_m"><option value="efectivo">Efectivo de la caja</option><option value="transferencia">Transferencia</option><option value="credito">A crédito</option></select></div>
      ${conf.cobraIva ? h`<div class="campo corto"><label for="k_iva">IVA de la factura</label><input id="k_iva" inputmode="decimal" placeholder="0,00"><small>Arriba escriba los costos sin IVA.</small></div>` : ''}
      <div class="campo"><label for="k_o">Número de factura o nota</label><input id="k_o" maxlength="200"></div></div>
      <p class="error" role="alert" hidden></p><div class="acciones"><button type="button" class="boton" data-cerrar>Cancelar</button><button type="button" class="boton fuerte" id="k_g">Registrar compra</button></div>`, true);
    const el = (id) => d.querySelector('#' + id);
    const error = (t) => { const e = d.querySelector('.error'); e.textContent = t; e.hidden = !t; };
    const iva = () => (el('k_iva') && el('k_iva').value.trim() ? CC.leerDinero(el('k_iva').value) : 0);
    const pintar = () => {
      el('k_i').innerHTML = h`${items.length ? h`<table><tbody>${items.map((i, k) => h`<tr><td>${CC.cant(i.cant)} × ${D.uno('productos', i.pid).nombre}<small>${CC.costo(i.total / i.cant)} cada uno</small></td><td class="n">${$(i.total)}</td><td class="n"><button type="button" class="chico" data-q="${k}">Quitar</button></td></tr>`)}</tbody></table>` : ''}
        <div class="etiqueta"><span>Total</span><strong>${$(C.suma(items, (i) => i.total) + (iva() || 0))}</strong></div>`.s;
    };
    const provs = () => { el('k_v').innerHTML = h`<option value="">Sin proveedor</option>${CC.activos('proveedores').map((p) => h`<option value="${p.id}" ${p.id === elegido ? h`selected` : ''}>${p.nombre}</option>`)}`.s; };
    pintar();
    provs();
    el('k_p').focus();
    el('k_v').onchange = (e) => (elegido = e.target.value);
    if (el('k_iva')) el('k_iva').oninput = pintar;
    el('k_n').onclick = () => CC.editarPersona('proveedores', null, (p) => { elegido = p.id; provs(); });
    el('k_i').onclick = (e) => { if (e.target.dataset.q) { items.splice(e.target.dataset.q, 1); pintar(); } };
    const agregar = () => {
      const t = el('k_p').value.trim();
      const p = CC.activos('productos').find((x) => CC.normal(x.nombre) === CC.normal(t) || (x.codigo && x.codigo === t));
      const cant = CC.red3(CC.leerNumero(el('k_c').value));
      const total = CC.leerDinero(el('k_t').value);
      if (!p) throw new Error('Elija un producto de la lista. Si es nuevo, primero agréguelo en Productos.');
      if (!(cant > 0)) throw new Error('Escriba la cantidad.');
      if (!(total >= 0)) throw new Error('Escriba cuánto costó todo.');
      items.push({ pid: p.id, cant, total });
      ['k_p', 'k_c', 'k_t'].forEach((x) => (el(x).value = ''));
      pintar();
    };
    d.querySelector('.linea').onsubmit = (e) => {
      e.preventDefault();
      error('');
      // El lector de códigos manda Enter: pasar a la cantidad
      if (el('k_p').value.trim() && !el('k_c').value) return el('k_c').focus();
      if (el('k_c').value && !el('k_t').value) return el('k_t').focus();
      try { agregar(); el('k_p').focus(); } catch (x) { error(x.message); }
    };
    el('k_g').onclick = async () => {
      const b = el('k_g');
      error('');
      b.disabled = true;
      try {
        if (el('k_p').value.trim()) agregar(); // línea escrita sin pulsar Agregar
        if (!Number.isFinite(iva())) throw new Error('Revise el IVA: no es un número.');
        const c = await CC.op.comprar({ items, iva: iva(), pago: el('k_m').value, proveedorId: elegido, nota: el('k_o').value.trim() });
        d.close();
        CC.pintar();
        CC.aviso(`Compra n.º ${c.numero} registrada`);
      } catch (x) { error(x.message); b.disabled = false; }
    };
  };

  CC.vistas.compras = {
    html() {
      const l = D.todos('compras').filter((v) => CC.enRango(v.fecha, CC.rango)).sort((a, b) => CC.porFecha(a, b) || b.numero - a.numero);
      const deudas = C.deudas().proveedores;
      return h`${CC.titulo('Compras', h`<button type="button" class="boton" data-a="proveedor">Agregar proveedor</button><button type="button" class="boton fuerte" data-a="nueva">Registrar compra</button>`)}
        ${CC.filtroFechas()}<p class="resumen">Compró <strong>${$(C.suma(l.filter((c) => !c.anulada), (c) => c.total))}</strong> en mercadería</p>
        ${CC.tabla([
          { t: 'N.º', f: (c) => c.numero }, { t: 'Fecha', f: (c) => CC.fechaHora(c.fecha) },
          { t: 'Proveedor', f: (c) => h`${prov(c.proveedorId)}<small>${c.nota}</small>` },
          { t: 'Productos', f: (c) => c.items.map((i) => `${CC.cant(i.cant)} ${i.nombre}`).join(', ') },
          { t: 'Pago', f: (c) => (c.anulada ? 'Anulada' : CC.metodos[c.pago]) }, { t: 'Total', n: 1, f: (c) => $(c.total) },
          { t: '', n: 1, f: (c) => (c.anulada ? '' : h`<button type="button" class="chico" data-a="anular" data-id="${c.id}">Anular</button>`) },
        ], l, 'No hay compras en estas fechas.')}
        <h2>Proveedores</h2>${CC.tabla([
          { t: 'Nombre', f: (p) => h`<strong>${p.nombre}</strong><small>${[p.telefono, p.nota].filter(Boolean).join(', ')}</small>` },
          { t: 'Le debo', n: 1, f: (p) => $(deudas.get(p.id) || 0) },
          { t: '', n: 1, f: (p) => h`${(deudas.get(p.id) || 0) > 0 ? h`<button type="button" class="chico" data-a="pagar" data-id="${p.id}">Pagar</button> ` : ''}<button type="button" class="chico" data-a="cuenta" data-id="${p.id}">Ver cuenta</button> <button type="button" class="chico" data-a="editar" data-id="${p.id}">Editar</button>` },
        ], CC.activos('proveedores'), 'Todavía no hay proveedores. Agréguelos para comprar a crédito.')}`;
    },
    acciones: {
      nueva,
      proveedor: () => CC.editarPersona('proveedores'),
      editar: (el) => CC.editarPersona('proveedores', D.uno('proveedores', el.dataset.id)),
      cuenta: (el) => CC.verCuenta('proveedores', el.dataset.id),
      pagar: (el) => CC.abonar('pago', el.dataset.id),
      anular: (el) => {
        const c = D.uno('compras', el.dataset.id);
        CC.confirmar(`Anular la compra n.º ${c.numero}`, `Los productos salen del inventario y los ${$(c.total)} dejan de contar.`, 'Anular compra', async () => { await CC.op.anularCompra(c.id); CC.pintar(); CC.aviso('Compra anulada'); });
      },
    },
  };
})();
