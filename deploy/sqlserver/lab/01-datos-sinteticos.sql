-- Datos artificiales; nunca ejecutar sobre telemetría real. No borra ni reemplaza filas.
:ON ERROR EXIT
USE DeepTrack_Telemetria_Lab;
GO
IF DB_NAME() <> 'DeepTrack_Telemetria_Lab' THROW 51001, 'Base incorrecta', 1;
IF EXISTS(SELECT 1 FROM dbo.sonda) OR EXISTS(SELECT 1 FROM dbo.lectura)
    THROW 51002, 'Laboratorio no vacío; no se duplican datos', 1;
SET XACT_ABORT ON;
-- Cambiar a una fecha fija para repetir exactamente el escenario.
DECLARE @ancla date=CONVERT(date,SYSDATETIME());
DECLARE @dias int=365, @sondas int=120;
IF @dias NOT BETWEEN 1 AND 730 OR @sondas NOT BETWEEN 3 AND 1000
    THROW 51003, 'Dimensiones fuera de rango', 1;
BEGIN TRANSACTION;
;WITH d(n) AS (SELECT n FROM (VALUES(0),(1),(2),(3),(4),(5),(6),(7),(8),(9)) v(n)),
nums AS (SELECT a.n+10*b.n+100*c.n+1 AS n FROM d a CROSS JOIN d b CROSS JOIN d c)
INSERT dbo.sonda(id_sonda,cuadrante,latitud,longitud,estado)
SELECT CONCAT('LAB-',RIGHT(CONCAT('0000',n),4)),CONCAT(CHAR(65+(n-1)%5),1+((n-1)/5)%4),
    27.12+((n-1)%20)*0.022,-110.20+((n-1)/20)*0.065,
    CASE WHEN n%23=0 THEN 'RETIRADA' WHEN n%17=0 THEN 'MANTENIMIENTO'
         WHEN n%19=0 THEN 'INACTIVA' ELSE 'ACTIVA' END
FROM nums WHERE n<=@sondas;
;WITH d(n) AS (SELECT n FROM (VALUES(0),(1),(2),(3),(4),(5),(6),(7),(8),(9)) v(n)),
nums AS (SELECT a.n+10*b.n+100*c.n AS n FROM d a CROSS JOIN d b CROSS JOIN d c),
sensores AS (SELECT id_sonda,CONVERT(int,RIGHT(id_sonda,4)) AS n FROM dbo.sonda)
INSERT dbo.lectura(id_sonda,profundidad_m,fecha_hora)
SELECT s.id_sonda,
    ROUND(7.5+(s.n%31)*0.63 + 2.4*SIN(2*PI()*dia.n/365.0)
        + 0.004*dia.n + 0.32*COS(2*PI()*h.n/4.0)
        + ((s.n*37+dia.n*13+h.n*7)%19-9)*0.035,3),
    DATEADD(hour,h.n*6,DATEADD(day,dia.n-@dias,CONVERT(datetime2(6),@ancla)))
FROM sensores s CROSS JOIN nums dia CROSS JOIN (VALUES(0),(1),(2),(3)) h(n)
WHERE dia.n<@dias AND s.n<>@sondas
  AND (s.n<>@sondas-1 OR dia.n<@dias-14)
  AND (s.n%11<>0 OR dia.n%13<>0)
  AND (s.n%3<>0 OR h.n IN (0,2));
-- Casos de control separados de las sondas de volumen:
INSERT dbo.sonda VALUES
 ('LAB-QA-A','QA',27.35,-109.95,'ACTIVA'),
 ('LAB-QA-B','QA',27.36,-109.94,'ACTIVA'),
 ('LAB-QA-C','QA',27.37,-109.93,'ACTIVA'),
 ('LAB-QA-D','QA',27.38,-109.92,'RETIRADA'),
 ('LAB-QA-EMPATE','QEDGE',27.39,-109.91,'ACTIVA'),
 ('LAB-QA-FUTURO','QEDGE',27.40,-109.90,'ACTIVA');
DECLARE @ayer datetime2(6)=DATEADD(day,-1,CONVERT(datetime2(6),@ancla));
INSERT dbo.lectura(id_sonda,profundidad_m,fecha_hora) VALUES
 ('LAB-QA-A',10,@ayer),('LAB-QA-A',10,DATEADD(hour,1,@ayer)),('LAB-QA-A',20,DATEADD(hour,2,@ayer)),
 ('LAB-QA-B',-2,@ayer),('LAB-QA-D',100,@ayer),
 ('LAB-QA-EMPATE',1,@ayer),('LAB-QA-EMPATE',2,@ayer),
 ('LAB-QA-FUTURO',10,@ayer),('LAB-QA-FUTURO',99,DATEADD(day,7,CONVERT(datetime2(6),@ancla)));
COMMIT;
SELECT @ancla AS ancla,COUNT_BIG(*) AS sondas FROM dbo.sonda;
SELECT COUNT_BIG(*) AS lecturas,MIN(fecha_hora) AS primera,MAX(fecha_hora) AS ultima FROM dbo.lectura;
GO
