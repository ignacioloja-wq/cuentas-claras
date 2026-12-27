/* Utilidades generales: textos seguros, dinero, cantidades y fechas.
   El dinero se guarda SIEMPRE en centavos enteros para no perder precisión. */
(function (g) {
  'use strict';
  const CC = (g.CC = g.CC || {});

  /* ---------- HTML seguro ----------
     h`<b>${texto}</b>` escapa todo lo que escribe el usuario. */
  class Seguro {
    constructor(s) { this.s = s; }
    toString() { return this.s; }
  }
  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pieza = (v) => {
    if (v instanceof Seguro) return v.s;
    if (Array.isArray(v)) return v.map(pieza).join('');
    if (v === false || v === null || v === undefined) return '';
    return esc(v);
  };
  CC.h = (partes, ...valores) =>
    new Seguro(partes.reduce((r, p, i) => r + p + (i < valores.length ? pieza(valores[i]) : ''), ''));

  CC.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);

  /* ---------- Números ---------- */
  // Acepta 1,50 · 1.50 · 1.234,50 · 1,234.50
  CC.leerNumero = (texto, esDinero) => {
    let t = String(texto ?? '').replace(/[^\d.,-]/g, '');
    if (!/\d/.test(t)) return NaN;
    const coma = t.lastIndexOf(',');
    const punto = t.lastIndexOf('.');
    if (coma >= 0 && punto >= 0) {
      const dec = coma > punto ? ',' : '.';
      t = t.split(dec === ',' ? '.' : ',').join('').replace(dec, '.');
    } else if (coma >= 0 || punto >= 0) {
      const sep = coma >= 0 ? ',' : '.';
      const trozos = t.split(sep);
      const miles = trozos.length > 2 || (esDinero && trozos[1].length === 3 && !/^-?0*$/.test(trozos[0]));
      t = miles ? trozos.join('') : trozos.join('.');
    }
    return Number(t);
  };
  CC.leerDinero = (t) => Math.round(CC.leerNumero(t, true) * 100);
  CC.red3 = (n) => Math.round(n * 1000) / 1000;

  const miles = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  CC.simbolo = '$';
  CC.plano = (c) => {
    const v = Math.round(Number(c) || 0);
    const a = Math.abs(v);
    return (v < 0 ? '-' : '') + miles(Math.floor(a / 100)) + ',' + String(a % 100).padStart(2, '0');
  };
  CC.$ = (c) => {
    const p = CC.plano(c);
    return p[0] === '-' ? '-' + CC.simbolo + p.slice(1) : CC.simbolo + p;
  };
  // Costo unitario: puede tener fracciones de centavo
  CC.costo = (c) => {
    const n = (Number(c) || 0) / 100;
    return CC.simbolo + n.toFixed(Math.abs(n * 100 - Math.round(n * 100)) > 0.001 ? 4 : 2).replace('.', ',');
  };
  CC.cant = (n) => {
    const v = CC.red3(Number(n) || 0);
    const [e, d] = String(Math.abs(v)).split('.');
    return (v < 0 ? '-' : '') + miles(e) + (d ? ',' + d : '');
  };

  /* ---------- Fechas (hora local, texto ordenable) ---------- */
  const dos = (n) => String(n).padStart(2, '0');
  CC.dia = (d = new Date()) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
  CC.ahora = (d = new Date()) => `${CC.dia(d)}T${dos(d.getHours())}:${dos(d.getMinutes())}:${dos(d.getSeconds())}`;
  CC.sumarDias = (dia, n) => {
    const [a, m, d] = dia.split('-').map(Number);
    return CC.dia(new Date(a, m - 1, d + n));
  };
  CC.fecha = (f) => { const [a, m, d] = String(f).slice(0, 10).split('-'); return `${d}/${m}/${a}`; };
  CC.fechaHora = (f) => `${CC.fecha(f)} ${String(f).slice(11, 16)}`;
  CC.fechaLarga = (dia) => {
    const [a, m, d] = dia.split('-').map(Number);
    return new Date(a, m - 1, d).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
  };
  CC.enRango = (f, r) => { const d = f.slice(0, 10); return d >= r.desde && d <= r.hasta; };

  CC.normal = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  CC.porFecha = (a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0);
  CC.porNombre = (a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es');

  CC.metodos = { efectivo: 'Efectivo', transferencia: 'Transferencia', tarjeta: 'Tarjeta', fiado: 'Fiado', credito: 'A crédito' };
  CC.unidades = ['unidad', 'libra', 'kilo', 'litro', 'metro', 'paquete', 'caja', 'docena', 'quintal'];
  CC.categoriasGasto = ['Arriendo', 'Luz', 'Agua', 'Internet y teléfono', 'Sueldos', 'Transporte', 'Fundas y empaques', 'Impuestos y permisos', 'Arreglos', 'Otros'];

  /* ---------- Descargas ---------- */
  CC.descargar = (nombre, contenido, tipo) => {
    const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nombre;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  CC.csv = (nombre, filas) => {
    const celda = (v) => {
      if (typeof v === 'number') return String(v).replace('.', ',');
      let t = String(v ?? '');
      if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; // evita que Excel lo tome como fórmula
      return /[";\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
    };
    CC.descargar(nombre, '\ufeff' + filas.map((f) => f.map(celda).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
  };
})(window);
