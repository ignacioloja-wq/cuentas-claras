/* Inicio: la página de hoy del cuaderno. */
(function () {
  'use strict';
  const CC = window.CC, { h, $ } = CC, D = CC.datos, C = CC.conta;

  const guia = () => {
    const pasos = [
      ['Ponga el nombre de su tienda', 'Sale en los recibos y en los reportes.', D.config().nombre, 'config', 'Poner nombre'],
      ['Diga con cuánto dinero empieza', 'Cuente lo que hay en la caja ahora.', D.todos('movimientos').length > 0, 'capital', 'Registrar dinero inicial'],
      ['Agregue sus productos', 'Con precio, costo y cuántos tiene.', D.todos('productos').length > 0, 'producto', 'Agregar producto'],
    ];
    if (pasos.every((p) => p[2])) return '';
    const actual = pasos.findIndex((p) => !p[2]);
    return h`<section class="guia"><h2>Para empezar</h2><ol>${pasos.map((p, i) => h`<li class="${p[2] ? 'hecho' : ''}"><div><strong>${p[0]}</strong><span>${p[2] ? 'Listo' : p[1]}</span></div>${p[2] ? '' : h`<button type="button" class="boton ${i === actual ? 'fuerte' : ''}" data-a="${p[3]}">${p[4]}</button>`}</li>`)}</ol>
      ${D.todos('productos').length + D.todos('ventas').length + D.todos('movimientos').length === 0 ? h`<p class="nota">¿Solo quiere probar? <button type="button" class="enlace" data-a="ejemplo">Cargar una tienda de ejemplo</button>. Después puede borrarla en Ajustes.</p>` : ''}</section>`;
  };

  const respaldo = () => {
    if (!D.todos('ventas').length) return '';
    const u = D.config().ultimoRespaldo;
    if (u && u.slice(0, 10) > CC.sumarDias(CC.dia(), -7)) return '';
    return h`<p class="alerta"><span>${u ? `Su último respaldo es del ${CC.fecha(u)}.` : 'Todavía no tiene un respaldo.'} Si este equipo se daña, se pierden las cuentas.</span><button type="button" class="boton" data-a="respaldar">Descargar respaldo</button></p>`;
  };

  CC.vistas.inicio = {
    html() {
      const hoy = CC.dia();
      const r = C.resultado({ desde: hoy, hasta: hoy });
      const s = C.saldos();
      const d = C.deudas();
      const vs = C.ventas();
      const dias = [...Array(7)].map((_, i) => {
        const dia = CC.sumarDias(hoy, i - 6);
        return { dia, total: C.suma(vs.filter((v) => v.fecha.slice(0, 10) === dia), (v) => v.total) };
      });
      const max = Math.max(...dias.map((x) => x.total), 1);
      const bajos = C.bajoStock();
      const renglon = (t, v, extra, clase) => h`<div class="renglon ${clase || ''}"><dt>${t}${extra ? h` <small>${extra}</small>` : ''}</dt><dd>${$(v)}</dd></div>`;
      return h`${respaldo()}${guia()}
      <div class="dos">
        <section class="hoja" aria-label="Resumen de hoy"><h1>${CC.fechaLarga(hoy)}</h1><dl>
          ${renglon('Vendí', r.total, r.cuantas === 1 ? 'en 1 venta' : `en ${r.cuantas} ventas`)}
          ${renglon('Me costó esa mercadería', r.costo)}
          ${renglon('Gasté', r.gastos)}
          ${renglon(r.utilidad < 0 ? 'Hoy voy perdiendo' : 'Hoy voy ganando', r.utilidad, '', 'grande ' + (r.utilidad < 0 ? 'rojo' : ''))}
          ${renglon('Hay en caja', s.caja, '', s.caja < 0 ? 'rojo' : '')}
          ${renglon('Hay en el banco', s.banco, '', s.banco < 0 ? 'rojo' : '')}
          ${renglon('Me deben', d.porCobrar.debe)}
          ${renglon('Debo a proveedores', d.porPagar.debe)}</dl></section>
        <div class="lado">
          <a class="boton fuerte enorme" href="#/vender">Vender</a>
          <div class="acciones parejas"><button type="button" class="boton" data-a="gasto">Anotar gasto</button><button type="button" class="boton" data-a="cuadrar">Cuadrar caja</button></div>
          <section><h2>Ventas de los últimos 7 días</h2>
            <ul class="barras">${dias.map((x) => h`<li><span class="d">${CC.fechaLarga(x.dia).slice(0, 3)} ${Number(x.dia.slice(8))}</span><span class="b"><i style="width:${((x.total / max) * 100).toFixed(1)}%"></i></span><span class="v">${$(x.total)}</span></li>`)}</ul></section>
          <section><h2>Por acabarse</h2>${bajos.length ? h`<ul class="lista">${bajos.slice(0, 6).map((p) => h`<li><span>${p.nombre}</span><strong class="${p.stock <= 0 ? 'rojo' : ''}">${p.stock <= 0 ? 'Agotado' : `${p.stock === 1 ? 'Queda' : 'Quedan'} ${CC.cant(p.stock)}`}</strong></li>`)}</ul>${bajos.length > 6 ? h`<a href="#/productos">Ver los ${bajos.length} productos</a>` : ''}` : h`<p class="vacio">Ningún producto está por acabarse.</p>`}</section>
        </div></div>`;
    },
    acciones: {
      config: () => CC.formulario({ titulo: 'Nombre de la tienda', campos: [{ n: 'nombre', l: 'Nombre de la tienda', v: D.config().nombre, req: true }], boton: 'Guardar nombre', alGuardar: async (v) => { await D.guardarConfig(v); CC.pintar(); } }),
      capital: () => CC.vistas.dinero.acciones.aporte(null, 'Dinero inicial'),
      producto: () => CC.vistas.productos.editar(),
      gasto: () => CC.vistas.dinero.acciones.gasto(),
      cuadrar: () => CC.vistas.dinero.acciones.cuadrar(),
      respaldar: () => CC.respaldar(),
      ejemplo: async () => { await CC.cargarEjemplo(); CC.pintar(); CC.aviso('Tienda de ejemplo cargada'); },
    },
  };
})();
