-- SQL Server 2019+; ejecutar SOLO en instancia de laboratorio dedicada.
-- Usar sqlcmd -b o SSMS en modo SQLCMD con :ON ERROR EXIT.
:ON ERROR EXIT
USE master;
GO
IF DB_ID('DeepTrack_Telemetria_Lab') IS NOT NULL OR DB_ID('DeepTrack_App_Lab') IS NOT NULL
    THROW 51000, 'Ya existe una base de laboratorio. No se sobrescribe nada.', 1;
EXEC(N'CREATE DATABASE DeepTrack_Telemetria_Lab COLLATE Latin1_General_100_CI_AS_SC_UTF8');
EXEC(N'CREATE DATABASE DeepTrack_App_Lab COLLATE Latin1_General_100_CI_AS_SC_UTF8');
GO
USE DeepTrack_Telemetria_Lab;
GO
IF DB_NAME() <> 'DeepTrack_Telemetria_Lab' THROW 51001, 'Base incorrecta', 1;
SET XACT_ABORT ON;
BEGIN TRANSACTION;
CREATE TABLE dbo.sonda (
    id_sonda varchar(20) NOT NULL PRIMARY KEY,
    cuadrante varchar(10) NOT NULL,
    latitud float(53) NOT NULL CHECK (latitud BETWEEN -90 AND 90),
    longitud float(53) NOT NULL CHECK (longitud BETWEEN -180 AND 180),
    estado varchar(20) NOT NULL CHECK (estado IN ('ACTIVA','INACTIVA','MANTENIMIENTO','RETIRADA'))
);
CREATE TABLE dbo.lectura (
    id_lectura bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    id_sonda varchar(20) NOT NULL REFERENCES dbo.sonda(id_sonda),
    profundidad_m float(53) NOT NULL,
    fecha_hora datetime2(6) NOT NULL
);
CREATE INDEX idx_lectura_sonda_fecha ON dbo.lectura(id_sonda, fecha_hora DESC, id_lectura DESC) INCLUDE(profundidad_m);
COMMIT;
GO
-- El esquema de usuarios/auditoría se instala aparte en DeepTrack_App_Lab
-- usando deploy/sqlserver/01-app-schema.sql. NO ejecutar en la fuente.
