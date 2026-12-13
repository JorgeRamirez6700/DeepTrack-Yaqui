# Infraestructura local — laboratorio de aceptación RC 1

Objetivo: reproducir la arquitectura prevista, exclusivamente con información sintética, antes de recibir autorización para integrar datos reales. No abrir puertos de este laboratorio al Internet público.

## 1. Entorno y herramientas
- Host Windows 11 (SSMS opcionalmente en host); una VM Linux dedicada para Java 17 y Nginx en la misma VM, ya que backend escucha exclusivamente en 127.0.0.1. SQL Server Developer 2019+ compatible con el SO elegido, en el host o en una segunda VM privada; preferir la misma versión mayor que la institución cuando TI la confirme. Developer es para desarrollo/pruebas, no producción.
- Punto de partida orientativo para VM de aplicación: 4 vCPU, 8 GB RAM y 40 GB SSD; SQL Server separado: 4 vCPU, 8 GB RAM y 40–80 GB SSD, ajustar límites de memoria. Host con 32 GB recomendado para ambas VM; con 16 GB preferir una VM a la vez o SQL en host con memoria limitada. Estas cifras no son dimensionamiento certificado.
- Git, JDK 17, Maven 3.9+, Node 22.12+ (rama 22) o rama compatible desde 24, npm, Nginx, SSMS/sqlcmd y certificados de laboratorio. DNS privado estable (ej. sql-lab.example y deeptrack-lab.example) con nombres en certificados. Firewall: 443 del proxy solo desde equipo de QA; 1433 SQL solo desde VM de aplicación/DBA; 8080 exclusivamente loopback; no publicar H2 ni puertos de administración.

## 2. Verifica primero la aplicación
En frontend: npm ci; npm test; npm run build. En backend: mvn --batch-mode --no-transfer-progress clean verify.
Para navegador local, guía GUIA_DESARROLLO.md y npm run test:e2e. Detener los servidores de desarrollo antes de iniciar perfil prod. No cambiar el perfil por defecto en el repositorio.

## 3. SQL Server de laboratorio
Sigue deploy/sqlserver/lab/README.md literalmente. Instancia nueva, SQLCMD Mode, DBA dedicado: 00-crear-bases.sql, 01-datos-sinteticos.sql, seleccionar DeepTrack_App_Lab y ejecutar ../01-app-schema.sql, crear login deeptrack_lab_app con contraseña única y sin roles de servidor, 02-vistas-y-permisos.sql, 03-verificar.sql. Los scripts no deben ejecutarse contra una base institucional. No activar TRUSTWORTHY ni cadenas globales. No conceder db_owner, db_datareader o sysadmin.
Instalar certificado TLS del servidor emitido por CA confiable de laboratorio; el hostname usado en JDBC debe coincidir. Importar la CA al truststore JVM dedicado (copia de cacerts o PKCS12 solo con certificados públicos). Configurar javax.net.ssl.trustStore según Java. No usar trustServerCertificate=true.

## 4. Ensayo SQL y arranque de backend
Ejemplo Bash, desde backend; configurar truststore antes. Escribir la contraseña interactivamente, nunca en Git o línea de comandos.
```bash
export DB_URL='jdbc:sqlserver://sql-lab.example:1433;databaseName=DeepTrack_App_Lab;encrypt=true;trustServerCertificate=false'
export DB_USER='deeptrack_lab_app'
read -rsp 'Contraseña SQL de laboratorio: ' DB_PASSWORD; echo
export DB_PASSWORD
export DEEPTRACK_SQL_LAB_TEST=true
mvn -Dtest=SqlServerLabIntegrationTest test
```
Si el resultado es correcto y se necesita cuenta web, ejecutar la prueba de nuevo con DEEPTRACK_LAB_CREAR_ADMIN=true y DEEPTRACK_LAB_ADMIN_PASSWORD desde gestor o read -rsp (15–128 caracteres). La cuenta labadmin se crea solo si no existe. Quitar variables de bootstrap tras la prueba.
```bash
unset DEEPTRACK_SQL_LAB_TEST DEEPTRACK_LAB_CREAR_ADMIN DEEPTRACK_LAB_ADMIN_PASSWORD
export SPRING_PROFILES_ACTIVE=prod
export DEEPTRACK_INSTITUCIONAL_AUTORIZADO=true
mvn --batch-mode --no-transfer-progress package -DskipTests
java -jar target/deeptrack-backend-0.99.0-rc.1.jar
```
El opt-in se utiliza aquí solo con DeepTrack_App_Lab. No habilita acceso a datos reales por sí mismo. Si falla TLS, permisos o esquema, corregir configuración; no relajar garantías. Detener servicio y limpiar variables al terminar.

