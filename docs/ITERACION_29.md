# 0.29 — Rendimiento y Estabilidad

- Cancela GET reemplazados o desmontados mediante AbortController en mapa, históricos, resumen, reportes, análisis y alertas. Mantiene guardas de vigencia para no aplicar resultados antiguos. No cancela ni reintenta escrituras.
- Evita emitir expiración de sesión por una respuesta ya cancelada. El resumen limpia datos previos al iniciar consulta; las exportaciones individuales comprueban nuevamente la fuente antes de descargar.
- Añade regresión de cancelación y conserva pruebas de respuestas fuera de orden. No cambia cálculos, esquema, dependencias ni límites de histórico.
- Cancelar fetch reduce trabajo del cliente, no garantiza cancelar una consulta SQL iniciada. Medir p95, uso de memoria, usuarios independientes y Maps real en staging antes de certificar RNF-08/09.
