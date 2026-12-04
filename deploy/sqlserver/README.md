# Contrato de integración SQL Server — revisión obligatoria de TI

No ejecutar scripts sobre BD_Pozos_Yaqui. No conocemos su esquema real. La propuesta utiliza una base propia DeepTrack_App (o DeepTrack_App_*), con tablas de identidad/auditoría y dos vistas que consultan en origen la telemetría institucional. No hay importación ni copia. Para este contrato se presupone una misma instancia SQL Server; si TI usa instancias distintas, acordar un adaptador de lectura separado.

## Provisión
1. DBA crea base de aplicación, principal dedicado y esquema dbo; ejecuta el script 01 solo en la base nueva, después de revisión. No usar sa ni db_owner. Los usuarios y eventos son propiedad de la aplicación; no modificar tablas institucionales.
2. DBA define dbo.sonda y dbo.lectura como vistas de solo lectura sobre las fuentes REALES. No se suministra DDL ficticio para ellas: los nombres/relaciones/unidades requieren confirmación de TI. El contrato de columnas se describe abajo.
3. Conceder SELECT sobre ambas vistas, SELECT/INSERT/UPDATE sobre dbo.usuario, SELECT/INSERT sobre dbo.evento_auditoria. Ningún DELETE ni DDL. Verificar permisos efectivos y cadena de acceso a origen, no habilitar TRUSTWORTHY ni cross-database ownership chaining global. Si se requieren permisos en origen, otorgar SELECT únicamente sobre vistas autorizadas, nunca roles amplios. La app comprueba permisos efectivos de sus vistas y roles elevados al arrancar; TI debe verificar también permisos sobre objetos de origen y a nivel servidor.
4. Provisionar cuenta inicial administradora mediante proceso aprobado, hash Argon2id generado fuera del SQL, sin credenciales semilla. Almacenar secretos en gestor de secretos con permisos mínimos. No poner contraseñas en scripts, Git, parámetros de línea de comandos ni logs.
5. Certificado SQL Server válido, CA confiable para JVM y nombre DNS coincidente. URL estricta: jdbc:sqlserver://sql.institucion.example:1433;databaseName=DeepTrack_App;encrypt=true;trustServerCertificate=false. Sin credenciales en la URL.
6. Validar en staging y activar explícitamente DEEPTRACK_INSTITUCIONAL_AUTORIZADO=true solo con autorización. Hibernate valida, no migra. No se ha probado todavía SQL Server real.

## Columnas del contrato (no esquema real)
- dbo.sonda: id_sonda varchar/nvarchar(20) único no nulo, cuadrante (10), latitud/longitud float(53), estado (20) ACTIVA/INACTIVA/MANTENIMIENTO/RETIRADA.
- dbo.lectura: id_lectura bigint estable único, id_sonda (20), profundidad_m float(53) finito, fecha_hora datetime2. No sintetizar IDs inestables con ROW_NUMBER; acordar identidad real. Confirmar precisión y zona horaria, signo y referencia física; no asumir que una lectura negativa es profundidad válida.
- Evitar duplicación de filas en vistas, comprobar índices del origen con DBA. Consultas usan estado/cuadrante actuales, no históricos.
- Confirmar tipos reales compatibles con Hibernate SQL Server y restricciones de permisos antes del despliegue. Los scripts no han sido ejecutados contra SQL Server.

### Verificación 0.28
El arranque también exige SELECT/INSERT/UPDATE en usuario y SELECT/INSERT en evento_auditoria; rechaza DELETE/ALTER/CONTROL y UPDATE de auditoría. Rechaza roles fijos amplios y resultados de permisos indeterminados. El DBA debe revisar además roles personalizados, grupos externos, permisos a nivel servidor y sobre el origen. No se han ejecutado estas comprobaciones en SQL Server real.
