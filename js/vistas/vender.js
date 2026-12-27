/* Vender: buscar productos, armar la cuenta y cobrar. */
(function () {
  'use strict';
  const CC = window.CC, { h, $ } = CC, D = CC.datos, C = CC.conta;
  const vacia = () => ({ items: [], descuento: '', pago: 'efectivo', clienteId: '', recibido: '', abono: '' });
  let cuenta = vacia();
  let buscado = '';
  let cobrando = false;

  const totales = () => {
    const conf = D.config();
    const desc = CC.leerDinero(cuenta.descuento) || 0;
    return C.calcularVenta(cuenta.items, desc, conf.cobraIva ? conf.tasaIva : 0);
  };

  const encontrados = () => {
    const q = CC.normal(buscado);
    const l = CC.activos('productos');
    if (q) return l.filter((p) => q.split(/\s+/).every((t) => CC.normal(`${p.nombre} ${p.codigo} ${p.categoria}`).includes(t)));
    // Sin búsqueda: primero lo que más se vende este mes
    const m = new Map();
    const desde = CC.sumarDias(CC.dia(), -30);
    C.ventas().forEach((v) => v.fecha >= desde && v.items.forEach((i) => m.set(i.pid, (m.get(i.pid) || 0) + 1)));
    return l.sort((a, b) => (m.get(b.id) || 0) - (m.get(a.id) || 0));
  };

  const enCuenta = (pid) => C.suma(cuenta.items.filter((i) => i.pid === pid), (i) => i.cant || 0);

  const pintarProductos = () => {
    const l = encontrados();
    const n = document.getElementById('estante');
    if (!n) return;
    n.innerHTML = (l.length
      ? h`${l.slice(0, 60).map((p) => h`<button type="button" class="producto" data-a="agregar" data-id="${p.id}"><span class="nom">${p.nombre}</span><span class="pre">${$(p.precio)}</span><span class="sto ${p.stock <= 0 ? 'rojo' : ''}">${p.stock <= 0 ? 'Sin stock' : `Hay ${CC.cant(p.stock)}`}${p.unidad !== 'unidad' ? `, por ${p.unidad}` : ''}</span></button>`)}`
      : h`<p class="vacio">${buscado ? `No hay productos que coincidan con «${buscado}».` : 'Todavía no hay productos. Agréguelos en Productos o use «Venta sin producto».'}</p>`).s;
  };

  const pintarTotal = () => {
    const t = totales();
    const n = document.getElementById('total');
    if (!n) return;
    const rec = CC.leerDinero(cuenta.recibido);
    const ab = CC.leerDinero(cuenta.abono) || 0;
    n.innerHTML = h`<div class="etiqueta"><span>Total</span><strong>${$(t.total)}</strong></div>
      ${cuenta.pago === 'efectivo' && Number.isFinite(rec) && t.total > 0 ? h`<p class="vuelto ${rec < t.total ? 'rojo' : ''}">${rec < t.total ? 'Faltan' : 'Vuelto'} <strong>${$(Math.abs(rec - t.total))}</strong></p>` : ''}
      ${cuenta.pago === 'fiado' ? h`<p class="vuelto">Queda debiendo <strong>${$(t.total - ab)}</strong></p>` : ''}`.s;
    const b = document.getElementById('cobrar');
    b.textContent = cuenta.pago === 'fiado' ? 'Fiar esta cuenta' : `Cobrar ${$(t.total)}`;
    b.disabled = !cuenta.items.length || cobrando;
    cuenta.items.forEach((i, k) => {
      const s = document.querySelector(`[data-sub="${k}"]`);
      if (s) s.textContent = $(Math.round(i.precio * (i.cant || 0)));
    });
  };

  const pintarCuenta = () => {
    const n = document.getElementById('cuenta');
    if (!n) return;
    n.innerHTML = h`${cuenta.items.length ? h`<ul class="items">${cuenta.items.map((i, k) => {
      const p = i.pid && D.uno('productos', i.pid);
      const falta = p && enCuenta(i.pid) > p.stock;
      return h`<li><span class="nom">${i.nombre}${falta ? h`<small class="rojo">Solo hay ${CC.cant(Math.max(p.stock, 0))} registrados</small>` : h`<small>${$(i.precio)} por ${i.unidad}</small>`}</span>
        <span class="paso"><button type="button" data-a="menos" data-k="${k}" aria-label="Quitar uno de ${i.nombre}">−</button><input inputmode="decimal" data-cant="${k}" value="${i.cant ? CC.cant(i.cant).replace(/\./g, '') : ''}" aria-label="Cantidad de ${i.nombre}"><button type="button" data-a="mas" data-k="${k}" aria-label="Agregar uno de ${i.nombre}">+</button></span>
        <strong data-sub="${k}">${$(Math.round(i.precio * (i.cant || 0)))}</strong>
        <button type="button" class="quitar" data-a="quitar" data-k="${k}" aria-label="Quitar ${i.nombre} de la cuenta">✕</button></li>`;
    })}</ul>` : h`<p class="vacio">La cuenta está vacía. Toque un producto para agregarlo.</p>`}
    <fieldset class="pagos"><legend>¿Cómo paga?</legend>${['efectivo', 'transferencia', 'tarjeta', 'fiado'].map((m) => h`<label><input type="radio" name="pago" value="${m}" ${cuenta.pago === m ? h`checked` : ''}><span>${CC.metodos[m]}</span></label>`)}</fieldset>
    <div class="campos">
    ${cuenta.pago === 'fiado' ? h`<div class="campo"><label for="v_cli">Cliente</label><div class="junto"><select id="v_cli" data-v="clienteId"><option value="">Elija un cliente</option>${CC.activos('clientes').map((c) => h`<option value="${c.id}" ${c.id === cuenta.clienteId ? h`selected` : ''}>${c.nombre}</option>`)}</select><button type="button" class="boton" data-a="nuevoCliente">Nuevo</button></div></div>
      <div class="campo corto"><label for="v_ab">Abona ahora, en efectivo</label><input id="v_ab" data-v="abono" inputmode="decimal" placeholder="0,00" value="${cuenta.abono}"></div>` : ''}
    ${cuenta.pago === 'efectivo' ? h`<div class="campo corto"><label for="v_rec">Con cuánto paga</label><input id="v_rec" data-v="recibido" inputmode="decimal" placeholder="0,00" value="${cuenta.recibido}"></div>` : ''}
    <div class="campo corto"><label for="v_des">Descuento</label><input id="v_des" data-v="descuento" inputmode="decimal" placeholder="0,00" value="${cuenta.descuento}"></div></div>`.s;
    pintarTotal();
  };

  const agregar = (p) => {
    const ya = cuenta.items.find((i) => i.pid && i.pid === p.id);
    if (ya) ya.cant = CC.red3((ya.cant || 0) + 1);
    else cuenta.items.push({ pid: p.id, nombre: p.nombre, unidad: p.unidad, precio: p.precio, costo: p.costo, iva: p.iva, cant: 1 });
    pintarCuenta();
  };

  CC.vistas.vender = {
    html: () => h`${CC.titulo('Vender', h`<button type="button" class="boton" data-a="libre">Venta sin producto</button>`)}
      <div class="mostrador"><section aria-label="Productos"><form id="buscar" role="search"><input type="search" id="q" placeholder="Busque por nombre o pase el lector de códigos" aria-label="Buscar producto" value="${buscado}" autocomplete="off"></form><div id="estante"></div></section>
      <section class="caja" aria-label="Cuenta"><h2>Cuenta</h2><div id="cuenta"></div><div id="total" aria-live="polite"></div><button type="button" class="boton fuerte enorme" id="cobrar" data-a="cobrar">Cobrar</button></section></div>`,
    montar(raiz) {
      // Los precios pudieron cambiar en otra pantalla
      cuenta.items.forEach((i) => { const p = i.pid && D.uno('productos', i.pid); if (p) Object.assign(i, { nombre: p.nombre, precio: p.precio, costo: p.costo, iva: p.iva, unidad: p.unidad }); });
      pintarProductos();
      pintarCuenta();
      const q = raiz.querySelector('#q');
      if (matchMedia('(hover:hover)').matches) q.focus();
      q.oninput = () => { buscado = q.value; pintarProductos(); };
      raiz.querySelector('#buscar').onsubmit = (e) => {
        e.preventDefault();
        const cod = q.value.trim();
        if (!cod) return;
        const exacto = CC.activos('productos').find((p) => p.codigo && p.codigo === cod);
        const l = encontrados();
        const p = exacto || (l.length === 1 ? l[0] : null);
        if (p) { agregar(p); q.value = buscado = ''; pintarProductos(); } else CC.aviso(l.length ? 'Hay varios parecidos. Toque el que quiere.' : `Ningún producto tiene ese código o nombre: ${cod}`, true);
      };
      const caja = raiz.querySelector('.caja');
      caja.addEventListener('input', (e) => {
        const t = e.target;
        if (t.dataset.cant !== undefined) {
          const n = CC.leerNumero(t.value);
          cuenta.items[t.dataset.cant].cant = n > 0 ? CC.red3(n) : 0;
          pintarTotal();
        } else if (t.dataset.v) { cuenta[t.dataset.v] = t.value; pintarTotal(); }
      });
      caja.addEventListener('change', (e) => {
        if (e.target.name === 'pago') { cuenta.pago = e.target.value; pintarCuenta(); caja.querySelector(`[value=${cuenta.pago}]`).focus(); }
      });
    },
    acciones: {
      agregar: (el) => agregar(D.uno('productos', el.dataset.id)),
      mas: (el) => { const i = cuenta.items[el.dataset.k]; i.cant = CC.red3((i.cant || 0) + 1); pintarCuenta(); },
      menos: (el) => { const i = cuenta.items[el.dataset.k]; i.cant = CC.red3((i.cant || 0) - 1); if (i.cant <= 0) cuenta.items.splice(el.dataset.k, 1); pintarCuenta(); },
      quitar: (el) => { cuenta.items.splice(el.dataset.k, 1); pintarCuenta(); },
      nuevoCliente: () => CC.editarPersona('clientes', null, (c) => { cuenta.clienteId = c.id; pintarCuenta(); }),
      libre: () => CC.formulario({
        titulo: 'Venta sin producto', intro: 'Para algo que no está en su lista. No descuenta inventario.',
        campos: [{ n: 'nombre', l: 'Qué vende', req: true }, { n: 'precio', l: 'Precio', t: 'dinero', req: true, corto: true }, { n: 'costo', l: 'Cuánto le costó', t: 'dinero', corto: true, ayuda: 'Si lo deja vacío, todo cuenta como ganancia.' }, ...(D.config().cobraIva ? [{ n: 'iva', l: 'El precio incluye IVA', t: 'si', v: true }] : [])],
        boton: 'Agregar a la cuenta',
        alGuardar: async (v) => { if (!v.precio) throw new Error('Escriba un precio mayor que cero.'); cuenta.items.push({ pid: '', unidad: 'unidad', cant: 1, iva: false, ...v }); pintarCuenta(); },
      }),
      cobrar: async () => {
        if (cobrando) return;
        const num = (t) => { const n = t.trim() ? CC.leerDinero(t) : 0; if (!Number.isFinite(n)) throw new Error('Revise los valores escritos: hay uno que no es un número.'); return n; };
        cobrando = true;
        pintarTotal();
        try {
          const v = await CC.op.vender({ items: cuenta.items, descuento: num(cuenta.descuento), pago: cuenta.pago, clienteId: cuenta.clienteId, recibido: cuenta.pago === 'efectivo' && cuenta.recibido.trim() ? num(cuenta.recibido) : null, abono: cuenta.pago === 'fiado' ? num(cuenta.abono) : 0 });
          cuenta = vacia();
          buscado = '';
          cobrando = false;
          CC.pintar();
          CC.verVenta(v, v.pago === 'fiado' ? 'Cuenta fiada' : 'Venta cobrada');
        } catch (e) { cobrando = false; pintarTotal(); CC.aviso(e.message, true); }
      },
    },
  };
})();
