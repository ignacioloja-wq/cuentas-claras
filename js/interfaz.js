/* Piezas de pantalla compartidas: ventanas, formularios, avisos, filtros. */
(function () {
  'use strict';
  const CC = window.CC;
  const { h } = CC;
  CC.vistas = {};

  CC.aviso = (texto, malo) => {
    const n = document.createElement('div');
    n.className = 'aviso' + (malo ? ' malo' : '');
    n.textContent = texto;
    // Dentro de la ventana abierta, para que no quede tapado por ella
    const destino = document.querySelector('dialog[open] .avisos') || document.getElementById('avisos');
    destino.append(n);
    setTimeout(() => n.remove(), malo ? 7000 : 3500);
  };

  // Abre una ventana. Devuelve el <dialog>, que se elimina al cerrarse.
  CC.ventana = (titulo, cuerpo, ancha) => {
    const d = document.createElement('dialog');
    if (ancha) d.className = 'ancha';
    d.setAttribute('aria-label', titulo);
    d.innerHTML = h`<header><h2>${titulo}</h2><button type="button" class="cerrar" data-cerrar aria-label="Cerrar">✕</button></header><div class="cuerpo">${cuerpo}</div><div class="avisos" role="status"></div>`.s;
    d.addEventListener('click', (e) => { if (e.target.closest('[data-cerrar]')) d.close(); });
    d.addEventListener('close', () => d.remove());
    document.body.append(d);
    d.showModal();
    return d;
  };

  const campo = (c) => {
    const id = 'c_' + c.n;
    const ayuda = c.ayuda ? h`<small id="${id}_a">${c.ayuda}</small>` : '';
    const desc = c.ayuda ? h`aria-describedby="${id}_a"` : '';
    const req = c.req ? h`required` : '';
    if (c.t === 'si') return h`<label class="casilla"><input type="checkbox" name="${c.n}" ${c.v ? h`checked` : ''}> <span>${c.l}${ayuda}</span></label>`;
    let control;
    if (c.t === 'lista') {
      control = h`<select id="${id}" name="${c.n}" ${req} ${desc}>${c.op.map(([v, l]) => h`<option value="${v}" ${v === c.v ? h`selected` : ''}>${l}</option>`)}</select>`;
    } else {
      const numero = c.t === 'dinero' || c.t === 'cantidad';
      control = h`<input id="${id}" name="${c.n}" value="${c.v ?? ''}" ${req} ${desc} autocomplete="off" type="${c.t === 'tel' ? 'tel' : 'text'}" ${numero ? h`inputmode="decimal" placeholder="0,00"` : ''} maxlength="200">`;
    }
    return h`<div class="campo${c.corto ? ' corto' : ''}"><label for="${id}">${c.l}</label>${control}${ayuda}</div>`;
  };

  /* Formulario en ventana. alGuardar recibe los valores ya convertidos;
     si lanza un Error, el mensaje se muestra y la ventana sigue abierta. */
  CC.formulario = ({ titulo, intro, campos, boton, peligro, alGuardar }) => {
    const d = CC.ventana(titulo, h`<form novalidate>${intro ? h`<p>${intro}</p>` : ''}<div class="campos">${campos.map(campo)}</div><p class="error" role="alert" hidden></p><div class="acciones"><button type="button" class="boton" data-cerrar>Cancelar</button><button class="boton ${peligro ? 'peligro' : 'fuerte'}">${boton}</button></div></form>`);
    const f = d.querySelector('form');
    const primero = f.querySelector('input:not([type=checkbox]),select');
    if (primero) { primero.focus(); if (primero.select) primero.select(); }
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const b = f.querySelector('.acciones .boton:last-child');
      if (b.disabled) return;
      const error = f.querySelector('.error');
      error.hidden = true;
      b.disabled = true;
      try {
        const v = {};
        campos.forEach((c) => {
          const el = f.elements[c.n];
          if (c.t === 'si') { v[c.n] = el.checked; return; }
          const texto = el.value.trim();
          const falla = (m) => { el.focus(); throw new Error(m); };
          if (c.req && !texto) falla(`Falta llenar: ${c.l.toLowerCase()}.`);
          if (c.t === 'dinero' || c.t === 'cantidad') {
            v[c.n] = !texto ? 0 : c.t === 'dinero' ? CC.leerDinero(texto) : CC.leerNumero(texto);
            if (!Number.isFinite(v[c.n]) || v[c.n] < 0) falla(`Revise el número en: ${c.l.toLowerCase()}.`);
          } else v[c.n] = texto;
        });
        await alGuardar(v);
        d.close();
      } catch (x) {
        error.textContent = x.message;
        error.hidden = false;
      }
      b.disabled = false;
    });
    return d;
  };

  CC.confirmar = (titulo, texto, boton, accion) =>
    CC.formulario({ titulo, intro: texto, campos: [], boton, peligro: true, alGuardar: accion });

  /* ---------- Rango de fechas, compartido entre pantallas ---------- */
  const hoy = CC.dia();
  CC.rango = { desde: hoy.slice(0, 8) + '01', hasta: hoy };
  const atajos = () => {
    const d = CC.dia();
    const sem = (new Date().getDay() + 6) % 7;
    return { Hoy: d, 'Esta semana': CC.sumarDias(d, -sem), 'Este mes': d.slice(0, 8) + '01', 'Este año': d.slice(0, 5) + '01-01' };
  };
  CC.filtroFechas = () => h`<div class="filtro noimprime">
    <div class="atajos">${Object.entries(atajos()).map(([n, d]) => h`<button type="button" class="chico" data-a="_atajo" data-d="${d}" aria-pressed="${CC.rango.desde === d && CC.rango.hasta === CC.dia()}">${n}</button>`)}</div>
    <label>Desde <input type="date" data-rango="desde" value="${CC.rango.desde}"></label>
    <label>Hasta <input type="date" data-rango="hasta" value="${CC.rango.hasta}"></label></div>`;
  CC.accionesComunes = {
    _atajo: (el) => { CC.rango = { desde: el.dataset.d, hasta: CC.dia() }; CC.pintar(); },
  };
  document.addEventListener('change', (e) => {
    const k = e.target.dataset && e.target.dataset.rango;
    if (!k || !e.target.value) return;
    CC.rango[k] = e.target.value;
    if (CC.rango.desde > CC.rango.hasta) CC.rango[k === 'desde' ? 'hasta' : 'desde'] = e.target.value;
    CC.pintar();
  });

  /* ---------- Tablas ---------- */
  const TOPE = 400;
  // cols: [{ t:'Título', n:true si es número, f: fila => contenido }]
  CC.tabla = (cols, filas, vacio) => {
    if (!filas.length) return h`<p class="vacio">${vacio}</p>`;
    return h`<div class="marco"><table><thead><tr>${cols.map((c) => h`<th scope="col" class="${c.n ? 'n' : ''}">${c.t}</th>`)}</tr></thead>
      <tbody>${filas.slice(0, TOPE).map((f) => h`<tr class="${f.anulada ? 'anulada' : ''}">${cols.map((c) => h`<td class="${c.n ? 'n' : ''}">${c.f(f)}</td>`)}</tr>`)}</tbody></table></div>
      ${filas.length > TOPE ? h`<p class="nota">Se muestran ${TOPE} de ${filas.length}. Acorte las fechas o busque para ver el resto.</p>` : ''}`;
  };
  CC.titulo = (t, botones) => h`<div class="titulo"><h1>${t}</h1>${botones ? h`<div class="acciones noimprime">${botones}</div>` : ''}</div>`;

  /* ---------- Comprobante ---------- */
  CC.comprobante = (v) => {
    const c = CC.datos.config();
    const cliente = v.clienteId && CC.datos.uno('clientes', v.clienteId);
    return h`<div class="recibo"><strong class="nombre">${c.nombre || 'Mi tienda'}</strong>
      ${c.ruc ? h`<span>RUC ${c.ruc}</span>` : ''}${c.direccion ? h`<span>${c.direccion}</span>` : ''}${c.telefono ? h`<span>Tel. ${c.telefono}</span>` : ''}
      <span>Venta n.º ${v.numero}, ${CC.fechaHora(v.fecha)}</span>${cliente ? h`<span>Cliente: ${cliente.nombre}</span>` : ''}
      ${v.anulada ? h`<strong>ANULADA</strong>` : ''}
      <table><tbody>${v.items.map((i) => h`<tr><td>${CC.cant(i.cant)} × ${i.nombre}</td><td class="n">${CC.$(Math.round(i.precio * i.cant))}</td></tr>`)}
      ${v.descuento ? h`<tr><td>Descuento</td><td class="n">${CC.$(-v.descuento)}</td></tr>` : ''}
      <tr class="total"><td>Total</td><td class="n">${CC.$(v.total)}</td></tr>
      ${v.iva ? h`<tr><td>Incluye IVA ${CC.cant(v.tasaIva)} %</td><td class="n">${CC.$(v.iva)}</td></tr>` : ''}
      <tr><td>Pago</td><td class="n">${CC.metodos[v.pago]}</td></tr>
      ${v.recibido !== null && v.recibido !== undefined ? h`<tr><td>Recibido</td><td class="n">${CC.$(v.recibido)}</td></tr><tr><td>Vuelto</td><td class="n">${CC.$(v.recibido - v.total)}</td></tr>` : ''}
      ${v.abono ? h`<tr><td>Abonó</td><td class="n">${CC.$(v.abono)}</td></tr><tr><td>Queda debiendo de esta cuenta</td><td class="n">${CC.$(v.total - v.abono)}</td></tr>` : ''}</tbody></table>
      <span>${c.mensaje}</span><small>Recibo interno. No reemplaza a la factura ni a la nota de venta.</small></div>`;
  };
  CC.verVenta = (v, titulo) => {
    const d = CC.ventana(titulo || `Venta n.º ${v.numero}`, h`${CC.comprobante(v)}<div class="acciones"><button type="button" class="boton" data-imp>Imprimir</button><button type="button" class="boton fuerte" data-cerrar>Listo</button></div>`);
    d.querySelector('[data-imp]').onclick = () => {
      document.getElementById('papel').innerHTML = CC.comprobante(v).s;
      document.body.classList.add('imprime-recibo');
      window.print();
      document.body.classList.remove('imprime-recibo');
    };
    d.querySelector('.acciones .fuerte').focus();
  };

  CC.editarPersona = (tabla, p, alTerminar) => {
    const uno = tabla === 'clientes' ? 'cliente' : 'proveedor';
    CC.formulario({
      titulo: p ? `Editar ${uno}` : `Nuevo ${uno}`,
      campos: [
        { n: 'nombre', l: 'Nombre', v: p && p.nombre, req: true },
        { n: 'telefono', l: 'Teléfono', t: 'tel', v: p && p.telefono },
        { n: 'nota', l: 'Nota', v: p && p.nota, ayuda: tabla === 'clientes' ? 'Por ejemplo: vive en la esquina.' : 'Por ejemplo: pasa los martes.' },
      ],
      boton: `Guardar ${uno}`,
      alGuardar: async (v) => {
        const repetido = CC.datos.todos(tabla).some((x) => x.activo !== false && CC.normal(x.nombre) === CC.normal(v.nombre) && (!p || x.id !== p.id));
        if (repetido) throw new Error(`Ya existe un ${uno} con ese nombre. Agregue un apellido o un apodo.`);
        const nuevo = { ...(p || { id: CC.uid(), activo: true }), ...v };
        await CC.datos.guardar([{ t: tabla, v: nuevo }]);
        alTerminar ? alTerminar(nuevo) : CC.pintar();
      },
    });
  };
  CC.activos = (t) => CC.datos.todos(t).filter((x) => x.activo !== false).sort(CC.porNombre);
})();
