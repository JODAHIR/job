# CSV de carga masiva: tipos documentales en columnas

Autorización explícita del usuario para implementar y publicar.

- Plantilla y exportación: una fila por CAC; columnas gerencia, cac, anio, mes, quincena, seguidas de los códigos documentales disponibles.
- Plantilla con cantidades vacías. Exportación con cantidades seleccionadas.
- Importación matricial: celdas vacías omitidas; cero válido. Se conserva el CSV anterior tipo/cantidad.
- Se mantienen permisos, período único, control de duplicados, lotes existentes, revisión previa y guardado por bloques.
- Archivos: lot-bulk-data.js, lot-bulk-ui.js, app.js e index.html (actualización de caché).
- Sin cambios en Firebase, reglas ni datos existentes.

Comprobaciones ejecutadas con datos simulados: exportación/importación matricial, formato anterior, coma/punto y coma, cero, vacíos, encabezados duplicados, ancho incorrecto, cantidades inválidas, duplicados, ámbito, período y lotes existentes. Se comprobó además revisión sin escrituras, guardado parcial, reintento solo de fallidos y división de 201 lotes en bloques de 200 y 1. Sintaxis de módulos correcta. No se crearon lotes reales.

Los tipos disponibles pueden variar entre CAC; al importar se comprueba cada cantidad contra la configuración de su remisión. No se permiten crear lotes existentes aunque se rellenen sus celdas.
