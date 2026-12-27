/* Productos e inventario. */
(function () {
  'use strict';
  const CC = window.CC, { h, $ } = CC, D = CC.datos;
  let q = '';
  const lista = () => {
    const l = CC.activos('productos').filter((p) => CC.normal(`${p.nombre} ${p.codigo} ${p.categoria}`).includes(CC.normal(q)));
    return CC.tabla([
      { t: 'Producto', f: (p) => h`<strong>${p.nombre}</strong><small>${[p.categoria, p.codigo && `código ${p.codigo}`].filter(Boolean).join(', ')}</small>` },
      { t: 'Costo', n: 1, f: (p) => CC.costo(p.costo) },
      { t: 'Precio', n: 1, f: (p) => $(p.precio) },
      { t: 'Gana', n: 1, f: (p) => { const c = D.config(); const g = p.precio / (c.cobraIva && p.iva ? 1 + c.tasaIva / 100 : 1) - p.costo; return h`<span class="${g < 0 ? 'rojo' : ''}">${CC.costo(Math.round(g))}</span>`; } },
      { t: 'Hay', n: 1, f: (p) => h`<span class="${p.stock <= (p.minimo || 0) ? 'rojo' : ''}">${CC.cant(p.stock)}</span>` },
      { t: '', n: 1, f: (p) => h`<button type="button" class="chico" data-a="editar" data-id="${p.id}">Editar</button> <button type="button" class="chico" data-a="contar" data-id="${p.id}">Contar</button> <button type="button" class="chico" data-a="quitar" data-id="${p.id}">Quitar</button>` },
    ], l, q ? `Ningún producto coincide con «${q}».` : 'Todavía no hay productos. Agregue el primero con su precio y su costo.');
  };
  const editar = (p) => {
    const c = D.config();
    const num = (x) => (x === undefined ? '' : CC.plano(x).replace(/\./g, ''));
    CC.formulario({
      titulo: p ? 'Editar producto' : 'Agregar producto',
      campos: [
        { n: 'nombre', l: 'Nombre', v: p && p.nombre, req: true, ayuda: 'Incluya el tamaño. Por ejemplo: Arroz 1 libra.' },
        { n: 'precio', l: 'Precio de venta', t: 'dinero', v: p && num(p.precio), req: true, corto: true },
        { n: 'costo', l: 'Costo por unidad', t: 'cantidad', v: p && String(Math.round(p.costo * 100) / 10000).replace('.', ','), req: true, corto: true, ayuda: 'Lo que usted paga.' },
        ...(p ? [] : [{ n: 'stock', l: 'Cuántos tiene ahora', t: 'cantidad', corto: true }]),
        { n: 'minimo', l: 'Avisar cuando queden', t: 'cantidad', v: p ? CC.cant(p.minimo || 0).replace(/\./g, '') : '', corto: true },
        { n: 'unidad', l: 'Se vende por', t: 'lista', op: CC.unidades.map((u) => [u, u]), v: p ? p.unidad : 'unidad', corto: true },
        { n: 'categoria', l: 'Categoría', v: p && p.categoria, corto: true },
        { n: 'codigo', l: 'Código de barras', v: p && p.codigo, ayuda: 'Puede llenarlo con un lector.' },
        ...(c.cobraIva ? [{ n: 'iva', l: `El precio incluye IVA (${CC.cant(c.tasaIva)} %)`, t: 'si', v: p ? p.iva : true }] : []),
      ],
      boton: 'Guardar producto',
      alGuardar: async (v) => {
        const otros = CC.activos('productos').filter((x) => !p || x.id !== p.id);
        if (otros.some((x) => CC.normal(x.nombre) === CC.normal(v.nombre))) throw new Error('Ya existe un producto con ese nombre.');
        if (v.codigo && otros.some((x) => x.codigo === v.codigo)) throw new Error('Otro producto ya tiene ese código de barras.');
        const costo = Math.round(v.costo * 1e6) / 1e4; // de dólares a centavos, con fracciones
        // Si no se tocó el costo, se conserva el promedio exacto
        const mismo = p && Math.abs(costo - p.costo) < 0.0051;
        await D.guardar([{ t: 'productos', v: { ...(p || { id: CC.uid(), activo: true, iva: true }), ...v, costo: mismo ? p.costo : costo, stock: p ? p.stock : CC.red3(v.stock) } }]);
        CC.pintar();
        CC.aviso('Producto guardado');
      },
    });
  };
  CC.vistas.productos = {
    editar,
    html: () => h`${CC.titulo('Productos', h`<button type="button" class="boton fuerte" data-a="nuevo">Agregar producto</button>`)}
      <p class="resumen">Mercadería en la tienda, al costo: <strong>${$(CC.conta.valorInventario())}</strong></p>
      <input type="search" id="bp" class="noimprime" placeholder="Buscar producto" aria-label="Buscar producto" value="${q}"><div id="lp">${lista()}</div>`,
    montar(r) { r.querySelector('#bp').oninput = (e) => { q = e.target.value; r.querySelector('#lp').innerHTML = lista().s; }; },
    acciones: {
      nuevo: () => editar(),
      editar: (el) => editar(D.uno('productos', el.dataset.id)),
      contar: (el) => {
        const p = D.uno('productos', el.dataset.id);
        CC.formulario({
          titulo: `Contar ${p.nombre}`, intro: `Según el sistema hay ${CC.cant(p.stock)}. Si falta o sobra, la diferencia se anota como pérdida o sobrante.`,
          campos: [{ n: 'contado', l: 'Cuántos hay en realidad', t: 'cantidad', req: true, corto: true }, { n: 'nota', l: 'Motivo', ayuda: 'Por ejemplo: se dañó, se venció, consumo de la casa.' }],
          boton: 'Guardar conteo', alGuardar: async (v) => { await CC.op.ajustarStock(p.id, CC.red3(v.contado), v.nota); CC.pintar(); CC.aviso('Conteo guardado'); },
        });
      },
      quitar: (el) => {
        const p = D.uno('productos', el.dataset.id);
        if (p.stock > 0) return CC.aviso(`Todavía hay ${CC.cant(p.stock)} de ${p.nombre}. Use «Contar» y ponga 0 antes de quitarlo.`, true);
        CC.confirmar(`Quitar ${p.nombre}`, 'Ya no aparecerá para vender. Las ventas pasadas se conservan.', 'Quitar producto', async () => { await D.guardar([{ t: 'productos', v: { ...p, activo: false } }]); CC.pintar(); });
      },
    },
  };
})();
