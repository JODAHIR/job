# Consulta operativa — 2026-12-29

Autorización: implementar el rol para anyortizch@gmail.com, con consulta de todas las gerencias y sin modificaciones. La asignación se realiza después de publicar y verificar las reglas y la aplicación.

## Alcance
- Rol `consulta` activo: remisiones, lotes, documentos, observaciones y reportes documentales/resumen por gerencia en todas las gerencias.
- Inicio en Remisiones; rutas de creación, carga masiva, administración y dashboard restringidas.
- No permite crear, editar, eliminar, comentar, conciliar, individualizar ni cambiar estados, incluso si la identidad aparece entre responsables/verificadores.
- Sin acceso a listados de usuarios, solicitudes de acceso o asignaciones administrativas.
- Se conserva el ámbito y permisos anteriores de los demás roles.

## Implementación
Permisos y navegación en `docs/dpo/cdq-v3/src`, opciones de perfil en `cloud-ui.js`, filtros de reporte y controles visibles. Lectura global separada de lectura administrativa en `dpo-build/firebase-client.js`. Denegación adicional de operaciones del adaptador Spark. Reglas Firestore: nuevo rol de lectura, validación de perfil y exclusión explícita de conciliación y escritura de claves sin cambios.

## Verificación
- 120 comprobaciones de reglas en emulador: lectura y consultas por colección, escritura/actualización/borrado denegados, usuario inactivo, datos administrativos, autoelevación, acceso anónimo y ámbito previo del asistente.
- Pruebas de menú/rutas, controles de tablas, ausencia de registro flotante, bloqueo de conciliación aún con designación.
- Regresión de reportes (PDF/Excel), registro individual y navegación de escritorio/móvil.
- Compilación del aplicativo correcta; validación remota de reglas con dry-run correcta.
- 18 pruebas previas de permisos e integridad de custodia superadas.
- Respaldo de reglas publicadas cotejado con la base: sin diferencias antes del cambio.

## Límites
Las pruebas usan identidades y datos ficticios en emulador; no se crean registros operativos de prueba en producción. La asignación y publicación se documentan por separado al concluir. Las reglas modificadas requieren revisión y validación continua; las pruebas no equivalen a una auditoría exhaustiva.