## 5. Frontend compilado y proxy
En frontend, configurar VITE_API_URL vacío (mismo origen). Para Maps real habilitar facturación/cuotas y Maps JavaScript API en proyecto exclusivo de laboratorio, clave restringida por sitio HTTPS y API; no publicar .env.local. La clave web es visible en el bundle, no es un secreto de backend.
Ejecutar npm ci y npm run build, copiar dist a /srv/deeptrack/dist con permisos de lectura del usuario nginx. No usar Vite dev/preview como servidor productivo. Adaptar deploy/nginx/deeptrack.conf.example en contexto http, dominio, certificado HTTPS y ruta, conservar proxy loopback, X-Forwarded-Proto fijo, X-Forwarded-For reemplazado, Forwarded vacío. Validar nginx -t antes de arrancar. Usar certificado HTTPS de CA confiable por el navegador, no ignorar advertencias. HSTS solo para el dominio de laboratorio controlado. Limitar CSRF/login y comprobar que NAT no bloquea usuarios legítimos. Verificar CSP del frontend con Maps (primero Report-Only y luego política aplicada validada).
Abrir https://deeptrack-lab.example; no acceder directamente al puerto Java. Verificar cookies Secure/HttpOnly/SameSite, CSRF, no-store, roles y solo lectura.

## 6. Aceptación y evidencia
- En navegador: roles, cierre en varias pestañas, caducidad, revocación, reportes, pérdida de red, Maps real. Comprobar datos marcados sintéticos.
- Prueba SQL: comparación de resultados y permisos reales de vistas y origen, planes de consulta con DBA, sin cambios a telemetría.
- Estrés: python deploy/sqlserver/lab/carga-http.py https://deeptrack-lab.example --confirmar-lab --usuarios 4 --rondas 10 --json metricas-qa.json. Elevar a 8 y 16 solo si estable. Es una sesión con solicitudes concurrentes, no 16 usuarios reales; usar escenarios adicionales de sesiones independientes autorizados. Medir p50/p95, errores, RAM JVM/RSS, CPU, pool y navegador; comparar objetivos de RENDIMIENTO_QA.md. Probar 2–4 horas y reinicios, guardar métricas sin secretos.
- Copias y restauración de base de aplicación, recuperación de servicio, logs sin credenciales, auditoría Maven: NVD_API_KEY desde secretos, mvn -Pbeta-auditoria verify, revisar resultados. Ensayo de rollback a artefacto anterior y restauración en copia separada.
- Mantener trazabilidad SHA, versiones, resultados, fecha y responsable. No promover a 1.0 si falta una puerta de aceptación institucional.

## Referencias oficiales
- SQL Server: https://learn.microsoft.com/en-us/sql/database-engine/install-windows/install-sql-server
- JDBC TLS: https://learn.microsoft.com/es-es/sql/connect/jdbc/connecting-with-ssl-encryption
- Nginx limit_req: https://nginx.org/en/docs/http/ngx_http_limit_req_module.html
- Maps restricciones: https://developers.google.com/maps/api-security-best-practices
- Maps CSP: https://developers.google.com/maps/documentation/javascript/content-security-policy
