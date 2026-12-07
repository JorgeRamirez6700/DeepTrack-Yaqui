# 0.38 — Estabilidad Operativa

- Consultas GET/HEAD tienen plazo de 20 s incluyendo lectura del cuerpo; mantienen cancelación externa, liberan temporizadores y no reintentan automáticamente. No cancela ni reintenta escrituras ni certifica cancelación SQL. El plazo es provisional.
- Panel de salud solo administrador reutiliza endpoint protegido existente; comprueba a demanda disponibilidad y latencia HTTP sin información interna. No equivale a monitoreo continuo.
- Evita doble envío sincrónico de login. Pruebas de plazo, cancelación y resultado.
- Pendientes conflictos de edición (#26), resultado incierto de escrituras, pruebas prolongadas, SQL Server y medición real.
