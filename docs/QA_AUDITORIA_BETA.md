# Auditoría beta — 11 de diciembre de 2026

Base main e72b00b (135 pruebas aprobadas) y dev ab47f6e (138). Dos pruebas SQL Server omitidas por rama. 8 módulos compartidos verificados por SHA de blob: 16 casos aislados, 12 correctos y 4 fallos de fechas/orden. Tras corregir, 18/18 comprobaciones aisladas correctas; CI de los nuevos commits pendiente.

- Parseo estricto de fechas locales registradas; no normaliza días inválidos ni 24:00. Admite hasta nueve decimales y conserva orden submilisegundo; empates exactos conservan orden original. Eje gráfico sigue en ms, presentación en segundos.
- Suite adicional de 18 pruebas: fechas, CSV, coordenadas, alertas, intervalos, lecturas, guardia de exportación, reducción gráfica y estadística.
- No eliminar métodos de repositorio usados por laboratorio/QA ni clases Spring por ausencia de llamadas directas. Revisar referencias antes de quitar código. Pendientes SQL Server, Maps real, auditoría Maven, lockfile en Git, compatibilidad y concurrencia.
