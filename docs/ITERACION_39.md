# 0.39 — Validación Final Pre-Beta

- Redondeo y medias Java evitan saturación de long y desbordamiento por resta; agregados no finitos devuelven 422 sin inventar cifras. No garantiza AVG de SQL Server ante extremos ni escala de gráfica/PDF.
- Pruebas numéricas, E2E de calidad y salud, recuperación ante 503, cierre de sesión y denegación a analista. CI habitual utiliza Node 22 coherente con README y ejecuta microbenchmark sin umbral de rendimiento.
- Matriz de regresión pre-beta y criterios actualizados. Sin dependencias nuevas, cambios de esquema, autorización de producción ni credenciales. Lockfile, auditoría Maven, SQL Server, concurrencia de escritura y validación de infraestructura pendientes.
