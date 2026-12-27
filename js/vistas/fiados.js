/* Fiados: clientes, lo que deben y sus abonos. */
(function () {
  'use strict';
  const CC = window.CC, { h, $ } = CC, D = CC.datos, C = CC.conta;
  const saldo = (n) => (n < 0 ? h`${$(-n)} a favor` : h`<span class="${n > 0 ? 'rojo' : ''}">${$(n)}</span>`);

  // Sirve para clientes (cobro) y proveedores (pago)
  CC.abonar = (tipo, id) => {
    const cli = tipo === 'cobro';
    const p = D.uno(cli ? 'clientes' : 'proveedores', id);
    const debe = (cli ? C.deudas().clientes : C.deudas().proveedores).get(id) || 0;
    CC.formulario({
      titulo: cli ? `Abono de ${p.nombre}` : `Pagar a ${p.nombre}`, intro: `${cli ? 'Debe' : 'Usted le debe'} ${$(debe)}.`,
      campos: [{ n: 'monto', l: cli ? 'Cuánto abona' : 'Cuánto paga', t: 'dinero', v: CC.plano(debe).replace(/\./g, ''), req: true, corto: true }, { n: 'metodo', l: 'Cómo', t: 'lista', op: [['efectivo', 'Efectivo'], ['transferencia', 'Transferencia']], v: 'efectivo', corto: true }],
      boton: cli ? 'Guardar abono' : 'Guardar pago',
      alGuardar: async (v) => { await CC.op.mover({ tipo, ...v, [cli ? 'clienteId' : 'proveedorId']: id }); CC.pintar(); CC.aviso(cli ? 'Abono guardado' : 'Pago guardado'); },
    });
  };
  CC.verCuenta = (tabla, id) => {
    const l = C.cuentaDe(tabla, id).reverse();
    CC.ventana(`Cuenta de ${D.uno(tabla, id).nombre}`, h`${CC.tabla([{ t: 'Fecha', f: (x) => CC.fechaHora(x.fecha) }, { t: 'Detalle', f: (x) => x.texto }, { t: 'Valor', n: 1, f: (x) => $(x.monto) }, { t: 'Saldo', n: 1, f: (x) => $(x.saldo) }], l, 'Todavía no hay movimientos en esta cuenta.')}<div class="acciones"><button type="button" class="boton fuerte" data-cerrar>Listo</button></div>`, true);
  };

  CC.vistas.fiados = {
    html() {
      const d = C.deudas();
      const de = (c) => d.clientes.get(c.id) || 0;
      const l = CC.activos('clientes').sort((a, b) => de(b) - de(a));
      return h`${CC.titulo('Fiados', h`<button type="button" class="boton fuerte" data-a="nuevo">Agregar cliente</button>`)}
        <p class="resumen">En total le deben <strong>${$(d.porCobrar.debe)}</strong></p>
        ${CC.tabla([
          { t: 'Cliente', f: (c) => h`<strong>${c.nombre}</strong><small>${[c.telefono, c.nota].filter(Boolean).join(', ')}</small>` },
          { t: 'Debe', n: 1, f: (c) => saldo(de(c)) },
          { t: '', n: 1, f: (c) => h`${de(c) > 0 ? h`<button type="button" class="chico" data-a="abonar" data-id="${c.id}">Abonar</button> ` : ''}<button type="button" class="chico" data-a="cuenta" data-id="${c.id}">Ver cuenta</button> <button type="button" class="chico" data-a="editar" data-id="${c.id}">Editar</button>${de(c) === 0 ? h` <button type="button" class="chico" data-a="quitar" data-id="${c.id}">Quitar</button>` : ''}` },
        ], l, 'Todavía no hay clientes. Agregue a quienes les fía; las cuentas se anotan desde Vender.')}`;
    },
    acciones: {
      nuevo: () => CC.editarPersona('clientes'),
      editar: (el) => CC.editarPersona('clientes', D.uno('clientes', el.dataset.id)),
      cuenta: (el) => CC.verCuenta('clientes', el.dataset.id),
      abonar: (el) => CC.abonar('cobro', el.dataset.id),
      quitar: (el) => { const c = D.uno('clientes', el.dataset.id); CC.confirmar(`Quitar a ${c.nombre}`, 'Ya no aparecerá en la lista. Sus ventas pasadas se conservan.', 'Quitar cliente', async () => { await D.guardar([{ t: 'clientes', v: { ...c, activo: false } }]); CC.pintar(); }); },
    },
  };
})();
