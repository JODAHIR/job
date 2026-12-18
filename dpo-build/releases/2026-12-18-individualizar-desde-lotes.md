# Individualizar documentos desde Lotes — 2026-12-18

Implementación y publicación autorizadas.

Nueva columna Individualizar con botón + Documento para usuarios que ya pueden registrar documentos. Abre el formulario existente en popup, con lote y tipo bloqueados y contexto de CAC/período. Permite número y observación del catálogo. Guardado mediante registerDocument existente; cierra y actualiza sin cambiar de sección.

Se rechazan lotes eliminados, remisiones anuladas y lotes sin clasificación. Tipos históricos, incluido All, conservados. No amplía roles: se mantienen manageRecord y reglas existentes. Agregar a lote conciliado mantiene el comportamiento actual de requerir nueva revisión. Sin modificaciones al backend ni reglas.

Archivos: direct-document.js, managed-records-ui.js, app.js, index.html, tests/direct-document.mjs.

Pruebas aprobadas con DOM y servicio simulado: columna por permisos, lote/tipo fijos, All histórico, número con ceros, observación, error y reintento con el mismo identificador, cierre y recarga, bloqueo sin permiso. Regresiones operational-routing, document-comments, lot-documents-dialog y report-access aprobadas; sintaxis app válida. No se crearon documentos productivos ni se hizo nueva prueba de Firebase en emulador. Sin revisión visual independiente en navegador.
