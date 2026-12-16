# Catálogo de observaciones en popup — 2026-12-16

Implementación y publicación autorizadas.

Agregar/editar comentario desde documentos del lote muestra un selector obligatorio con las observaciones activas del catálogo existente, usando observationCatalog. La selección actual se conserva; si está inactiva o es histórica se ofrece únicamente en la edición correspondiente con etiqueta Texto histórico. Se mantiene el guardado y permisos existentes.

Archivos: lot-documents-dialog.js, app.js, index.html y tests/lot-documents-comments-ui.mjs.

Pruebas DOM aprobadas: selección activa, exclusión de inactivas al agregar, preservación de texto histórico al editar, escape HTML, borrador conservado ante fallo, doble envío y cierre bloqueados durante guardado, navegación y permisos. Pruebas document-comments y lot-documents-dialog aprobadas. No se modifican reglas ni datos de Firebase. Sin comprobación visual independiente en navegador para este cambio.
