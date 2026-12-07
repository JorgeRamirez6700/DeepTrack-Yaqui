# 0.37 — Observabilidad y Calidad de Datos

- Panel técnico de calidad basado en el listado existente, sin consultas adicionales ni escritura. Cuenta ausencia, valor no válido, fechas futuras/ausentes, atraso, falta de criterio y coordenadas inválidas. Los motivos se pueden superponer; no diagnostica conectividad ni el histórico completo. Conserva signos negativos.
- Tabla paginada de 50 filas, datos anteriores identificados ante fallo. Alertas incluye fechas futuras en filtro de atención.
- Prueba unitaria de clasificación; validación con fuente real, duplicados históricos, métricas del servidor y criterios institucionales pendientes.
