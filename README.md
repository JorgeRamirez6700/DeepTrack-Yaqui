# DeepTrack Yaqui — 1.0

Aplicación web para el monitoreo de pozos del Valle del Yaqui. Esta rama contiene la versión 1.0 del software para **desarrollo local y pruebas controladas**. La operación institucional requiere aceptación independiente; no conectar a datos reales siguiendo este tutorial.

## 1. Requisitos

| Herramienta | Versión |
| --- | --- |
| Git | Actual |
| Java JDK | 17 |
| Apache Maven | 3.9+ |
| Node.js | 22.12+ en rama 22, o rama compatible desde 24 |
| npm | Incluido con Node.js |

Recomendado: 16 GB RAM y SSD, 20 GB libres. No necesitas SQL Server ni una clave de Google Maps para empezar.

Comprueba en PowerShell, Bash o terminal:

```sh
git --version
java -version
mvn -version
node -v
npm -v
```

## 2. Descargar o actualizar

```sh
git clone --branch dev https://github.com/JorgeRamirez6700/DeepTrack-Yaqui.git
cd DeepTrack-Yaqui
```

Si ya tienes el repositorio, desde su raíz ejecuta `git switch dev` y `git pull --ff-only origin dev`. Conserva o confirma tus cambios locales antes de actualizar.

## 3. Iniciar backend (terminal 1)

Desde la raíz del repositorio, en PowerShell:

```powershell
cd backend
$env:SPRING_PROFILES_ACTIVE='dev'
$env:SPRING_DATASOURCE_URL='jdbc:h2:file:./data/deeptrack-qa;DB_CLOSE_ON_EXIT=FALSE'
mvn spring-boot:run
```

En Linux/macOS:

```bash
cd backend
export SPRING_PROFILES_ACTIVE=dev
export SPRING_DATASOURCE_URL='jdbc:h2:file:./data/deeptrack-qa;DB_CLOSE_ON_EXIT=FALSE'
mvn spring-boot:run
```

Espera a que Spring Boot indique que arrancó. La API escucha en 127.0.0.1:8080. H2 genera datos ficticios automáticamente en una base nueva y conserva cambios en backend/data. No se utiliza SQL Server.

## 4. Iniciar frontend (terminal 2)

Abre otra terminal desde la raíz, sin cerrar el backend:

```sh
cd frontend
npm ci
npm run dev
```

Abre [http://localhost:5173](http://localhost:5173). Vite envía las peticiones API al backend local. No cambies VITE_API_URL salvo necesidad específica.

## 5. Entrar a la aplicación

| Rol | Usuario de pruebas | Contraseña inicial |
| --- | --- | --- |
| Administrador | admin | admin123 |
| Analista | analista | analista123 |

Estas cuentas se crean únicamente con datos semilla locales. Si ya cambiaste la contraseña, utiliza la nueva. Nunca reutilices estas credenciales para producción.

Desde Inicio consulta los indicadores; en Mapa de pozos selecciona una sonda para sus históricos, añade o modifica sondas ficticias según permisos; en Reportes genera archivos. Alertas, Calidad de datos y Configuración completan el flujo. Usuarios, Auditoría y Salud del sistema son exclusivos del administrador.

## 6. Google Maps (opcional)

Copia frontend/.env.example a frontend/.env.local, sustituye VITE_GOOGLE_MAPS_API_KEY por una clave propia restringida a Maps JavaScript API y al origen de pruebas, y reinicia Vite. Sin clave, el listado, históricos y demás módulos siguen disponibles. No publiques .env.local.

## 7. Pruebas y cierre

En una terminal desde backend: `mvn clean verify`. Desde frontend: `npm test` y `npm run build`. Para navegador, detén ambos servidores antes de ejecutar desde frontend:

```sh
npx playwright install chromium
npm run test:e2e
```

Playwright levanta sus propios servidores y H2 en memoria. En Linux, si faltan bibliotecas, usa `npx playwright install --with-deps chromium` con permisos autorizados. Para cerrar la aplicación, Ctrl+C en ambas terminales.

## 8. Problemas frecuentes

| Problema | Qué comprobar |
| --- | --- |
| No carga el frontend | Node compatible, npm ci y puerto 5173 libre |
| API no responde | Backend iniciado, puerto 8080 libre, perfil dev |
| Maven devuelve 429 | Reintentar después; no cambiar versiones ni descargar de repositorios desconocidos |
| No acepta las credenciales | Base nueva frente a base existente, contraseña cambiada; espera si se alcanza el límite de acceso |
| No aparece el mapa | Configuración y restricciones de clave Google Maps; sin ella prueba el listado |
| H2 bloqueado | Cierra el otro proceso que use esa base; no borres archivos para desbloquear |
| Quiero datos nuevos | Detén backend y usa otro nombre de archivo H2 local, conservando la base anterior |

## 9. Documentación

- [Notas de versión 1.0](docs/VERSION_1_0.md)
- [Infraestructura local SQL Server, TLS y Nginx](docs/INFRAESTRUCTURA_LOCAL.md)
- [Laboratorio SQL Server](deploy/sqlserver/lab/README.md)
- [Rendimiento y memoria](docs/RENDIMIENTO_QA.md)
- [Criterios de aceptación institucional](docs/BETA_INSTITUCIONAL.md)
- [Issues](https://github.com/JorgeRamirez6700/DeepTrack-Yaqui/issues)

Al reportar errores, incluye SHA, rol, pasos, resultado esperado/observado y evidencia sin datos sensibles. No incluyas claves, contraseñas o tokens.
