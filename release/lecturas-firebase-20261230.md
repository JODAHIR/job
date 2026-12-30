# Optimización de lecturas — 30/12/2026

Autorización: optimizar Dashboard y Seguimiento de remisiones, luego PDF, verificar y publicar.
Entorno confirmado mediante metadatos: controldoc-385bd, (default), Standard, nam5, cuota gratuita. No se consultaron ni modificaron registros operativos productivos. Sin cambios de reglas, perfiles, índices o colecciones.

## Cambios
- Dashboard/inventario: caché de sesión de hasta 24 horas, reutilizada únicamente tras leer el perfil, controles de remisión y guardas de lotes actuales. Un cambio de verificación (que modifica lotManagement sin cambiar remisionControls), de inventario, de identidad o de permisos invalida la reutilización. Actualizar sigue forzando lectura completa. Se verifican controles y guardas durante cargas nuevas para rechazar carreras concurrentes.
- Seguimiento: carga los descendientes del período, gerencia y CAC seleccionados; conserva cabeceras para filtros y navegación. Estado y acordeones se resuelven localmente. Al volver al Dashboard se recupera el ámbito completo para no truncar el avance por responsable ni otros indicadores independientes.
- PDF: mantiene todos los CAC y las cabeceras de remisiones de la gerencia, pero obtiene descendientes solo del período solicitado mediante consultas relacionadas y paginación. Conserva comprobaciones de conciliación, observaciones, permisos y cambios concurrentes de controles, guardas y cabeceras.

## Pruebas ejecutadas
- Cargas operativas: aislamiento por período, invalidación por versión y guardas, cambios de permisos, usuario inactivo, carreras concurrentes, caché caducada, escritura fallida, actualización forzada, paginación y resultados completos.
- Dashboard con datos ficticios: 430 registros devueltos en carga fría frente a 18 después de 10 minutos con versiones intactas; métricas idénticas. Son registros devueltos por el lector, no una medición de lecturas facturadas (no incluyen consultas vacías ni lecturas de reglas).
- PDF en emulador: lectura en dos gerencias, 12/10 registros recuperados, período ajeno con 40 documentos excluido, PDF final/faltantes generado, usuario inactivo y escrituras de Consulta operativa denegadas, condiciones de cierre conservadas.
- Navegador con API simulada: Seguimiento pide ámbito, cambia período, limpia filtros, no recarga al abrir acordeón o cambiar estado; Dashboard recupera inventario completo. Sin errores, vista móvil correcta.
- Regresiones: Consulta operativa, permisos de informes, modelo y acordeones de Seguimiento; compilación aprobada.

## Limitaciones y riesgos
La primera carga completa del Dashboard todavía necesita el inventario: no se introdujeron resúmenes persistentes ni escrituras masivas. La reducción depende de la reutilización y de seleccionar períodos en Seguimiento/PDF. Los controles de integridad y permisos siempre se consultan; no se garantiza un porcentaje de ahorro real. Los cambios fuera de los flujos que actualizan controles requieren Actualizar. No se habilitaron ajustes anteriores pendientes ni el nuevo semáforo solicitado para los encabezados, que se revisará separadamente.
