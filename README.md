# Cuentas Claras

Contabilidad gratis para tiendas. Funciona en el navegador del computador o del teléfono, también sin internet después de abrirlo la primera vez. No necesita servidor, cuenta ni mensualidad.

## Qué hace

- **Vender:** arma la cuenta, calcula el vuelto, aplica descuentos y muestra un recibo para imprimir. Acepta efectivo, transferencia, tarjeta y fiado. Funciona con lector de códigos de barras.
- **Fiados:** cuánto debe cada cliente, sus abonos y su historial.
- **Productos:** precio, costo, ganancia, cantidad disponible y aviso cuando se están acabando.
- **Compras:** suma al inventario, calcula el costo promedio y lleva las deudas con proveedores.
- **Dinero:** caja, banco, gastos, retiros del dueño y cuadre de caja.
- **Reportes:** ganancia o pérdida, lo que tiene y debe la tienda, y lo más vendido. Se imprimen o se pasan a Excel.
- **IVA:** opcional. Se activa en Ajustes y el porcentaje se puede cambiar.

## Subirlo a GitHub

1. Descomprima el ZIP.
2. En GitHub, cree un repositorio **público** (por ejemplo, `cuentas-claras`).
3. Entre al repositorio y elija **Add file > Upload files**.
4. Abra la carpeta `cuentas-claras` y arrastre **todo lo que hay adentro**, con sus carpetas. No suba el ZIP. `index.html` debe quedar en la primera página del repositorio, no dentro de otra carpeta.
5. Pulse **Commit changes**.
6. Vaya a **Settings > Pages**. En *Source* elija **Deploy from a branch**, en *Branch* elija **main** y **/ (root)**, y pulse **Save**.
7. Espere unos minutos. La dirección será `https://SU-USUARIO.github.io/cuentas-claras/`.

Para probarlo antes de subirlo, haga doble clic en `index.html`. Lo que anote así no pasa solo a la página de GitHub: use un respaldo.

## Primeros pasos

1. En Inicio, ponga el nombre de la tienda.
2. Registre el dinero que hay ahora en la caja.
3. Agregue los productos con precio, costo y cantidad.
4. Venda. Al final del día, use **Cuadrar caja**.

Para practicar, use **Cargar una tienda de ejemplo** en Inicio. Se quita en Ajustes, con **Borrar todo**.

## Dónde se guardan las cuentas

Solo en el navegador de cada equipo. No se suben a GitHub ni las ve otra persona que abra la página. Esto significa que:

- Dos equipos no comparten las cuentas. Cada uno lleva las suyas.
- Si se borran los datos del navegador o se daña el equipo, las cuentas se pierden.
- No hay contraseña: quien use ese equipo puede verlas.

**Descargue un respaldo cada semana** en Ajustes. Ese archivo también sirve para pasar todo a otro equipo. No lo suba al repositorio, porque contiene las cuentas de la tienda.

## Lo que no hace

No emite facturas electrónicas ni declara impuestos. El recibo es interno y no reemplaza a la factura ni a la nota de venta. Los reportes ayudan a administrar la tienda, pero no sustituyen a un contador.

## Cómo está organizado

```
index.html              Página principal
manifest.webmanifest    Permite instalarlo como aplicación
sw.js                   Permite usarlo sin internet
css/estilos.css         Diseño de pantalla
css/imprimir.css        Diseño de reportes y recibos impresos
js/nucleo.js            Dinero, cantidades, fechas y descargas
js/datos.js             Guardado en el navegador y respaldos
js/contabilidad.js      Cálculos: ganancia, saldos, deudas, balance
js/operaciones.js       Vender, comprar, anular, ajustar, cuadrar
js/interfaz.js          Ventanas, formularios, tablas y recibo
js/ejemplo.js           Tienda de ejemplo
js/app.js               Menú y arranque
js/vistas/              Una pantalla por archivo
iconos/                 Iconos
fuentes/                Tipografías Gabarito y Atkinson Hyperlegible Next (licencia SIL OFL 1.1)
```

Para cambiar los colores, edite las variables al inicio de `css/estilos.css`. Si agrega archivos nuevos, añádalos también a la lista de `sw.js`.

## Licencia

Dominio público ([Unlicense](LICENSE)). Cualquier persona puede usarlo, copiarlo, cambiarlo y compartirlo gratis, sin pedir permiso. Se entrega sin garantía.

Las tipografías de la carpeta `fuentes/` son de sus autores y conservan su propia licencia libre, la SIL Open Font License 1.1.
