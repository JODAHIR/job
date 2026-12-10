# Omitir cantidades cero y vacías en carga masiva

Autorización explícita: «publicalo».

- CSV matricial y anterior: cantidades 0 o vacías se omiten al preparar la selección.
- Exportación: las cantidades cero se representan como celdas vacías.
- Selección manual masiva: los lotes con cantidades 0 o vacías se excluyen del plan; no se envía ninguna solicitud si todos están omitidos.
- Resumen, progreso y aviso final se calculan con los lotes incluidos. Los omitidos no quedan como fallos ni cambios pendientes después de una carga correcta.
- Cantidades negativas, fraccionarias o fuera de rango siguen sujetas a validación.

Archivos: lot-bulk-data.js, lot-bulk-ui.js, app.js e index.html (caché). No se modifican datos existentes, reglas ni el registro individual.

Verificación con datos simulados: ambos formatos CSV, exportación, selección con ceros/vacíos/positivos, ausencia de llamadas cuando todo se omite, progreso con total correcto, guardado parcial, reintentos y 201 lotes en bloques. Sintaxis correcta. No se crearon ni eliminaron registros reales.
