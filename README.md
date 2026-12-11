# DeepTrack Yaqui — Guía rápida de pruebas

Rama `dev` · **0.94.0-beta.5 — Quinta beta técnica (bloque 0.92–0.94)**. Para empezar se utiliza H2 con datos ficticios. No necesitas instalar SQL Server.

Beta para pruebas controladas, no para operación institucional. Consulta las [notas de versión](docs/BETA_5.md) y registra incidencias sin datos sensibles.

## 1. Requisitos

- Git
- Java JDK 17
- Apache Maven 3.9+
- Node.js 22.12+ (rama 22) o una rama compatible desde 24, con npm

## 2. Descargar el proyecto

Abre PowerShell:

```powershell
git clone --branch dev https://github.com/JorgeRamirez6700/DeepTrack-Yaqui.git
cd DeepTrack-Yaqui
```

Si ya tienes el repositorio, utiliza `git switch dev` y `git pull origin dev`.

## 3. Iniciar la aplicación

Abre dos terminales PowerShell desde la carpeta del proyecto y mantenlas abiertas.

**Terminal 1 — Backend**

```powershell
cd backend
$env:SPRING_PROFILES_ACTIVE='dev'
$env:SPRING_DATASOURCE_URL='jdbc:h2:file:./data/deeptrack-qa;DB_CLOSE_ON_EXIT=FALSE'
mvn spring-boot:run
```

**Terminal 2 — Frontend**

```powershell
cd frontend
npm install
npm run dev
```

Cuando ambos servidores estén listos, abre **[http://localhost:5173](http://localhost:5173)**.

La base H2 de pruebas se crea automáticamente y conserva los cambios entre reinicios. Para detener los servidores, pulsa Ctrl+C en cada terminal.

## 4. Cuentas de prueba

| Rol | Usuario | Contraseña |
|---|---|---|
| Administrador | `admin` | `admin123` |
| Analista | `analista` | `analista123` |

Solo se crean en una base nueva. Si cambias una contraseña, utiliza la nueva en los siguientes accesos. Estas cuentas son exclusivamente para pruebas locales.

## 5. Qué probar

- [ ] Inicio y cierre de sesión, navegación y temas claro/oscuro.
- [ ] Sondas: búsqueda, filtros, alta, edición, retiro y reactivación.
- [ ] Históricos: gráficas, indicadores y fechas personalizadas.
- [ ] Estadísticas: comparación entre sondas y cuadrantes.
- [ ] Reportes: exportaciones PDF, Excel y CSV consolidado.
- [ ] Calidad de datos, alertas y salud del sistema (solo administrador).
- [ ] Seguridad: permisos por rol, cambio de contraseña y auditoría (solo administrador).
- [ ] Fluidez, mensajes de error y adaptación a distintos tamaños de pantalla.

Registra cualquier problema en [Issues](https://github.com/JorgeRamirez6700/DeepTrack-Yaqui/issues), indicando sección, rol, pasos para reproducir, resultado esperado y obtenido. Adjunta captura si es útil. No compartas contraseñas, tokens ni claves.

## Opcional

- **Google Maps:** copia `frontend/.env.example` a `frontend/.env.local`, configura una clave de Maps JavaScript API restringida al origen autorizado y reinicia Vite. Sin clave puedes probar el resto de la aplicación.
- **SQL Server:** consulta la [guía del laboratorio con datos sintéticos](deploy/sqlserver/lab/README.md). No es necesario para las pruebas habituales; requiere una instancia de laboratorio y TLS configurado.
- **Pruebas automatizadas:** en `backend`, `mvn test`; en `frontend`, `npm test`. Para Playwright, detén ambos servidores y ejecuta en `frontend` `npx playwright install chromium` y `npm run test:e2e`.

No utilices bases institucionales ni el perfil `prod` para las pruebas locales.

Para preparar la beta consulta [lista de aceptación institucional](docs/BETA_INSTITUCIONAL.md). No habilites producción hasta completar los criterios bloqueantes.

Para medir recursos: `npm run bench:historico` en frontend (microbenchmark sintético) y [protocolo de rendimiento](docs/RENDIMIENTO_QA.md).

La actualización automática es opcional y se pausa fuera de inicio/mapa, con pestaña oculta o diálogo abierto. CI conserva el lockfile de la ejecución como artefacto; hasta incorporarlo a Git, las resoluciones entre ejecuciones pueden variar.
