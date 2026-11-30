# Carga masiva de lotes en pantalla independiente

Autorización: usuario autorizó convertir el formulario en una pantalla independiente y responsive.

## Alcance
- Nueva ruta Operativo → Lotes documentales → Carga masiva.
- Los accesos existentes de creación por gerencia llevan a la nueva pantalla.
- Campos adaptables al ancho, acciones que se distribuyen en varias filas en móvil y tablas con desplazamiento interno.
- Volver a lotes, advertencia por selección/cantidades sin guardar y bloqueo de navegación durante el guardado.
- Se conserva la carga individual, CSV, revisión previa, controles de permisos y creación idempotente.

## Archivos
app.js, navigation.js, navigation-ui.js, lot-ui.js, lot-bulk-ui.js e index.html.

## Comprobaciones ejecutadas
- Sintaxis de los cinco módulos JavaScript.
- Montaje en un contenedor independiente sin abrir diálogo.
- Estado inicial sin cambios, selección pendiente y limpieza después de guardar.
- Revisión previa sin escrituras; simulación de resultado parcial y reintento solo de fallidos.
- Procesamiento de 201 lotes en bloques de 200 y 1.
- Acceso a la ruta según permisos y disponibilidad del entorno.

Pruebas realizadas con datos simulados. No se crearon lotes reales. La adaptación CSS se revisó en código; no se realizó comprobación visual automatizada en navegador.

## Riesgos y compatibilidad
No se cambian colecciones, reglas, permisos de servidor ni operaciones Firebase. El formulario conserva las validaciones existentes. Publicación pendiente de confirmar mediante el despliegue de GitHub Pages.
