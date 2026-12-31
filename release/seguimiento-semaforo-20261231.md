# Semáforo por quincena — 31/12/2026

Autorización explícita recibida para implementar y publicar.

Alcance: indicador en cada encabezado de gerencia/quincena con rojo Sin verificación, amarillo Verificado parcialmente, verde Verificación completa y neutral No aplica para anuladas. Incluye remisiones sin lotes como incompletas. Respeta período, gerencia y CAC; calcula antes del filtro Estado para impedir un verde por ocultación de pendientes. Los valores inválidos no permiten completo.

Archivos: remision-tracking.js, remision-tracking.css, referencias de caché en app.js/index.html; pruebas de seguimiento e integración.

Sin escrituras, consultas nuevas ni cambios de reglas Firebase. Mantiene optimización publicada b74de79326e14364c9ad1683740887e13a847c05. No incluye otros cambios aplazados.

Pruebas ejecutadas: remision-tracking.mjs (cantidades, filtros, estados, cero lotes, anuladas, alcance y agrupación); consulta-operativa.mjs (lectura y permisos); read-optimization-browser.mjs (aplicación con API simulada, navegación, filtros y acordeones sin cargas adicionales, móvil sin desbordamiento); comprobación de sintaxis app.js. Todas satisfactorias. Capturas locales revisadas para el indicador móvil.

Limitación: pruebas con datos ficticios, sin lectura de registros productivos ni medición de facturación Firebase. El indicador representa únicamente el ámbito seleccionado.
