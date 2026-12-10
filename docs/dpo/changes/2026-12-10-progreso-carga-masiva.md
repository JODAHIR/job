# Progreso real de creación masiva de lotes

Usuario autorizó implementar y publicar mediante «publica».

## Alcance
- Barra responsive con porcentaje entero y contador de lotes procesados sobre el total seleccionado.
- Contadores de creados, existentes y pendientes de reintento; resultado final con incidencias cuando corresponda.
- El adaptador Spark informa cada resultado después de finalizar su operación, sin temporizadores ni avance simulado. La interfaz evita contar dos veces los eventos y la respuesta final.
- El reintento reinicia la barra y procesa únicamente los lotes que siguen sin confirmación.
- Se mantienen transacciones, permisos, concurrencia, límites de 200 por solicitud y protección de duplicados. No se modifican reglas ni estructura de datos.

## Archivos
lot-bulk-ui.js, spark-lots.js, spark-api.js, firebase-client.js, bundle generado, app.js e index.html (versiones de caché).

## Comprobaciones ejecutadas
Pruebas DOM con datos simulados: actualizaciones durante la llamada, eventos duplicados, error parcial, resumen, reintento y carga de 201 lotes en bloques de 200 y 1. Prueba del adaptador: creados/existentes/errores/omitidos, validación previa y aislamiento de errores del observador. Regresión de sincronización y sintaxis satisfactorias. Compilación correcta.

Prueba reproducible del adaptador: node dpo-build/tests/lot-progress.mjs.
No se crearon lotes reales en producción durante las comprobaciones. No se ejecutó revisión visual en navegador. El 100 % significa procesamiento concluido; los errores se informan separadamente y permanecen disponibles para reintento.
