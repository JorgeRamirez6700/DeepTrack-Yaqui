# 0.23 — Revisión de Requisitos y Bugfixes

## Requisitos revisados
Fuentes: Especificación de Requisitos de Software v0.1, Backlog-Historias de Usuario v0.1 y Documento de Arquitectura Técnica v0.1 (originales).
| Requisito | Estado y evidencia |
|---|---|
| RF-01 / HU-01–04 | Login real, cierre, sesión servidor, Argon2id con migración BCrypt, registro exclusivamente por administrador; decisión de producto distinta de auto-registro. |
| RF-02–03 / HU-05–07 | Mapa y tooltip implementados; clave real, tiempos y umbral crítico requieren validación. Alerta avanzada 0.18 permanece en test. |
| RF-04–05 / HU-08–09 | Histórico y rangos funcionales H2; SQL Server y tiempos de extremo a extremo pendientes. |
| RF-06 / HU-16 | PDF con gráfica y Excel con resumen/lecturas; Excel sin gráfica nativa. Generación cliente, no endpoint de exportación propuesto. |
| RF-07 / HU-13–15 | Administración, desactivación y revocación; no hay asignación de pozos por agricultor. |
| HU-10–12 | CRUD en H2 para administrador/analista, retiro lógico, no borrado; producción de solo lectura conforme al contrato de acceso. |
| RNF-01–04 | HTTPS obligatorio en prod, hash, roles, auditoría de acciones relevantes; TLS real y cobertura completa de accesos sensibles pendientes. |
| RNF-05–06 | Agregación y lotes probados en H2; falta carga real y soporte multidistrito. |
| RNF-07/07b | Salud y plan de respaldo; uptime y restauración no demostrados. |
| RNF-08/09 | Objetivos de 3 s mapa y 2 s histórico sin certificación. |
| RNF-10–12 | Código por capas, documentación, CI y pruebas; comentarios breves. |
| RNF-13–14 | Mejoras de accesibilidad; validación de usuarios y Edge/Firefox pendiente. |
| HU-17–18 | Fuera de MVP: predicción y correo. |

## QA y seguridad
- Históricos acotados a 20,000 registros por petición, ambos endpoints. Consulta limitada a 20,001; si excede, HTTP 422 y mensaje para acortar el intervalo, nunca reporte truncado. Límite provisional, revisar según frecuencia real. No elimina registros; agregados regionales no se limitan con esta regla.
- No finitos de histórico y última lectura se devuelven como null, no números válidos.
- El cierre de sesión no requiere consulta de cuenta; CSRF y logout mantienen sus reglas de Spring Security. Si falla la auditoría por BD, invalida sesión y registra advertencia sin datos sensibles. El resto de rutas conserva validación de cuenta. Puede faltar un evento persistente durante una caída.
- Comentarios simplificados y referencias antiguas a BCrypt corregidas. Mantener contratos de seguridad, notas de despliegue y explicaciones de decisiones aquí, no en comentarios extensos.
- No se declara ausencia de vulnerabilidades: pendiente análisis completo de dependencias, pruebas de penetración autorizadas, MFA, política de acceso por pozo, protección distribuida, SQL Server real y validación de proxy/Maps. El bloqueo de cuenta por terceros sigue siendo riesgo operativo.
- #9 sigue pendiente de definición física del signo. #11/#12/#14/#16/#17 tienen mitigaciones y pruebas existentes; no cerrar sin confirmación del tester.
