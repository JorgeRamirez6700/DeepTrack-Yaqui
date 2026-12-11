# Ronda de regresión básica (0.39)

Ejecutar CI habitual y conservar SHA, fecha, resultado y evidencia. Esta lista no reemplaza QA institucional.

| Sistema | Evidencia automatizada | Comprobación adicional |
|---|---|---|
| Login/logout/CSRF/roles | SecurityIntegrationTest y E2E | Revocación entre pestañas |
| CRUD H2 y datos firmados | SondaServiceTest y E2E | Ediciones simultáneas (#26) |
| Históricos y límites | Integración y E2E | SQL Server real y fechas |
| Estadísticas y reportes | Maven y pruebas de archivos | Agregados SQL extremos, gráfica/PDF (#25) |
| Alertas y calidad | Unitarias y E2E | Criterios y fuente autorizados |
| Salud y recuperación | E2E admin, 503 y recuperación | Disponibilidad real y latencia |
| Plazos de consulta | Unitarias | Red lenta y escritura incierta (#27) |
| Exportaciones | Unitarias y E2E | Cambio de sesión durante generación (#24) |
| Rendimiento | Microbenchmark Node y protocolo | RAM JVM/navegador, Maps real y carga |
| Seguridad de dependencias | npm audit | NVD/Maven, lockfile, revisión de secretos |
| Compatibilidad | Chromium | Firefox/WebKit, Edge real |
| Producción | No certificada | DBA, TLS, respaldo, aceptación |

Mantener los issues abiertos hasta validación independiente. No ejecutar pruebas sobre telemetría institucional sin autorización.
