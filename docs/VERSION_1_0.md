# DeepTrack Yaqui 1.0.0 — cierre de alcance local

Versión 1.0 del software en dev para desarrollo y pruebas controladas; la aceptación institucional no está concedida. No equivale a certificación de seguridad, despliegue ni aprobación de la PR.

## Evidencia previa
RC 1 (5b2a690) aprobó CI push; PR #38 aprobó Chromium, Firefox, WebKit y frontend, pero el backend no pudo iniciar Maven por HTTP 429 de Maven Central al resolver Spring Boot. No se modifican dependencias por ese incidente externo.

## Cambios
- Alta de sonda mediante INSERT parametrizado bajo transacción, solo en el modo H2 con escritura habilitada. Duplicado concurrente devuelve 409 sin registrar lectura ni actualizar metadatos. La precomprobación mantiene el mensaje habitual; la PK garantiza unicidad. Validación explícita de coordenadas finitas y en rango. Nuevas pruebas de colisión y concurrencia (#37).
- Revalidación de sesión al recuperar foco/visibilidad, con cancelación y guarda de época; invalida panel si cuenta o rol cambiaron o API retorna 401. No garantiza detectar inmediatamente revocaciones mientras una pestaña permanece activa sin solicitudes, ni cancelar escrituras ya admitidas. #35 y #24 conservan riesgos residuales.
- Vite con puerto estricto y proxy IPv4 loopback; texto de actualización automática alineado con las vistas realmente soportadas.
- Maven/npm/lockfile 1.0.0 sin cambiar versiones de dependencias ni esquema. README de dev como tutorial; la descripción técnica de main no se modifica.
- CI del nuevo SHA debe verificar compilaciones y nuevas pruebas; no se declara aprobado antes de recibir resultados.

## Fuera del alcance ejecutable
NVD/Maven, SQL Server real y permisos de origen, Maps/CSP, Nginx real, RAM/latencia extremo a extremo, respaldo/restauración, MFA/IdP, contrato de telemetría y aceptación institucional. Revisar #30, #31, #34–#37 y [criterios](BETA_INSTITUCIONAL.md). No exponer el laboratorio a Internet ni operar con datos reales hasta autorización.
