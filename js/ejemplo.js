/* Tienda de ejemplo para probar el programa. */
(function () {
  'use strict';
  const CC = window.CC, D = CC.datos;
  CC.cargarEjemplo = async () => {
    const dia = (n, hora) => `${CC.sumarDias(CC.dia(), -n)}T${hora}:00`;
    await D.guardarConfig({ nombre: 'Tienda La Esquina' });
    const P = [['Arroz', 60, 48, 120, 'libra', 'Víveres'], ['Azúcar', 55, 44, 80, 'libra', 'Víveres'], ['Aceite 1 litro', 285, 240, 18, 'unidad', 'Víveres'], ['Leche 1 litro', 100, 86, 24, 'unidad', 'Lácteos'], ['Huevo', 15, 11.5, 90, 'unidad', 'Víveres'], ['Pan', 15, 10, 60, 'unidad', 'Panadería'], ['Atún en lata', 140, 112, 30, 'unidad', 'Víveres'], ['Gaseosa 1,35 litros', 125, 98, 20, 'unidad', 'Bebidas'], ['Agua 600 ml', 50, 30, 36, 'unidad', 'Bebidas'], ['Jabón de baño', 90, 68, 8, 'unidad', 'Limpieza'], ['Papel higiénico x4', 160, 125, 6, 'paquete', 'Limpieza'], ['Queso', 250, 205, 9, 'libra', 'Lácteos']]
      .map(([nombre, precio, costo, stock, unidad, categoria]) => ({ id: CC.uid(), nombre, precio, costo, stock, unidad, categoria, minimo: 6, codigo: '', iva: true, activo: true }));
    const cli = ['Rosa Paredes', 'Don Luis'].map((nombre) => ({ id: CC.uid(), nombre, telefono: '', nota: '', activo: true }));
    const pro = { id: CC.uid(), nombre: 'Distribuidora del Sur', telefono: '', nota: 'Pasa los martes', activo: true };
    await D.guardar([...P.map((v) => ({ t: 'productos', v })), ...cli.map((v) => ({ t: 'clientes', v })), { t: 'proveedores', v: pro }]);
    await CC.op.mover({ tipo: 'aporte', monto: 15000, nota: 'Dinero inicial', fecha: dia(6, '07:30') });
    await CC.op.comprar({ items: [{ pid: P[7].id, cant: 12, total: 1140 }, { pid: P[8].id, cant: 24, total: 720 }], pago: 'credito', proveedorId: pro.id, fecha: dia(5, '09:15') });
    const vender = (n, hora, lista, pago = 'efectivo', extra = {}) => CC.op.vender({ fecha: dia(n, hora), pago, items: lista.map(([k, cant]) => ({ ...D.uno('productos', P[k].id), pid: P[k].id, cant })), ...extra });
    await vender(6, '08:20', [[0, 5], [2, 1], [5, 10]]);
    await vender(6, '17:40', [[7, 2], [6, 3]]);
    await vender(5, '10:05', [[3, 4], [4, 12], [1, 3]]);
    await vender(4, '09:30', [[11, 1.5], [5, 8], [3, 2]], 'transferencia');
    await vender(4, '18:10', [[0, 10], [1, 5], [6, 4]]);
    await vender(3, '12:00', [[8, 6], [7, 3]]);
    await vender(2, '08:45', [[2, 2], [10, 1], [9, 2]], 'fiado', { clienteId: cli[0].id });
    await vender(2, '16:20', [[4, 30], [5, 12], [3, 5]]);
    await vender(1, '11:15', [[0, 8], [6, 2], [7, 2]], 'fiado', { clienteId: cli[1].id, abono: 300 });
    await vender(1, '19:00', [[11, 2], [3, 3], [8, 4]]);
    await CC.op.mover({ tipo: 'gasto', monto: 350, categoria: 'Transporte', nota: 'Taxi del mercado', fecha: dia(1, '07:00') });
    await vender(0, '00:01', [[5, 10], [3, 3], [4, 12]]);
    await vender(0, '00:02', [[0, 4], [2, 1], [9, 1]]);
  };
})();
