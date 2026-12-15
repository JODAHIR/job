# Informe de pendientes — 2026-12-15

Corrección y publicación autorizadas por el usuario.

El Informe de faltantes incluye documentos en estado Pendiente y documentos con observaciones activas Pendiente o En proceso, independientemente del estado documental o la conciliación del lote. Cada documento se cuenta una sola vez; el PDF mantiene cantidades por CAC. Excluye registros eliminados/anulados y otros ámbitos o períodos. Observaciones regularizadas no generan pendientes por sí solas.

Archivos: faltantes-domain.js, faltantes.js, remision-report-ui.js, remision-management.js, app.js, index.html y bundles Firebase/faltantes; prueba tests/pending-report.mjs.

Pruebas aprobadas: selección y exclusiones, observaciones múltiples, resumen por CAC, inventario completo, permisos de reportes, 14 regresiones de providencia y compilación. PDF ficticio de 2 páginas renderizado y revisado visualmente. La primera ejecución de compilación se lanzó en un directorio sin package.json; repetida correctamente en dpo-build. Render realizado con Poppler del sistema por incompatibilidad del runtime incluido.

No se modifican datos productivos, reglas de Firestore ni permisos. La prueba usa datos ficticios, no certifica las cantidades actuales de Gerencia Sur Este. Los PDFs ya descargados requieren regeneración.
