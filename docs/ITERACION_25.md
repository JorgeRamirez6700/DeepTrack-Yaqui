# 0.25 — Administración y Control de Acceso

## Matriz vigente (no constituye aprobación institucional)
| Acción | ADMINISTRADOR | ANALISTA | DIRECTOR | CONSULTA |
|---|---|---|---|---|
| Consultar sondas, históricos, estadísticas, reportes | Sí | Sí | Sí | Sí |
| Alta, edición y retiro de sondas en H2 autorizado | Sí | Sí | No | No |
| Modificar telemetría institucional | No | No | No | No |
| Administrar cuentas y consultar auditoría/salud lista | Sí | No | No | No |
| Cambiar contraseña propia y cerrar sesión | Sí | Sí | Sí | Sí |

## Cambios
- Alta HTTP y edición de cuentas revalidan el rol y estado del administrador dentro de la transacción. Se bloquean actor y destino por ID en orden estable; la protección de cuenta propia compara IDs, no cadenas de login. No se eliminan cuentas.
- El alta traduce conflictos de integridad durante la escritura a HTTP 409, sin exponer detalles SQL. La creación directa de cuentas por servicio permanece disponible para la provisión autorizada del laboratorio; no se expone por HTTP sin comprobación administrativa.
- El formulario de usuarios evita envíos duplicados mediante una referencia sincrónica y mantiene el diálogo abierto mientras guarda.
- Pruebas de servicio y HTTP para roles, revocación previa a la escritura, orden de bloqueo, protección de cuenta propia y ausencia de hash en respuestas.
- Sin nuevas dependencias, migraciones, cambios de permisos por pozo o cambios de escritura institucional. Validar bloqueo JPA en SQL Server y concurrencia real; la prueba de orden de bloqueo no equivale a una prueba de carga concurrente.
- Pendientes: definición institucional de acceso por pozo/cuadrante, MFA/IdP, auditoría de dependencias Maven, lockfile npm y políticas de retención de auditoría. No se certifica ausencia de vulnerabilidades.
