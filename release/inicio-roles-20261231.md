# Inicio por rol — 31/12/2026

Autorizado implementar, verificar y publicar.

Asistente operativo inicia en Remisiones, incluso desde el antiguo enlace inicial Dashboard. Mantiene acceso voluntario a sus otras pantallas. Consulta operativa inicia en Seguimiento, sin menú ni ruta de Dashboard; conserva Reportes y comparativos (reportes documentales y resumen por gerencia), filtros y exportación, sin permisos de modificación. Administrador/director conservan Dashboard y gerente Remisiones. Los enlaces autorizados a otros módulos se mantienen.

La selección se resuelve mediante onProfileValidated después de validar el perfil vigente en el servidor y antes de cualquier consulta operativa o vista en caché. No añade lecturas para obtener el perfil. Inicio y rutas de recuperación utilizan el destino del rol. No se modifican reglas, usuarios ni registros Firebase; se preservan las restricciones de escritura existentes.

Archivos: navegación, permisos, aplicación, referencias de módulos, cliente Firebase y su bundle; index y pruebas.

Pruebas ejecutadas y aprobadas: consulta-operativa.mjs (rutas, menú, prohibición de crear/editar/conciliar); role-home-browser.mjs (cinco roles, perfil inicialmente desconocido, inicio vacío/enlace Dashboard, recarga y reportes); read-optimization-browser.mjs (filtros, cargas y navegación); remision-tracking.mjs; operational-loading.mjs (callback anterior a consultas, caché, ámbito, permisos cambiados y consistencia); sintaxis de aplicación. Navegador con API simulada y datos ficticios; no se han probado sesiones reales de usuarios ni medido tiempos de producción.

No incorpora los trabajos anteriores que se dejaron pendientes. La mejora evita pasar por pantallas iniciales innecesarias; la duración final depende de la conexión y el volumen de datos del ámbito seleccionado.
