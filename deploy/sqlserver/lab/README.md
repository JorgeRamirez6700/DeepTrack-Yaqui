# Laboratorio SQL Server — datos sintéticos DeepTrack

Requiere una instancia DEDICADA de SQL Server 2019 o posterior (Developer para pruebas, según licencia), certificado TLS confiable y SSMS/sqlcmd. No conectar a BD_Pozos_Yaqui. Se crean dos bases nuevas: DeepTrack_Telemetria_Lab (fuente) y DeepTrack_App_Lab (identidad, auditoría y vistas). No se borra ninguna base ni se actualiza telemetría real. Los scripts usan modo SQLCMD (:ON ERROR EXIT), ejecutar con sqlcmd -b o SSMS habilitando SQLCMD Mode.

## Orden
1. Ejecutar 00-crear-bases.sql en la instancia de LAB como DBA. Si hay bases previas, se detiene; no elimina nada.
2. Ejecutar 01-datos-sinteticos.sql. Por defecto 120 sondas de volumen y 6 controles, 365 días previos a la fecha del servidor, hasta 4 muestras diarias con frecuencia variable. Coordenadas y profundidades son FICTICIAS (no corresponden a pozos reales). Variación estacional, oscilación diaria y ruido determinista; no constituyen modelo hidrológico. Hay estados no activos, huecos, sondas sin datos/atrasadas, lectura firmada negativa, empate de fecha e instante futuro. Ajustar @ancla, @dias y @sondas antes de sembrar una base vacía.
3. Abrir una consulta NUEVA seleccionando DeepTrack_App_Lab y ejecutar ../01-app-schema.sql. Verificar nombre de base antes de correrlo. Crear en SSMS el LOGIN deeptrack_lab_app (SQL authentication, contraseña única desde gestor, sin roles de servidor), solo en instancia de laboratorio.
4. Ejecutar 02-vistas-y-permisos.sql y 03-verificar.sql como DBA. No activar TRUSTWORTHY ni cadenas globales; el login tiene SELECT en objetos fuente y vistas, escritura limitada en identidad/auditoría. Si falla alguna etapa, revisar manualmente; no repetir a ciegas.
5. Configurar truststore JVM con la CA del laboratorio y usar hostname DNS del certificado. No usar trustServerCertificate=true. En PowerShell, desde backend, establecer variables (valores de ejemplo, no credenciales):
   `$env:DB_URL='jdbc:sqlserver://sql-lab.example:1433;databaseName=DeepTrack_App_Lab;encrypt=true;trustServerCertificate=false'`
   `$env:DB_USER='deeptrack_lab_app'`
   `$env:DB_PASSWORD` desde gestor de secretos (no guardar en Git/historial). `$env:DEEPTRACK_SQL_LAB_TEST='true'`
   Ejecutar `mvn -Dtest=SqlServerLabIntegrationTest test`. La prueba usa perfil prod, valida esquema y permisos y comprueba históricos, agregados, reportes, empate y acceso de solo lectura. Es opt-in, no requiere crear un usuario web.
6. Si se desea entrar al navegador, repetir la prueba con `$env:DEEPTRACK_LAB_CREAR_ADMIN='true'` y proporcionar `DEEPTRACK_LAB_ADMIN_PASSWORD` desde gestor (15–128 caracteres, nueva contraseña de laboratorio). Crea labadmin solo si no existe, con Argon2id y auditoría; no imprime la contraseña ni modifica cuentas existentes. Quitar las variables de bootstrap después. Para arrancar, `$env:SPRING_PROFILES_ACTIVE='prod'`, `$env:DEEPTRACK_INSTITUCIONAL_AUTORIZADO='true'`, `mvn spring-boot:run`. Servir frontend por HTTPS mismo origen siguiendo plantilla nginx de 0.20. El backend de producción rechaza HTTP incluso en laboratorio; no modificar esas garantías para probar. El dashboard y exportaciones identifican la base como laboratorio.
7. Cerrar servidores y retirar variables de entorno antes de volver a H2 dev. Nunca compartir contraseña, certificado privado ni datos de producción.

## Casos esperados
- Cuadrante QA para el día previo a @ancla: A tiene 10,10,20 m; B tiene -2 m; C sin lecturas; D retirada (100 m excluida del consolidado). 3 activas, 2 con datos, 4 lecturas válidas, media de medias 5.666666... m.
- LAB-QA-EMPATE: dos mediciones con misma fecha; última 2 m por ID. LAB-QA-FUTURO: 10 m pasada, 99 m futura (se excluye mientras esté en futuro; tras siete días deja de ser caso futuro). Regenerar en una base vacía separada si se necesita repetir el caso temporal.
- 01-datos-sinteticos.sql imprime los totales reales de la carga. No se promete que los scripts hayan sido ejecutados fuera de H2 hasta realizar el ensayo SQL Server. La estructura reproduce el contrato de 0.20, no el esquema institucional desconocido.

## Medición
El test CargaLecturasIntegrationTest en H2 compara 108000 filas con 100 agregados y valida reportes/series. No usar sus tiempos como SLA de SQL Server. En SQL Server revisar plan real e IO/TIME de consultas SELECT con DBA; usar el índice de la fuente y medir concurrencia/latencia de API con el script de carga HTTP. No modificar índices del origen institucional.

### Carga HTTP opcional
Desde la raíz: `python deploy/sqlserver/lab/carga-http.py https://deeptrack-lab.example --confirmar-lab --usuarios 4 --rondas 10`. Solicita credenciales sin imprimirlas; valida capacidades y rechaza prod no-lab, no sigue redirecciones ni desactiva TLS. Reporta p50/p95, tamaño JSON y errores por endpoint. Usa una sesión y varias peticiones GET concurrentes, no simula usuarios independientes ni mide RAM; ejecutar solo en entorno autorizado. También acepta HTTP loopback para H2. Añadir `--json metricas-qa.json` para conservar p50/p95, máximo, tamaños y errores sin URL, nombres de sondas ni credenciales; no sobrescribe archivos. No ejecutado contra un servidor real en esta iteración.
