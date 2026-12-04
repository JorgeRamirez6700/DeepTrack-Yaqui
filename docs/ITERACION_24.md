# 0.24 — Fortalecimiento de Seguridad

- Deshabilita el logout predeterminado de Spring: el cierre de sesión utiliza exclusivamente el endpoint de la API, con CSRF y bitácora.
- Corrige la expresión regular del proxy loopback en el YAML de producción; el arranque exige estrategia nativa, proxy interno local y cabeceras esperadas, sin proxies confiables adicionales. Validar aún nginx y TLS reales.
- Los intentos rechazados por el límite de cuenta también consumen el presupuesto por origen. Se mantienen los límites existentes y la concurrencia acotada. El bloqueo dirigido de una cuenta y la protección distribuida siguen pendientes.
- Añade regresiones para configuración de proxy, ruta alternativa de logout y presupuesto de origen.
- No modifica esquema, roles, dependencias ni interfaz. Conserva el perfil H2 para QA y la telemetría institucional de solo lectura.
- Pendiente: auditoría Maven, lockfile npm generado con el gestor real, MFA/IdP, permisos por pozo, pruebas de penetración autorizadas y validación SQL Server real. No se certifica ausencia de vulnerabilidades.
