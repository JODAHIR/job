# Motivos visibles y confirmación de conciliación

Autorización: implementar y publicar el ajuste solicitado el 18/12/2026.

Los encabezados de los acordeones muestran la causa concreta de bloqueo, sin exigir abrirlos. Los mensajes de consulta fallida también permanecen visibles. El resumen explica cuando ningún lote está habilitado y orienta a completar la revisión. El botón requiere al menos un lote habilitado y la casilla de confirmación marcada; el envío comprueba nuevamente esa condición. Las consultas y los cambios de campos nunca ejecutan verifyLot.

Archivos: bulk-conciliation-ui.js, styles.css, managed-records-ui.js y app.js (referencias), index.html, tests/bulk-conciliation-ui.mjs.

Pruebas ejecutadas: sintaxis; prueba DOM de uno y cinco lotes, comentario obligatorio, motivo de observaciones visible, fallo de consulta visible, ausencia de escrituras antes del envío, bloqueo sin confirmación, escritura tras envío y cierre/actualización. Correctas. No se realizaron escrituras en producción. Reglas, permisos y backend sin cambios.
