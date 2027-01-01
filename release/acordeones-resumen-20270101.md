# Resumen general y acordeones — 2027-01-01

Autorización: usuario autoriza puntos 2–4 y reemplaza punto 1 por anotación del resumen general. Publicación incluida en propuesta autorizada.

## Alcance
- Seguimiento: título «Total de documentos» y Año | Mes | CAC | Remisiones | Documentos según filtros aplicados. Se conservan encabezados de gerencia existentes.
- Todos los formularios con Aplicar filtros: acordeón inicialmente abierto; se pliega al aplicar; puede reabrirse conservando valores. Restablecer solo modifica el borrador.
- Dashboard: avance por responsable y avance diario documental inicialmente plegados; estado de apertura conservado durante actualizaciones en la misma sesión.
- Sin modificaciones a Firebase, reglas, permisos o registros; sin consultas nuevas.

## Archivos
index.html; app.js; manual-filters.js; nuevo ui-accordion.js; responsible-progress.js; intelligence-ui.js; verification-progress.js; remision-tracking.js y .css. Versiones de recursos actualizadas para evitar caché anterior.

## Verificación ejecutada
- remision-tracking.mjs: sumas, CAC únicos, filtros, estados, datos inválidos y escape: PASS.
- manual-filters-browser.mjs: asistente/consulta, fecha actual, borradores sin cargas, Aplicar con una carga, plegado/reapertura y recarga: PASS.
- tracking-heading-browser.mjs: resumen general, filtros, encabezados conservados, móvil 390 px sin desbordamiento y cero peticiones adicionales: PASS.
- role-home-browser.mjs: cinco roles, consulta sin dashboard/escritura; paneles cerrados inicialmente, plegado de filtros internos y persistencia de apertura al cambiar fecha: PASS.
- Inspección visual de capturas escritorio/móvil con datos ficticios.

Las pruebas de navegador usan un servicio simulado; no realizan escrituras ni prueban transacciones reales de Firestore. No hay cambios de seguridad/backend.
