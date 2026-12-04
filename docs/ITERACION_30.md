# 0.30 — Preparación de Beta Institucional

- Añade lista de aceptación, responsables propuestos, evidencias y procedimiento de reversión.
- QA opt-in Firefox y WebKit en H2, aislado por runner; Chromium permanece en CI habitual. Edge y Safari reales pendientes.
- Perfil Maven beta-auditoria con OWASP Dependency-Check 13.0.0, umbral CVSS 7, reportes HTML/JSON y fallo ante error. Workflow manual beta requiere NVD_API_KEY como secreto, no activa despliegues. Auditoría no ejecutada aún.
- README 0.30 y enlace al protocolo. Sin cambios de esquema, datos institucionales, reglas hidrológicas o dependencias de ejecución.
- No constituye beta autorizada: siguen bloqueantes SQL Server, acceso, seguridad, infraestructura, carga, restauración y aceptación de usuarios. No se certifica ausencia de vulnerabilidades.
