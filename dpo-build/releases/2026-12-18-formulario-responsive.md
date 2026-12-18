# Apertura y diseño del formulario de individualización

Autorización: usuario autorizó implementación y publicación el 18/12/2026.

- Apertura directa con el lote, remisión y catálogos ya cargados; evita completeInventory exclusivamente en alta desde lote fijo. El formulario general conserva su carga completa.
- Selector de lote fijo contiene únicamente el lote elegido, evitando cálculos repetidos del listado.
- Retirados subtítulos de entorno del formulario compartido y párrafos redundantes del alta directa. Identidad, permisos y validación al guardar conservados.
- Ventana de 900 px máximo, campos en dos columnas, una columna en móvil, desplazamiento accesible en pantallas pequeñas si resulta necesario.
- Actualizadas referencias de caché de app.js y styles.css.

Archivos: app.js, styles.css, index.html, tests/direct-document.mjs y esta nota.

Pruebas ejecutadas: sintaxis; direct-document (sin carga general, campos precargados, permisos, observación, reintento, cierre); operational-routing; document-comments; lot-documents-dialog; report-access. Todas correctas.
Prueba local de disposición con Chrome y formulario generado por la prueba: 1868x914, 1444x914, 390x844 sin desbordamiento y con botón Guardar visible.
No se escribieron registros de prueba en producción. No se modificaron reglas ni backend Firebase. La mejora evita una espera de red; no representa una medición de latencia real de producción. Los datos del formulario proceden de la vista cargada y las validaciones de escritura existentes siguen vigentes.
