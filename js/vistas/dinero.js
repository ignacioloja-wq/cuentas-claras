/* Dinero: caja, banco, gastos y cuadre. */
(function () {
  'use strict';
  const CC = window.CC, { h, $ } = CC, D = CC.datos, C = CC.conta;
  const donde = { n: 'metodo', l: 'De dónde', t: 'lista', op: [['efectivo', 'Caja'], ['transferencia', 'Banco']], v: 'efectivo', corto: true };
  const monto = { n: 'monto', l: 'Valor', t: 'dinero', req: true, corto: true };
  const nota = (ayuda) => ({ n: 'nota', l: 'Detalle', ayuda });
  const anotar = (tipo, titulo, intro, campos, boton) => CC.formulario({ titulo, intro, campos, boton, alGuardar: async (v) => { await CC.op.mover({ tipo, ...v }); CC.pintar(); CC.aviso('Guardado'); } });

  CC.vistas.dinero = {
    html() {
      const s = C.saldos();
      const l = C.flujos().filter((f) => CC.enRango(f.fecha, CC.rango));
      const ultimo = D.todos('cierres').sort(CC.porFecha)[0];
      return h`${CC.titulo('Dinero', h`<button type="button" class="boton" data-a="cuadrar">Cuadrar caja</button><button type="button" class="boton fuerte" data-a="gasto">Anotar gasto</button>`)}
        <dl class="cuentas"><div><dt>En caja</dt><dd class="${s.caja < 0 ? 'rojo' : ''}">${$(s.caja)}</dd></div><div><dt>En el banco</dt><dd class="${s.banco < 0 ? 'rojo' : ''}">${$(s.banco)}</dd></div></dl>
        ${s.caja < 0 ? h`<p class="alerta"><span>La caja no puede tener menos de cero. Falta anotar dinero que entró, por ejemplo con cuánto empezó.</span></p>` : ''}
        <div class="acciones izq noimprime"><button type="button" class="boton" data-a="aporte">Poner dinero mío</button><button type="button" class="boton" data-a="retiro">Sacar dinero para mí</button><button type="button" class="boton" data-a="traslado">Pasar entre caja y banco</button><button type="button" class="boton" data-a="ingreso">Otro ingreso</button>${D.config().cobraIva ? h`<button type="button" class="boton" data-a="iva">Pagar IVA</button>` : ''}</div>
        ${CC.filtroFechas()}
        <p class="resumen">Entró <strong>${$(C.suma(l.filter((f) => f.monto > 0), (f) => f.monto))}</strong> y salió <strong>${$(-C.suma(l.filter((f) => f.monto < 0), (f) => f.monto))}</strong></p>
        ${CC.tabla([
          { t: 'Fecha', f: (f) => CC.fechaHora(f.fecha) }, { t: 'Concepto', f: (f) => f.concepto }, { t: 'Cuenta', f: (f) => (f.cuenta === 'caja' ? 'Caja' : 'Banco') },
          { t: 'Entró', n: 1, f: (f) => (f.monto > 0 ? $(f.monto) : '') }, { t: 'Salió', n: 1, f: (f) => (f.monto < 0 ? $(-f.monto) : '') },
          { t: '', n: 1, f: (f) => (f.id ? h`<button type="button" class="chico" data-a="borrar" data-id="${f.id}">Borrar</button>` : ultimo && f.cierre === ultimo.id ? h`<button type="button" class="chico" data-a="borrarCuadre" data-id="${f.cierre}">Borrar</button>` : '') },
        ], l, 'No hay movimientos de dinero en estas fechas.')}`;
    },
    acciones: {
      gasto: () => anotar('gasto', 'Anotar gasto', 'Arriendo, luz, transporte y otros pagos. La mercadería se registra en Compras.', [monto, donde, { n: 'categoria', l: 'En qué gastó', t: 'lista', op: CC.categoriasGasto.map((c) => [c, c]), v: 'Otros' }, nota()], 'Guardar gasto'),
      ingreso: () => anotar('ingreso', 'Otro ingreso', 'Dinero que ganó la tienda sin vender productos. Por ejemplo: comisión por recargas.', [monto, { ...donde, l: 'A dónde entra' }, nota()], 'Guardar ingreso'),
      aporte: (el, texto) => anotar('aporte', texto || 'Poner dinero mío', texto ? 'Cuente el dinero que hay ahora. No cuenta como ganancia.' : 'Dinero suyo que entra a la tienda. No cuenta como ganancia.', [monto, { ...donde, l: 'A dónde entra' }, { ...nota(), v: texto }], 'Guardar dinero'),
      retiro: () => anotar('retiro', 'Sacar dinero para mí', 'Dinero que toma para la casa o para usted. No cuenta como gasto de la tienda.', [monto, donde, nota()], 'Guardar retiro'),
      traslado: () => anotar('traslado', 'Pasar entre caja y banco', '', [monto, { n: 'sentido', l: 'Movimiento', t: 'lista', op: [['banco', 'De la caja al banco'], ['caja', 'Del banco a la caja']], v: 'banco' }], 'Guardar movimiento'),
      iva: () => anotar('iva', 'Pagar IVA', `IVA pendiente según sus ventas y compras: ${$(Math.max(C.balance().iva, 0))}.`, [monto, donde, nota('Por ejemplo: mes que está pagando.')], 'Guardar pago'),
      cuadrar: () => {
        const e = C.saldos().caja;
        CC.formulario({
          titulo: 'Cuadrar caja', intro: `Según las cuentas debe haber ${$(e)}. Cuente los billetes y monedas y escriba el total.`,
          campos: [{ ...monto, n: 'contado', l: 'Cuánto contó' }, nota('Si sabe por qué falta o sobra, anótelo.')], boton: 'Guardar cuadre',
          alGuardar: async (v) => { const c = await CC.op.cuadrarCaja(v.contado, v.nota); CC.pintar(); CC.aviso(c.diferencia === 0 ? 'La caja cuadró exacto' : c.diferencia > 0 ? `Sobran ${$(c.diferencia)}` : `Faltan ${$(-c.diferencia)}`); },
        });
      },
      borrar: (el) => CC.confirmar('Borrar movimiento', 'El saldo se vuelve a calcular como si no se hubiera anotado. No se puede deshacer.', 'Borrar movimiento', async () => { await CC.op.borrarMovimiento(el.dataset.id); CC.pintar(); }),
      borrarCuadre: (el) => CC.confirmar('Borrar cuadre', 'La caja vuelve al valor que tenía antes de cuadrar.', 'Borrar cuadre', async () => { await CC.op.borrarCuadre(el.dataset.id); CC.pintar(); }),
    },
  };
})();
