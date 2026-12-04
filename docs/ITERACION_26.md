# 0.26 — Monitoreo y Sistema de Alertas

- Adapta las reglas y el centro de alertas de test sin fusionar su código antiguo. Mapa, lista y filtros comparten condición; las advertencias se distinguen de alertas críticas.
- H2 conserva límite superior demostrativo de 20 m, margen de 2 m; límite inferior opcional. Producción mantiene evaluación deshabilitada y límites vacíos por defecto. La vigencia es independiente de condición y conectividad.
- Endpoints de criterios e historial únicamente para los roles de consulta existentes. Reevaluación del último mes con reglas actuales, no bitácora; consulta histórica acotada a 20,000 registros y muestra hasta 100 coincidencias recientes. No hay avisos automáticos.
- Sin dependencias nuevas, cambios de esquema ni escritura institucional. Requiere criterios aprobados, validación de SQL Server y Google Maps real.
