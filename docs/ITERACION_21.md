# Iteración 0.21 — Optimización y laboratorio SQL Server

- Estadísticas, mensual, tendencia y comparaciones ahora usan agregados por sonda/mes/día en la BD; consultas HQL proyectadas y parametrizadas. Preserva media de medias individuales sin redondear antes de consolidar, conteos, signos, no datos, estado actual y corte temporal. Se omiten no finitos mediante límites de Double; diferencias diminutas por aritmética de coma flotante son posibles. Sin nuevas dependencias ni cambios de esquema H2. Histórico individual sigue entregando puntos crudos para exportación.
- Lotes de hasta 1000 IDs (también última lectura del mapa), nunca IN vacío. Comparación diaria solo para cinco sondas seleccionadas; consolidado por sonda independiente.
- Carga H2 reproducible de 108000 lecturas: compara resultados exactos dentro de tolerancia, mide consulta antigua/materialización vs nueva proyección. Los tiempos de una ejecución local de CI no son benchmark definitivo ni medición de memoria, red, concurrencia o SQL Server.
- Laboratorio SQL Server aislado con bases sintéticas, índices, vistas y permisos mínimos. Sin credenciales incorporadas, sin DDL automático en prod, sin relajar TLS. Prueba Spring Boot opt-in usando exclusivamente DeepTrack_App_Lab y login dedicado. Los scripts requieren instancia y certificado reales. No se ha ejecutado SQL Server en el entorno de desarrollo de esta iteración.
- Etiqueta de datos de laboratorio en interfaz, CSV, PDF y XLSX; exportaciones siguen usando las mismas lecturas. No son datos oficiales.
- No modifica main ni test. Pendiente: ejecutar SQL Server real, planes, latencia p95, RAM, múltiples usuarios y Maps. La seguridad institucional sigue siendo requisito obligatorio.

### QA complementario
Revisión de permisos: no conceder CONTROL; denegar escrituras específicas, pues DENY CONTROL puede cubrir SELECT. El script de verificación comprueba vistas y origen. La prueba H2 usa un periodo completo anterior al mes actual y el test SQL verifica explícitamente la exclusión futura mientras corresponda. Se añade carga HTTP optativa con TLS validado, rechazo de prod no-lab y concurrencia acotada; todavía no se ejecuta contra una instancia real.
