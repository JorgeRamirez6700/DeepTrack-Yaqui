-- SOLO para una base de aplicación nueva. Ejecutar bajo cuenta DBA y revisar primero.
-- No crea, altera ni copia tablas de telemetría. Vistas dbo.sonda/lectura a cargo de TI.
SET XACT_ABORT ON;
IF DB_NAME() NOT LIKE 'DeepTrack[_]App%' OR DB_NAME() = 'BD_Pozos_Yaqui'
    THROW 50001, 'Base de aplicacion requerida', 1;
IF OBJECT_ID('dbo.usuario') IS NOT NULL OR OBJECT_ID('dbo.evento_auditoria') IS NOT NULL
    THROW 50002, 'Esquema existente: requiere migracion revisada', 1;
BEGIN TRANSACTION;
CREATE TABLE dbo.usuario (
    id_usuario bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    nombre_completo varchar(120) NOT NULL,
    usuario_login varchar(60) NOT NULL UNIQUE,
    password_hash varchar(255) NOT NULL,
    rol varchar(20) NOT NULL CHECK (rol IN ('ADMINISTRADOR','ANALISTA','DIRECTOR','CONSULTA')),
    estado varchar(20) NOT NULL CHECK (estado IN ('ACTIVO','INACTIVO')),
    revision_seguridad varchar(36) NULL
);
CREATE TABLE dbo.evento_auditoria (
    id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    fecha_utc datetimeoffset(6) NOT NULL,
    actor varchar(60) NOT NULL,
    accion varchar(32) NOT NULL,
    objeto varchar(60) NOT NULL,
    detalle varchar(200) NOT NULL
);
CREATE INDEX idx_auditoria_fecha ON dbo.evento_auditoria(fecha_utc);
COMMIT;
-- Usar collation UTF-8 compatible para varchar o adaptar mapeo a nvarchar con TI.
-- No crea usuarios de base de datos ni asigna permisos.
