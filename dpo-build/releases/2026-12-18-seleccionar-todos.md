# Selección masiva de lotes

Autorizado implementar y publicar por el usuario el 18/12/2026.

Causa reproducida con clic real en Chrome: un manejador general de clic restablecía la casilla maestra antes de procesar su cambio. Se retiró ese manejador. Seleccionar todos ahora abarca los lotes habilitados del listado filtrado, incluidas las filas paginadas. La selección se comunica una sola vez a conciliación y eliminación, evitando recalcular los contadores por cada fila.

Se informa visiblemente cuando la selección supera el límite de 50 o incluye lotes no conciliables. Seleccionar no ejecuta conciliación automáticamente: requiere revisión y confirmación. Durante el guardado se muestra progreso y estado del lote en el acordeón. Se conservan consultas con concurrencia tres y escrituras secuenciales, con validación de inventario y permisos existente.

Archivos: lot-selection-ui.js, bulk-conciliation-ui.js, managed-records-ui.js, app.js, index.html; tests/lot-selection-browser.mjs.

Pruebas: navegador local con 51 y 25 lotes, clic real, selección entre páginas, desmarcado, estado parcial, contador de eliminación, bloqueo superior a 50 y una sola notificación. bulk-conciliation-ui: consulta, error aislado, observaciones, guardado. Regresiones direct-document, document-comments, lot-documents-dialog. Todas correctas.

Sin cambios de Firebase, reglas o datos de producción. No se midió tiempo real de escritura; la conciliación sigue esperando las verificaciones del servidor. No se eliminó ninguna protección para reducir tiempos.
