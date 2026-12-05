# 0.34 — Optimización de Memoria y Backend

- Históricos móviles y calendario usan proyección directa de fecha/profundidad, sin entidades Lectura gestionadas. Mantienen orden por fecha/ID, límites, null y rechazo 422. Métodos anteriores conservados por compatibilidad.
- Historial de alertas cuenta todas las coincidencias y retiene hasta 100 en una cola, evitando acumular todos los DTO de alerta. La consulta histórica sigue acotada a 20,001.
- Pruebas actualizadas para proyecciones y cola de 20,000 registros. Sin cambio de esquema o API pública; SQL Server real y medición RAM pendientes.
