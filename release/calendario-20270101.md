# Calendario 2027 y cobertura de fin de 2026

## Autorización y alcance
Usuario autoriza activar la cobertura histórica y el calendario completo de 2027, sin modificar plazos ya registrados. Aclaración final: recepción física **30/12/2026**, no 30/12/2024. No se generan ni editan remisiones en esta intervención.

Nueva versión `2027-v1`: cobertura de cálculo 18/12/2026–14/01/2028. Tabla de 381 fechas de recepción (hasta 02/01/2028), incluyendo las 365 de 2027. El calendario anterior tiene 351 fechas y termina el 17/12/2026; se conserva inmutable como respaldo histórico.

## Reglas de cálculo
Diez días hábiles desde el día siguiente a la recepción; sábados, domingos y feriados excluidos. Base: Ley 7544/2025, artículo 1. Semana Santa 2027: 25 y 26 de marzo. Se incluyen Navidad 2026 y Año Nuevo 2028 para los cruces de año.

El asueto del 31/12/2026 (Decreto 7402/2026) no es un feriado para el cómputo, conforme al artículo 7 de la Ley 7544. Ningún vencimiento de la nueva cobertura cae ese día; no se alteran los plazos históricos que ya estuvieran guardados.

No se identificaron decretos de traslado para 2027 en las fuentes oficiales consultadas al 01/01/2027. La versión usa las fechas legales originales; futuros decretos requieren nueva revisión/versionado.

Fuentes:
- https://www.bacn.gov.py/archivos/12908/2025_7544.pdf
- https://portal.ips.gov.py/sistemas/ipsportal/noticia.php?cod=5128

## Implementación
- spark-calendar.js: preserva referencia anual a versiones anteriores; límite 490 recepciones para una publicación atómica dentro de 500 escrituras.
- spark-records.js: prioriza la tabla vigente; solo si no existe el día consulta la versión histórica configurada para el año. Mensaje de error incluye recepción concreta.
- firestore.spark.rules: valida la misma selección de versión en servidor; configuración reservada a administrador/director. No se habilitan actualizaciones de calendarios o tablas anteriores.
- Bundle Firebase y referencias de caché actualizados.
- release/calendarios/2027-v1.json: calendario versionado.

## Verificaciones ejecutadas
- calendar-coverage.mjs: todas las recepciones de 2027 contra cálculo independiente; 30/12/2026→14/01/2027; 31/12/2026→15/01/2027; 24/03/2027→09/04/2027; 31/12/2027→14/01/2028; límites y duplicados. PASS.
- calendar-emulator.mjs: publicación atómica de 381 fechas; creación nueva con fecha de remisión antigua y recepción posterior; selección histórica; rechazo de recepción fuera de cobertura y versión repetida; calendario, tabla y remisión anteriores intactos; consulta/asistente sin autorización de publicación. PASS.
- operational-loading.mjs y remision-tracking.mjs: regresión de consultas, caché, ámbito, indicadores y estados. PASS.
- Compilación oficial de reglas Firebase con dry-run: PASS; advertencia preexistente de variable control sin uso.

## Protección de producción
Respaldo previo de settings/calendar, calendario 2026, 351 filas de deadlineDays y fechas/vencimientos de 296 remisiones. Activación con precondición sobre configuración y creación exclusiva de nueva versión; todos los registros operativos excluidos de las rutas de escritura. Comparación posterior requerida.
