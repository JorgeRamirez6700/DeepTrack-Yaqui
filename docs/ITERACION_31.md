# 0.31 — Estabilización de QA

- CI 0.29 y 0.30: backend y frontend correctos; E2E 8/9, timeout en consulta retrasada. La prueba esperaba una respuesta que la cancelación de 0.29 puede impedir.
- Adapta la prueba a cancelación de la petición antigua y verifica que la edición posterior se conserva. Mantiene pruebas unitarias de respuestas tardías incluso si el transporte ignora cancelación.
- No amplía el timeout global ni elimina la prueba. Pendiente confirmar en CI; no se considera bug de producción demostrado.
- Conserva el protocolo de no fusionar versiones fallidas y los issues abiertos hasta QA.
