# 0.36 — Seguridad y Corrección de Regresiones

- El formulario de sonda inicia sin nueva lectura; muestra la última como texto. Edición de metadatos no reenvía una medición antigua. Se conserva la API y el modo de solo lectura institucional.
- Descargas individuales y consolidadas invalidan tareas al desmontar o cambiar periodo/revisión/fuente/usuario. Comprueban sesión con /api/auth/me antes de iniciar descarga. No revocan archivos ya descargados; impresión del navegador no pasa por esta guardia.
- Media incremental evita desbordamiento por diferencia de valores finitos extremos; variación no representable se muestra ausente. Pendientes SQL AVG, redondeo backend y gráfica/PDF con extremos; no impone rango hidrológico.
- Pruebas de guardia, valores extremos y flujo E2E de edición. Sin cambios de dependencias, esquema ni permisos. Pendientes concurrencia de escrituras, tiempo máximo de solicitudes, lockfile y auditoría Maven real.
