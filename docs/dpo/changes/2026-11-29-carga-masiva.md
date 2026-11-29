# Carga masiva de lotes y CSV — 29/11/2026

Autorizado por el usuario tras revisar la demostración y la propuesta de importación/exportación CSV.

## Alcance

Operativo → Lotes documentales → Nuevo registro por GDZS abre el panel de creación masiva. Permite elegir gerencias autorizadas, año, mes y quincena, seleccionar tipos por CAC, aplicar cantidades comunes, descargar plantilla, importar y exportar CSV, revisar y confirmar.

El CSV contiene gerencia, cac, anio, mes, quincena, tipo y cantidad. Acepta coma o punto y coma, UTF-8 y comillas; máximo 1.000 filas/1 MB y un período por carga. Las filas inválidas o duplicadas se excluyen y se detallan antes de cargar la selección. Las cantidades admitidas conservan la regla existente: enteros entre 0 y 1.000.000.

No modifica lotes existentes. Respeta remisiones vigentes, catálogo histórico y permisos existentes. Bloquea ámbitos ambiguos y lotes históricos sin clasificación. Divide solicitudes en grupos de hasta 200 lotes y mantiene resultados por lote; el reintento excluye los confirmados. El servidor conserva su comprobación transaccional de permisos y unicidad. Registro individual sin cambios.

## Archivos

- cdq-v3/src/lot-bulk-data.js: validación CSV y candidatos.
- cdq-v3/src/lot-bulk-ui.js: panel y confirmación.
- cdq-v3/src/lot-ui.js: acceso desde registro masivo.
- cdq-v3/src/app.js e index.html: actualización de referencias para carga de versión.

## Verificación

Pruebas locales aprobadas: sintaxis; importación/exportación; cantidades; ámbito y período; duplicados; remisión inexistente y ambigua; catálogo histórico; panel con permisos simulados; ausencia de guardado antes de confirmar; respuesta parcial y reintento solo de fallidos; recarga al cerrar; división de 201 lotes en 200 y 1.

No se crearon lotes de prueba en producción. No se modificaron Firebase, reglas ni permisos. No se ejecutaron nuevas pruebas de reglas: se reutiliza sin cambios generateLots/createTypedLot. La inspección visual con navegador local no pudo ejecutarse por restricciones del entorno; la interacción se comprobó en DOM simulado.

## Límites

La disponibilidad se muestra con los datos cargados; el servidor vuelve a comprobarla al guardar. Una interrupción de conexión puede dejar resultados sin confirmar: el reintento consulta la reserva de unicidad y no duplica. La carga no es una transacción única para todos los CAC; los resultados parciales se exponen por lote.
