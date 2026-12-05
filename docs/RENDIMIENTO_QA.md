# Medición reproducible de rendimiento y memoria

## Comparación
- Comparar main 0.28 y dev 0.33, mismo equipo, Java/Node, navegador, volumen, configuración, clave Maps y dataset sintético; sesiones separadas y reinicio entre versiones.
- Registrar SHA, hardware, versiones, número de sondas/lecturas y condiciones. No medir sobre producción sin autorización.
- En frontend ejecutar npm run bench:historico. Reporta tiempo mediano de selección de puntos y heap/RSS del proceso Node antes/después de GC; no representa el navegador ni la memoria pico.
- Para HTTP usar carga-http.py en H2 local o SQL Lab autorizado con --json archivo-nuevo.json; repetir al menos tres veces con 1, 4 y 8 solicitudes concurrentes. Una sesión compartida no equivale a usuarios independientes.
- Medir en navegador tiempos desde navegación hasta mapa usable y desde selección hasta histórico dibujado; 30 repeticiones por caso, registrar p50/p95 y errores. Google Maps real requiere clave restringida.
- Registrar RAM del proceso Java (RSS/working set, heap con jcmd GC.heap_info), navegador (administrador de tareas, pestaña y procesos), CPU y pico durante históricos de 20,000 registros y exportaciones. No ejecutar GC manual durante el escenario de usuario; usarlo solo para diagnóstico separado.
- Abrir/cerrar histórico 30 veces, cambiar rangos y exportar; comprobar memoria tras estabilizar, ausencia de crecimiento sostenido y que no se pierdan lecturas. No fijar límites de heap hasta medir y reservar margen.
- Metas de requisitos: mapa <=3 s, histórico <=2 s en condiciones acordadas. Registrar p95 y evaluar con TI; los tiempos de API no equivalen a tiempos de pantalla.

## Plantilla
| SHA | Escenario | Sondas/lecturas | p50 ms | p95 ms | Errores | RSS Java pico MiB | RAM navegador pico MiB |
|---|---|---|---|---|---|---|---|
| Pendiente | Mapa / histórico / exportación | | | | | | |

No se han ejecutado mediciones de extremo a extremo ni memoria real en esta entrega.
