# Acceso a reportes documentales y resumen por gerencia — 2026-12-17

Implementación y publicación autorizadas.

Gerente y Asistente activos pueden abrir Reportes documentales y Resumen por gerencia, consultar y exportar PDF/Excel. Administrador y Director conservan las opciones anteriores. Se filtran menú, rutas directas y selector de informe; se valida el tipo al exportar. Usuarios inactivos y roles desconocidos no obtienen acceso.

Datos limitados al ámbito previamente autorizado: firebase-client.load obtiene las gerencias del perfil y sparkAPI report usa esa carga; readScope de Firestore ya permite esas lecturas según gerencia. No se modifican reglas ni datos ni permisos de escritura.

Archivos: permissions.js, navigation.js, navigation-ui.js, phase3-ui.js, app.js, index.html y tests/report-access.mjs.

Pruebas aprobadas con datos ficticios: cuatro roles activos, menú/rutas, opciones nuevas, rechazo de inactivos, filtro de gerencia ajena, generación de PDF/Excel y permisos de escritura. Regresiones operational-routing y remision-report aprobadas. Revisión estática de carga/lectura por gerencia; no se realizó sesión con cuentas productivas ni nueva prueba de reglas en emulador.
