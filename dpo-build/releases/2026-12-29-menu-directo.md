# Consultas directas y registro flotante

Autorización: usuario autorizó implementación/publicación y pidió continuar el 29/12/2026. Base actual c8ee80151735b3accf61024e9c1a75ba37cb0302 para conservar cambios posteriores a la versión anterior.

Cada nombre de módulo navega directamente a su consulta. Se retiran los subaccesos Consultar y Registrar; las funciones especiales permanecen bajo una flecha independiente. En consultas con alta autorizada se muestra + Registrar flotante, reutilizando el manejador data-new y el formulario existente. No aparece en carga masiva ni en páginas sin alta. El botón se oculta mientras el menú móvil está abierto y se reserva espacio inferior para no cubrir contenido.

Archivos: navigation-ui.js, styles.css, app.js (versión de importación), index.html (caché), tests/navigation-direct-browser.mjs.

Pruebas ejecutadas: sintaxis; navegador Chrome local con datos ficticios: cuatro roles y siete módulos, consulta directa, solicitud de registro, carga masiva, resumen por gerencia, ausencia de subaccesos redundantes, ventana escritorio y móvil 390x844 sin desbordamiento. direct-document y report-access correctas (registro, permisos y exportaciones PDF/Excel). Se restauró dependencia temporal de pruebas y reutilizaron dependencias locales; no se modificaron dependencias del repositorio.

No se cambiaron roles, reglas ni datos Firebase. No se crearon registros de prueba en producción. Las rutas existentes se conservan para enlaces previamente guardados. Los botones de creación propios de cada pantalla se conservan.
