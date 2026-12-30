# Seguimiento de remisiones — 30/12/2026

Autorización explícita del usuario para publicar la página preparada y revisada en demo.

Nueva ruta: #/informes/tracking/list, en INFORMES / Seguimiento de remisiones.
Página de solo lectura para roles activos con acceso a informes, limitada al inventario autorizado existente. Sin cambios de reglas, perfiles ni datos Firebase.

Agrupación por gerencia, período, expediente y fechas de remisión/recepción. CAC ordenados, lotes verificados vigentes y conciliados, suma de documentos declarados, estado y última verificación realizada. Filtros por gerencia/CAC/año/mes/quincena/estado; totales y casos sin datos; diseño adaptable.

Archivos: app.js, navigation.js, navigation-ui.js, permissions.js, phase3-ui.js, index.html; nuevos remision-tracking.js y remision-tracking.css; pruebas de modelo.

Verificación: pruebas de modelo, integridad, permisos/rutas y regresión de Consulta operativa e informes aprobadas. Demo comprobada en escritorio y móvil sin solicitudes externas. No se inició sesión como otros usuarios ni se alteró Firebase.

Limitación: la carga de datos reales depende del inventario autorizado y de la disponibilidad/cuota Firebase existente. No se incluyen los ajustes previos pendientes del avance por responsable.
