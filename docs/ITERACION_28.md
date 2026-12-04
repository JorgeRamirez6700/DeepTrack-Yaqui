# 0.28 — Preparación de Integración SQL Server

- Valida puerto y nombre exacto DeepTrack_App o DeepTrack_App_*; TLS obligatorio sin confiar en certificado no verificado.
- Refuerza comprobación de privilegios efectivos: lectura de vistas, permisos mínimos en identidad y auditoría, rechazo de roles fijos amplios y resultados indeterminados. No ejecuta escrituras de prueba.
- Amplía verificación SQLCMD del laboratorio y añade pruebas unitarias del contrato de permisos.
- Sin migraciones, datos reales ni credenciales. No se ejecutó SQL Server; el laboratorio y la aprobación del DBA siguen siendo bloqueantes para la beta. La comprobación no sustituye la auditoría de permisos sobre el origen y roles personalizados.
