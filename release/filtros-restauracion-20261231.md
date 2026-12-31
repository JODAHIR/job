# Filtros manuales y restauración administrativa — 31/12/2026

Autorizado implementar y publicar filtros, preparar recuperación del lote indicado y agregar restauración exclusiva para administrador.

Filtros: período actual en horario de Paraguay (1–15 primera quincena; desde 16 segunda), botón Aplicar filtros en panel general, Seguimiento y Avance por responsable. La edición y el restablecimiento no consultan datos ni cambian resultados hasta aplicar. Todos los períodos permanecen disponibles. Cambiar gerencia actualiza los CAC del formulario sin leer Firebase. Cambios no aplicados se descartan al salir del panel.

Restauración: botón en Registros eliminados, solo para administrador técnico activo. Primero revisión contra servidor; luego motivo y confirmación. Rechaza remisión anulada, controles inexistentes, documentos vinculados, reserva ajena, duplicados, cambios concurrentes y revisión vencida. Conserva identidad, cantidad e historial original; auditoría atómica con antes/después y motivo. Incrementa revisión y control para invalidar caché y verificaciones anteriores. No restaura documentos ni concede permisos a otros roles.

Reglas: cambio acotado en managedUpdate para permitir exclusivamente restauración de lotes por technical, pendiente y cero documentos, sin modificar otros campos. Mantiene schema/basic/locked/audited/fenced existentes. Reglas activas respaldadas localmente y comparadas: solo esta adición. Emulador y compilación remota aprobados.

Pruebas ejecutadas: current-period (15/16 y cambio de año Paraguay); manual-filters-browser (Remisiones/Seguimiento, edición sin lecturas, una carga al aplicar, reset sin consulta); role-home-browser (cinco roles); read-optimization-browser; remision-tracking; consulta-operativa con visibilidad de Restaurar solo technical; operational-loading; lot-restoration-emulator (restauración con auditoría, repetición rechazada, cuatro roles bloqueados incluyendo escrituras directas, documentos, duplicado y concurrencia). Pruebas con datos ficticios. Ninguna garantía de seguridad absoluta; cambio de reglas revisado y validado para el alcance descrito.

Lote solicitado: LOT_11_SCA-EVAL_0402_2026_2, id c9bde370-173d-4600-9a3a-1e43c53ab723. Revisión real de solo lectura: Gerencia Centro, noviembre 2026 Q2, remisión 5845cb27-63a9-416f-8fc6-581c4e82b8e9 vigente; revisión lote 4, control 12; cantidad declarada 0; cero documentos; ocho lotes en la remisión; ningún duplicado activo; reserva coincide. Preparado para restauración; no reactivado durante esta revisión. Los datos se vuelven a comprobar al confirmar en el sistema.

Anotación posterior: resumen a la derecha de Gerencia (año/CAC distintos/documentos declarados) revisado, aún sin implementación. Para Todos los años mostrar lista/rango de años presentes y contar CAC distintos una sola vez; cantidades según filtros aplicados; datos no evaluables sin total ficticio. Requiere confirmar ese alcance adicional.
