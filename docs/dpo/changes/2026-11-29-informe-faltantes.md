# Informe de documentos faltantes — 29/11/2026

Autorización: usuario aprobó la demostración de providencia y anexo, aclarando que no requiere conciliación completa.

Se agrega Informe de faltantes en los grupos de Remisiones. Reutiliza la lectura completa y control de permisos de readRemisionClosure, sin exigir closure.eligible para este nuevo informe. Incluye únicamente documentos individualizados con estado Pendiente, dentro de gerencia y período; excluye documentos, lotes y remisiones eliminados o anulados. Las observaciones regularizadas se excluyen del detalle. Orden ascendente por CAC, lote y documento. No infiere faltantes a partir de diferencias de cantidades.

Providencia con fecha de Paraguay, expediente, gerencia, quincena y emisor; anexo paginado y exportable a PDF para impresión. El informe de cierre conserva su validación de conciliación completa. Sin escrituras de datos ni cambios de reglas o permisos.

Archivos: dpo-build/faltantes-domain.js, faltantes.js, remision-custody.js, providencia.js (exportación del logo), build.mjs; cliente remision-report-ui.js, remision-management.js, app.js e index.html.

Verificación: filtros de ámbito/período/estado, exclusiones, falta de inventario, pendientes sin conciliación, PDF vacío y emisor faltante, paginación de 100 registros, interfaz con cierre no elegible y faltantes disponibles; compilación del generador PDF. Revisión visual de providencia, anexo y página de continuación renderizadas. No se consultaron documentos reales ni se ejecutaron escrituras en producción. No se reejecutaron pruebas de reglas, que permanecen sin cambios.

Límites: se mantiene el límite de inventario de la consulta existente; se informa error ante lectura incompleta o modificaciones concurrentes detectadas. Los informes son generados al solicitarse, no archivados como PDF inmutable.
