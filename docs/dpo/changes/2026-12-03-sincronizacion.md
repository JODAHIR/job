# Sincronización y recarga por gerencia

## Autorización y entorno
Implementación y publicación autorizadas por el usuario. Configuración revisada: controldoc-385bd, adaptador Spark, emuladores desactivados. No se modificaron datos reales, credenciales ni reglas durante el desarrollo.

## Cambios
- Después de una operación local, se vuelven a consultar las colecciones de la gerencia afectada. Las demás solo se reutilizan si proceden de lecturas completas del servidor, de la misma sesión y perfil, y tienen menos de 60 segundos.
- Actualizar, informes solicitados al adaptador, arranque sin datos recientes, cambios de permisos y operaciones globales conservan la consulta completa. Un error invalida la reutilización.
- La vista reciente permite navegar por el menú mientras sincroniza. El contenido de consulta permanece visible; las acciones y formularios se habilitan al confirmar los datos. No se muestran inventarios parciales como completos.
- Los controles administrativos de lotes se preparan al abrir Lotes o Documentos. Las operaciones que necesitan esos controles esperan su preparación y conservan las transacciones y permisos existentes.
- La actualización manual no interrumpe un diálogo abierto; se mantiene la advertencia de cambios del formulario masivo.
- Se informa cuando se han conservado datos recientes de otras gerencias.

## Archivos
Firebase: firebase-client.js, nuevo scope-read-cache.js y bundle generado. Interfaz: app.js e index.html. Prueba reproducible: dpo-build/tests/sync-loading.mjs.

## Verificación
- Pruebas con servidor simulado: en dos gerencias, las lecturas operativas tras guardar una gerencia pasan de 20 a 10. No equivale a medir segundos reales de producción.
- Comprobados: recarga manual completa, perfil modificado, sesión distinta, caducidad, fallo de escritura, límite de 3000 registros, inventario completo y preparación diferida única.
- Comprobación DOM: menú disponible y contenido bloqueado durante la vista reciente; recuperación de Actualizar tras error.
- Compilación y comprobaciones de sintaxis satisfactorias.

## Límites y riesgos
La primera carga sin información reciente todavía consulta todo el ámbito autorizado para conservar totales completos. El tiempo real depende de la red y del volumen. Tras una operación local, los datos de otras gerencias pueden tener hasta 60 segundos; Actualizar fuerza la lectura completa. La preparación de controles sigue utilizando las validaciones transaccionales existentes y no constituye una conciliación automática.
