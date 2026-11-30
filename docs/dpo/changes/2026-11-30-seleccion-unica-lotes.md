# Selección única de lotes — 30/11/2026

Autorizado por el usuario. Una casilla por lote con atributos de elegibilidad para conciliación y eliminación; una casilla general selecciona los registros disponibles de las filas visibles. La selección se comparte entre las acciones. Una acción se deshabilita si algún lote marcado no es elegible para ella. Se conservan el límite de conciliación de 50, la revisión previa, la confirmación y el motivo obligatorio para eliminación. No se cambia el backend ni las reglas.

Los botones Nuevo registro por GDZS, Agregar lote individual, Conciliar seleccionados y Eliminar seleccionados se reúnen en una barra con adaptación a pantallas pequeñas.

Archivos: managed-records-ui.js, bulk-conciliation-ui.js, nuevo lot-selection-ui.js, app.js e index.html.

Verificado: sintaxis JavaScript, selección general, exclusión de filas ocultas al seleccionar todas, selección parcial, habilitación por acción y ubicación de cuatro botones en una barra mediante DOM simulado. No se ejecutaron conciliaciones ni eliminaciones de prueba en producción. No se realizó comprobación visual autenticada.
