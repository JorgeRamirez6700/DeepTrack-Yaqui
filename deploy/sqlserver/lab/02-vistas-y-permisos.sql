-- Ejecutar como DBA de LAB, después de 01-app-schema.sql en DeepTrack_App_Lab.
-- Crear previamente un LOGIN dedicado deeptrack_lab_app con contraseña única
-- mediante SSMS/gestor de secretos. No se crea ni se almacena una contraseña aquí.
:ON ERROR EXIT
USE DeepTrack_App_Lab;
GO
IF DB_NAME() <> 'DeepTrack_App_Lab' THROW 51001, 'Base incorrecta', 1;
IF SUSER_ID('deeptrack_lab_app') IS NULL THROW 51004, 'Crear login dedicado antes de ejecutar', 1;
IF OBJECT_ID('dbo.usuario','U') IS NULL OR OBJECT_ID('dbo.evento_auditoria','U') IS NULL
    THROW 51005, 'Ejecutar primero el esquema de aplicacion', 1;
IF OBJECT_ID('dbo.sonda') IS NOT NULL OR OBJECT_ID('dbo.lectura') IS NOT NULL
    THROW 51006, 'Vistas existentes; revisar manualmente', 1;
SET XACT_ABORT ON;
BEGIN TRANSACTION;
EXEC(N'CREATE VIEW dbo.sonda AS SELECT id_sonda,cuadrante,latitud,longitud,estado FROM DeepTrack_Telemetria_Lab.dbo.sonda');
EXEC(N'CREATE VIEW dbo.lectura AS SELECT id_lectura,id_sonda,profundidad_m,fecha_hora FROM DeepTrack_Telemetria_Lab.dbo.lectura');
CREATE USER deeptrack_lab_app FOR LOGIN deeptrack_lab_app;
GRANT SELECT ON OBJECT::dbo.sonda TO deeptrack_lab_app;
GRANT SELECT ON OBJECT::dbo.lectura TO deeptrack_lab_app;
DENY INSERT, UPDATE, DELETE, ALTER ON OBJECT::dbo.sonda TO deeptrack_lab_app;
DENY INSERT, UPDATE, DELETE, ALTER ON OBJECT::dbo.lectura TO deeptrack_lab_app;
GRANT SELECT, INSERT, UPDATE ON OBJECT::dbo.usuario TO deeptrack_lab_app;
GRANT SELECT, INSERT ON OBJECT::dbo.evento_auditoria TO deeptrack_lab_app;
DENY DELETE ON OBJECT::dbo.usuario TO deeptrack_lab_app;
DENY UPDATE, DELETE ON OBJECT::dbo.evento_auditoria TO deeptrack_lab_app;
COMMIT;
GO
USE DeepTrack_Telemetria_Lab;
GO
IF DB_NAME() <> 'DeepTrack_Telemetria_Lab' THROW 51001, 'Base incorrecta', 1;
BEGIN TRANSACTION;
CREATE USER deeptrack_lab_app FOR LOGIN deeptrack_lab_app;
GRANT SELECT ON OBJECT::dbo.sonda TO deeptrack_lab_app;
GRANT SELECT ON OBJECT::dbo.lectura TO deeptrack_lab_app;
DENY INSERT, UPDATE, DELETE, ALTER ON OBJECT::dbo.sonda TO deeptrack_lab_app;
DENY INSERT, UPDATE, DELETE, ALTER ON OBJECT::dbo.lectura TO deeptrack_lab_app;
COMMIT;
GO
-- No activa TRUSTWORTHY ni cadenas de propiedad entre bases.

-- CONTROL no se concede: no denegarlo explícitamente porque cubre SELECT.
