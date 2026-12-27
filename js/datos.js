/* Guarda todo en IndexedDB, dentro del navegador de este equipo.
   Al abrir se carga en memoria; cada cambio se escribe completo o no se escribe. */
(function () {
  'use strict';
  const CC = window.CC;
  const NOMBRE = 'cuentas-claras';
  const VERSION = 1;
  const TABLAS = ['config', 'productos', 'clientes', 'proveedores', 'ventas', 'compras', 'movimientos', 'cierres'];
  const mem = {};
  TABLAS.forEach((t) => (mem[t] = new Map()));
  let bd = null;
  const canal = 'BroadcastChannel' in window ? new BroadcastChannel(NOMBRE) : null;

  const abrirBD = () =>
    new Promise((ok, mal) => {
      const p = indexedDB.open(NOMBRE, VERSION);
      p.onupgradeneeded = () =>
        TABLAS.forEach((t) => p.result.objectStoreNames.contains(t) || p.result.createObjectStore(t, { keyPath: 'id' }));
      p.onsuccess = () => ok(p.result);
      p.onerror = () => mal(p.error);
    });

  const cargar = () =>
    new Promise((ok, mal) => {
      const tx = bd.transaction(TABLAS);
      const leidos = {};
      TABLAS.forEach((t) => { tx.objectStore(t).getAll().onsuccess = (e) => (leidos[t] = e.target.result); });
      tx.oncomplete = () => {
        TABLAS.forEach((t) => (mem[t] = new Map(leidos[t].map((x) => [x.id, x]))));
        ok();
      };
      tx.onerror = tx.onabort = () => mal(tx.error);
    });

  const escribir = (accion) =>
    new Promise((ok, mal) => {
      if (!bd) return ok();
      const tx = bd.transaction(TABLAS, 'readwrite');
      tx.oncomplete = () => { canal && canal.postMessage('cambio'); ok(); };
      tx.onerror = tx.onabort = () =>
        mal(new Error('No se pudo guardar. Revise que el equipo tenga espacio libre e intente otra vez.'));
      accion(tx);
    });

  const base = {
    id: 'tienda', nombre: '', ruc: '', direccion: '', telefono: '', mensaje: 'Gracias por su compra',
    simbolo: '$', cobraIva: false, tasaIva: 15, ultimoRespaldo: '',
  };

  CC.datos = {
    TABLAS,
    persistente: true,
    async abrir(alCambiarEnOtraPestana) {
      try {
        bd = await abrirBD();
        bd.onversionchange = () => bd.close();
        await cargar();
      } catch (e) {
        bd = null;
        this.persistente = false;
      }
      if (canal && bd) canal.onmessage = async () => { await cargar(); alCambiarEnOtraPestana(); };
    },
    todos: (t) => [...mem[t].values()],
    uno: (t, id) => mem[t].get(id),
    config: () => ({ ...base, ...(mem.config.get('tienda') || {}) }),
    // cambios: [{ t:'ventas', v:{...} }, { t:'movimientos', borrar:'id' }]
    async guardar(cambios) {
      await escribir((tx) =>
        cambios.forEach((c) => (c.borrar ? tx.objectStore(c.t).delete(c.borrar) : tx.objectStore(c.t).put(c.v))));
      cambios.forEach((c) => (c.borrar ? mem[c.t].delete(c.borrar) : mem[c.t].set(c.v.id, c.v)));
    },
    guardarConfig(cambio) {
      return this.guardar([{ t: 'config', v: { ...this.config(), ...cambio, id: 'tienda' } }]);
    },
    async reemplazarTodo(nuevos) {
      await escribir((tx) =>
        TABLAS.forEach((t) => {
          const s = tx.objectStore(t);
          s.clear();
          (nuevos[t] || []).forEach((v) => s.put(v));
        }));
      TABLAS.forEach((t) => (mem[t] = new Map((nuevos[t] || []).map((v) => [v.id, v]))));
    },
    respaldo() {
      const datos = {};
      TABLAS.forEach((t) => (datos[t] = this.todos(t)));
      return { app: NOMBRE, version: VERSION, fecha: CC.ahora(), datos };
    },
    // Revisa un archivo de respaldo antes de tocar nada
    revisar(texto) {
      const malo = new Error('Ese archivo no es un respaldo válido de Cuentas Claras.');
      let r;
      try { r = JSON.parse(texto); } catch (e) { throw malo; }
      if (!r || r.app !== NOMBRE || !r.datos) throw malo;
      if (r.version > VERSION) throw new Error('El respaldo es de una versión más nueva del programa. Actualice el programa primero.');
      const num = (o, claves) => claves.every((k) => o[k] === undefined || o[k] === null || typeof o[k] === 'boolean' || Number.isFinite(o[k]));
      TABLAS.forEach((t) => {
        const filas = r.datos[t] || [];
        if (!Array.isArray(filas)) throw malo;
        filas.forEach((x) => {
          const conFecha = ['ventas', 'compras', 'movimientos', 'cierres'].includes(t);
          const bien = x && typeof x.id === 'string' && x.id &&
            (!conFecha || /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(x.fecha)) &&
            (!['ventas', 'compras'].includes(t) || (Array.isArray(x.items) &&
              x.items.every((i) => i && num(i, ['cant', 'precio', 'costo', 'total'])))) &&
            num(x, ['total', 'monto', 'iva', 'costo', 'precio', 'stock', 'minimo', 'diferencia', 'cant', 'valor', 'numero']);
          if (!bien) throw malo;
        });
      });
      return r;
    },
  };
})();
