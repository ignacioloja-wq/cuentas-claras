/* Ajustes: datos de la tienda, IVA y respaldos. */
(function () {
  'use strict';
  const CC = window.CC, { h } = CC, D = CC.datos;
  CC.respaldar = async () => {
    CC.descargar(`respaldo-cuentas-claras-${CC.ahora().slice(0, 16).replace('T', '-').replace(':', '')}.json`, JSON.stringify(D.respaldo()), 'application/json');
    await D.guardarConfig({ ultimoRespaldo: CC.ahora() });
    CC.pintar();
    CC.aviso('Respaldo descargado. Guárdelo en una memoria o en su correo.');
  };
  CC.vistas.ajustes = {
    html() {
      const c = D.config();
      const dato = (t, v) => h`<div class="renglon"><dt>${t}</dt><dd>${v || 'Sin llenar'}</dd></div>`;
      return h`${CC.titulo('Ajustes')}
      <section><h2>Datos de la tienda</h2><dl class="fichas">${dato('Nombre', c.nombre)}${dato('RUC', c.ruc)}${dato('Dirección', c.direccion)}${dato('Teléfono', c.telefono)}${dato('Mensaje del recibo', c.mensaje)}${dato('Moneda', c.simbolo)}${dato('IVA', c.cobraIva ? `Cobra ${CC.cant(c.tasaIva)} %` : 'No cobra IVA')}</dl><button type="button" class="boton" data-a="editar">Cambiar datos</button></section>
      <section><h2>Respaldo</h2><p>Las cuentas se guardan solo en este navegador. Si borra los datos del navegador o se daña el equipo, se pierden. Descargue un respaldo cada semana; con ese archivo también puede pasar todo a otro equipo.</p>
        <p class="nota">Último respaldo: ${c.ultimoRespaldo ? CC.fechaHora(c.ultimoRespaldo) : 'ninguno'}.</p>
        <div class="acciones izq"><button type="button" class="boton fuerte" data-a="respaldar">Descargar respaldo</button><button type="button" class="boton" data-a="restaurar">Recuperar un respaldo</button></div><input type="file" id="arch" accept=".json,application/json" hidden></section>
      <section><h2>Borrar todo</h2><p>Deja el programa vacío, como nuevo. Sirve para quitar la tienda de ejemplo.</p><button type="button" class="boton peligro" data-a="borrar">Borrar todo</button></section>`;
    },
    montar(r) {
      r.querySelector('#arch').onchange = async (e) => {
        const f = e.target.files[0];
        e.target.value = '';
        if (!f) return;
        try {
          const x = D.revisar(await f.text());
          CC.confirmar('Recuperar respaldo', `Es del ${CC.fechaHora(x.fecha || '')} y tiene ${(x.datos.ventas || []).length} ventas y ${(x.datos.productos || []).length} productos. Reemplaza todo lo que hay ahora en este equipo.`, 'Reemplazar todo', async () => { await D.reemplazarTodo(x.datos); CC.pintar(); CC.aviso('Respaldo recuperado'); });
        } catch (x) { CC.aviso(x.message, true); }
      };
    },
    acciones: {
      respaldar: () => CC.respaldar(),
      restaurar: () => document.getElementById('arch').click(),
      editar: () => {
        const c = D.config();
        CC.formulario({
          titulo: 'Datos de la tienda',
          campos: [{ n: 'nombre', l: 'Nombre', v: c.nombre, req: true }, { n: 'ruc', l: 'RUC', v: c.ruc, corto: true }, { n: 'telefono', l: 'Teléfono', t: 'tel', v: c.telefono, corto: true }, { n: 'direccion', l: 'Dirección', v: c.direccion }, { n: 'mensaje', l: 'Mensaje del recibo', v: c.mensaje }, { n: 'simbolo', l: 'Símbolo de la moneda', v: c.simbolo, req: true, corto: true },
            { n: 'tasaIva', l: 'Porcentaje de IVA', t: 'cantidad', v: CC.cant(c.tasaIva), corto: true }, { n: 'cobraIva', l: 'Mi tienda cobra IVA', t: 'si', v: c.cobraIva, ayuda: 'Los precios se escriben con el IVA incluido. El cambio vale para las ventas nuevas.' }],
          boton: 'Guardar datos', alGuardar: async (v) => { if (v.tasaIva > 100) throw new Error('El porcentaje de IVA no puede pasar de 100.'); await D.guardarConfig(v); CC.pintar(); CC.aviso('Datos guardados'); },
        });
      },
      borrar: () => CC.formulario({
        titulo: 'Borrar todo', intro: 'Se borran productos, ventas, fiados y dinero de este equipo. Solo se recuperan si tiene un respaldo.', peligro: true,
        campos: [{ n: 'ok', l: 'Escriba BORRAR para confirmar', req: true }], boton: 'Borrar todo',
        alGuardar: async (v) => { if (v.ok.toUpperCase() !== 'BORRAR') throw new Error('Escriba la palabra BORRAR.'); await D.reemplazarTodo({}); CC.pintar(); CC.aviso('Todo quedó vacío'); },
      }),
    },
  };
})();
