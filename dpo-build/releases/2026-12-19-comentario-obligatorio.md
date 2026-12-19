# Aviso de comentario obligatorio

Autorizado por el usuario: implementar y publicar el aviso explícito.

El lote indica «Falta comentario obligatorio. Abra el lote y complete el campo Comentario». Cerca del botón se muestra «Complete los comentarios pendientes para habilitar la conciliación». Si existen otros lotes habilitados, el mensaje aclara que los comentarios pendientes habilitarán también los restantes. El aviso desaparece cuando se completan los comentarios o termina el proceso.

Archivos: bulk-conciliation-ui.js; managed-records-ui.js, app.js e index.html por referencias de caché; tests/bulk-conciliation-ui.mjs.

Pruebas ejecutadas: sintaxis y prueba DOM de conciliación con uno y cinco lotes; texto junto al lote, aviso cercano al botón, desaparición tras completar, ausencia de escrituras sin confirmación, consulta con errores, guardado y actualización correctos. Sin escrituras en producción ni cambios de reglas, datos o validaciones de Firebase.
