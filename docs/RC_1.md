# 0.99.0-rc.1 — Release Candidate técnico en validación

No es una versión 1.0 ni autorización institucional. La 0.98 pasó CI de push y PR, Chromium, Firefox y WebKit; main y dev tenían árboles idénticos.

## Cambios y auditoría
- Lockfile v3 auténtico de CI 48770971405, artefacto 16516341684. ZIP SHA-256 74dc1a000804829d66586bb3983aaf43e9cda3120b45855bc2305a6f9a287019. Comparado contra copia recuperada: 129 dependencias resueltas, sin modificar resoluciones ni hashes; solo versiones raíz. CI exige lockfile, npm ci y diff sin cambios.
- Mitiga paneles obsoletos entre pestañas del mismo origen después de login/logout/cambio de contraseña. Señal no contiene identidad, tokens ni datos. Si el almacenamiento está bloqueado, la señal puede no llegar: la API conserva sus controles y no se revocan descargas ya realizadas. No certifica aislamiento de operaciones simultáneas.
- La API prod rechaza operaciones mientras Spring Boot no esté listo (503), mantiene HTTPS y viva independiente de la consulta de cuentas. Evita admitir tráfico antes de completar verificación de permisos de arranque; no sustituye comprobación continua de salud.
- Tres pruebas JS, tres Java y una E2E nuevas; el resultado del SHA nuevo se verifica en CI. Auditoría de código dirigida a autenticación, CSRF, roles, sesiones, transporte, permisos SQL, límites, exportación y despliegue. No es un pentest.

## Pendientes para aceptación
CI del nuevo SHA y PR en tres navegadores, auditoría Maven/NVD, SQL Server y Maps reales, control de tasa de sesiones anónimas, CSP del frontend, verificación de cuenta y permisos por DBA, carga HTTP, RAM/CPU y restauración. No exponer el entorno de laboratorio a Internet. No promover a 1.0 hasta autorización.

La plantilla Nginx incorpora un límite preliminar por origen para CSRF/login (60/min, ráfaga 20), que debe validarse con nginx -t, carga autorizada y usuarios detrás de NAT. No se ha instalado ni ejecutado el proxy. Ver guía de laboratorio.
