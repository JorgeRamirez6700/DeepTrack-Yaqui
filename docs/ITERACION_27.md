# 0.27 — Reportes y Análisis Finales

- XLSX mensual auténtico con hojas Resumen y Sondas, además de CSV y PDF por impresión existentes. Reutiliza dependencias actuales; conserva valores firmados y ausentes, tipos numéricos y textos no ejecutables.
- Origen visible en exportaciones individuales y consolidadas: H2 ficticio, laboratorio sintético o institucional. Fuente desconocida bloquea exportación. CSV/XLSX incluyen periodo, fecha UTC de generación y metodología.
- El selector mensual abarca desde 2000 y respeta el límite 2100 de la API. El reporte se identifica por periodo y revisión para no exportar datos anteriores durante la actualización.
- Documenta que los consolidados usan estado/cuadrante actuales; no reconstruyen el inventario histórico. No modifica cálculo, esquema ni telemetría.
- Regresiones de XLSX/CSV, fuente, calendario y centro de alertas. Issues #20 y #21 quedan abiertos hasta confirmación QA.
- Pendientes: formato institucional aprobado, SQL Server real, gráficos nativos de Excel si son requeridos, seguridad y carga reales. No se certifica ausencia de vulnerabilidades.
