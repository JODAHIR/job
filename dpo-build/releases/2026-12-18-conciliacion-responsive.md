# Formulario de conciliación adaptable

Alcance autorizado por el usuario: ampliar formulario, mejorar consulta y usar acordeones al seleccionar varios lotes; implementar y publicar.

Cambios: ventana hasta 1000 px con adaptación móvil, cantidad/comentario en columnas, casilla de confirmación alineada; singular «Conciliar 1 lote»; acordeones independientes solo para selección múltiple con estado visible; consulta de hasta tres lotes simultáneos con progreso, conservando el orden y aislando errores. El guardado continúa secuencial y conserva validaciones, permisos y operación identificada.

Archivos: bulk-conciliation-ui.js, styles.css, managed-records-ui.js y app.js (versiones de importación), index.html (caché), tests/bulk-conciliation-ui.mjs.

Verificación: sintaxis correcta. Prueba DOM con uno y cinco lotes: apertura inmediata, límite tres, errores aislados, observaciones abiertas omitidas, guardado y actualización al cierre. Pruebas direct-document, lot-documents-dialog y document-comments correctas. Chrome local con formulario de un lote: 1868x914, 1444x914 y 390x844 sin desbordamiento, botón visible.

No se modificaron reglas ni backend, ni se conciliaron lotes reales durante las pruebas. El número de consultas por lote no aumenta; el paralelismo reduce la espera acumulada pero no se midió latencia real de producción. Con muchos lotes se conserva desplazamiento accesible y los acordeones reducen el contenido visible.
