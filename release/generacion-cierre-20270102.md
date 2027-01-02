# Cierre automático al generar remisiones — 2027-01-02
Solicitud: cerrar el formulario cuando se crean correctamente las remisiones.

Cambio: tras actualizar la lista y mostrar el aviso de registros creados, se cierra el diálogo si hay creaciones y no hay errores ni remisiones dadas de baja que requieran revisar el resultado. Los CAC vigentes omitidos no impiden el cierre. Ante errores, bajas o ausencia de creaciones se mantiene abierto el resultado.

Archivos: app.js, index.html (versión de caché), tests/generation-close.mjs.
Pruebas ejecutadas: cierre exitoso, creadas y existentes, actualización de lista, errores parciales, bajas, ningún registro creado y fallo de conexión. PASS. Pruebas con respuestas simuladas; sin escrituras reales.
Sin cambios de permisos, Firebase ni reglas de generación.
