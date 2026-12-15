# Comentarios en documentos individualizados — 2026-12-15

Publicación autorizada por el usuario.

El popup de documentos desde Lotes muestra las observaciones existentes y permite agregar o editar comentarios con los permisos actuales. Guarda sin salir del popup, conserva otras observaciones y muestra errores sin perder el borrador.

Archivos funcionales: lot-documents-dialog.js, document-comments.js, app.js e index.html. Sin cambios de backend ni reglas Firebase.

Verificación: pruebas de guardado, permisos, validaciones, revisión, conservación de datos, interfaz DOM y regresión aprobadas. Emulador Firestore: alta, edición, auditoría, conflicto de revisión y rechazo de gerencia ajena aprobados. Vista previa de escritorio verificada; sin prueba visual móvil independiente. No se editaron datos productivos durante las pruebas.

Riesgos controlados: doble envío, borrador ante fallo, datos desactualizados y acceso fuera del ámbito. La primera observación mantiene el comportamiento existente de marcar el documento verificado con observación.
