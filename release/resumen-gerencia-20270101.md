# Resumen por gerencia — 01/01/2027

Autorizado implementar y publicar el resumen a la derecha del encabezado de cada gerencia en Seguimiento de remisiones.

Muestra Año/Años | CAC | Documentos. Lista años presentes en las filas del ámbito aplicado; cuenta CAC distintos sin repetir por quincena/año; suma cantidades declaradas. Respeta todos los filtros aplicados, incluido Estado. No modifica el semáforo, cuyo alcance sigue excluyendo el filtro Estado para evitar falsos completos. Valores inválidos se muestran como No evaluable. Diseño a la derecha en escritorio y debajo del nombre en móvil.

Archivos: remision-tracking.js/.css, referencias de versión en app.js/index.html, pruebas de modelo y navegador. No cambia Firebase, permisos ni registros; no añade consultas.

Pruebas ejecutadas: remision-tracking.mjs (CAC repetidos entre períodos/años, filtros, total declarado, cero y no evaluable, regresiones de semáforo/agrupación); tracking-heading-browser.mjs (datos ficticios, posición a la derecha, 390 px sin desbordamiento, filtros pendientes frente a aplicados, cero solicitudes adicionales). Captura móvil revisada. Todos los controles pasaron. No se reactivó el lote previamente preparado.
