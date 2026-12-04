-- Verifica el contrato y los permisos efectivos sin modificar registros.
:ON ERROR EXIT
USE DeepTrack_App_Lab;
GO
IF DB_NAME() <> 'DeepTrack_App_Lab' THROW 51001, 'Base incorrecta', 1;
EXECUTE AS LOGIN='deeptrack_lab_app';
BEGIN TRY
    IF IS_SRVROLEMEMBER('sysadmin')=1 OR IS_ROLEMEMBER('db_owner')=1 OR IS_ROLEMEMBER('db_ddladmin')=1
        THROW 51007,'Rol elevado no permitido',1;
    IF ISNULL(HAS_PERMS_BY_NAME('dbo.lectura','OBJECT','SELECT'),-1)<>1
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.lectura','OBJECT','INSERT'),-1)<>0
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.lectura','OBJECT','UPDATE'),-1)<>0
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.lectura','OBJECT','DELETE'),-1)<>0
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.sonda','OBJECT','UPDATE'),-1)<>0
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.sonda','OBJECT','CONTROL'),-1)<>0
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.lectura','OBJECT','CONTROL'),-1)<>0
        THROW 51008,'Permisos incorrectos en vistas',1;
    IF ISNULL(HAS_PERMS_BY_NAME('dbo.usuario','OBJECT','SELECT'),-1)<>1
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.usuario','OBJECT','INSERT'),-1)<>1
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.usuario','OBJECT','UPDATE'),-1)<>1
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.usuario','OBJECT','DELETE'),-1)<>0
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.usuario','OBJECT','ALTER'),-1)<>0
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.usuario','OBJECT','CONTROL'),-1)<>0
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.evento_auditoria','OBJECT','SELECT'),-1)<>1
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.evento_auditoria','OBJECT','INSERT'),-1)<>1
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.evento_auditoria','OBJECT','UPDATE'),-1)<>0
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.evento_auditoria','OBJECT','DELETE'),-1)<>0
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.evento_auditoria','OBJECT','ALTER'),-1)<>0
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.evento_auditoria','OBJECT','CONTROL'),-1)<>0
        THROW 51010,'Permisos incorrectos en tablas de aplicacion',1;
    SELECT estado,COUNT_BIG(*) AS sondas FROM dbo.sonda GROUP BY estado;
    SELECT COUNT_BIG(*) AS lecturas FROM dbo.lectura;
    DECLARE @dia date=(SELECT CONVERT(date,MAX(fecha_hora)) FROM dbo.lectura WHERE id_sonda='LAB-QA-A');
    ;WITH medias AS (
        SELECT l.id_sonda,AVG(l.profundidad_m) AS media,COUNT_BIG(*) AS n
        FROM dbo.lectura l JOIN dbo.sonda s ON s.id_sonda=l.id_sonda
        WHERE s.cuadrante='QA' AND s.estado='ACTIVA' AND l.fecha_hora>=@dia AND l.fecha_hora<DATEADD(day,1,@dia)
        GROUP BY l.id_sonda)
    SELECT AVG(media) AS media_esperada_5_6667,SUM(n) AS lecturas_esperadas_4 FROM medias;
    REVERT;
END TRY
BEGIN CATCH
    REVERT;
    THROW;
END CATCH;
GO

USE DeepTrack_Telemetria_Lab;
GO
IF DB_NAME() <> 'DeepTrack_Telemetria_Lab' THROW 51001, 'Base incorrecta', 1;
EXECUTE AS LOGIN='deeptrack_lab_app';
BEGIN TRY
    IF ISNULL(HAS_PERMS_BY_NAME('dbo.lectura','OBJECT','SELECT'),-1)<>1
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.lectura','OBJECT','INSERT'),-1)<>0
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.lectura','OBJECT','UPDATE'),-1)<>0
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.lectura','OBJECT','DELETE'),-1)<>0
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.lectura','OBJECT','CONTROL'),-1)<>0
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.sonda','OBJECT','SELECT'),-1)<>1
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.sonda','OBJECT','INSERT'),-1)<>0
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.sonda','OBJECT','UPDATE'),-1)<>0
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.sonda','OBJECT','DELETE'),-1)<>0
        OR ISNULL(HAS_PERMS_BY_NAME('dbo.sonda','OBJECT','CONTROL'),-1)<>0
        THROW 51009,'Permisos incorrectos en origen sintetico',1;
    SELECT 'Origen de solo lectura' AS comprobacion;
    REVERT;
END TRY
BEGIN CATCH
    REVERT;
    THROW;
END CATCH;
GO
