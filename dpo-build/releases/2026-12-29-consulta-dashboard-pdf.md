# Consulta operativa: dashboard e informes PDF

Autorización: usuario autoriza implementar y publicar el acceso ampliado para Consulta operativa (perfil anyortizch@gmail.com existente).

- Dashboard general y filtros de consulta disponibles para Consulta operativa.
- Lectura de informes de remisión y faltantes de todas las gerencias, con vista previa y descarga PDF.
- Permiso de lectura separado de la gestión de custodia y conciliación; se conservan las condiciones del informe final.
- Sin cambios de perfil ni reglas Firestore. Sin permisos de creación, modificación, eliminación o conciliación.
- El avance por responsable continúa reservado a administrador/director.

Archivos: permisos, navegación, aplicación, dominio y lectura de custodia, interfaz de informes, nuevo visor PDF, estilos y referencias de caché.

Verificación: pruebas de Consulta operativa, informes y providencia; compilación; emulador Firestore con dos gerencias, lectura PDF y denegación de escrituras/custodia incluso si designado; navegador con datos ficticios, filtros, vista previa, descarga de ambos PDF, cierre y ancho móvil. Todas aprobadas. No se inició sesión como la usuaria.

Riesgo residual: la vista previa depende del visor PDF del navegador; se ofrece descarga directa. El informe final conserva los requisitos de conciliación.
