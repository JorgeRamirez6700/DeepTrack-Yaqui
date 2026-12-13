# DeepTrack Yaqui

DeepTrack Yaqui es una aplicación web para el monitoreo y análisis de la profundidad del agua en los pozos del Valle del Yaqui, Sonora.

Su propósito es centralizar las mediciones registradas por las sondas, reducir el trabajo manual de consulta y elaboración de reportes, y apoyar la toma de decisiones en la gestión de los recursos hídricos de la región.

## Características principales

- Mapa interactivo de pozos y sondas con búsqueda y filtros.
- Históricos de profundidad, gráficas y estadísticas por periodo.
- Análisis comparativo y reportes individuales y consolidados en PDF, Excel y CSV, según el módulo.
- Alertas configurables, revisión de calidad de datos y diagnóstico administrativo de disponibilidad.
- Autenticación, control de acceso por roles y registro de auditoría.
- Interfaz adaptable con temas claro y oscuro.

## Tecnologías y arquitectura

| Componente | Tecnología |
| --- | --- |
| Frontend | React 18, JavaScript, Vite 8 |
| Backend | Java 17, Spring Boot 3.5, API REST |
| Persistencia | Spring Data JPA e Hibernate |
| Base de datos de desarrollo | H2 con datos simulados |
| Base de datos institucional | Microsoft SQL Server (integración prevista) |
| Mapas y gráficas | Google Maps JavaScript API, Recharts |
| Exportaciones | jsPDF, write-excel-file |
| Seguridad | Spring Security, Argon2id, sesiones y protección CSRF |
| Pruebas y automatización | JUnit, Playwright, Node.js Test Runner, GitHub Actions |
| Despliegue previsto | Nginx, HTTPS y backend Java |

La aplicación utiliza una arquitectura cliente-servidor modular. El navegador consume una API REST y el backend centraliza la lógica de negocio, el acceso a datos y la seguridad. El diseño institucional separa las cuentas y la auditoría de la telemetría, cuyo acceso está previsto exclusivamente en modo de lectura.

## Requisitos del sistema

### Usuario final (aplicación alojada)

| Recurso | Mínimo orientativo | Recomendado |
| --- | --- | --- |
| Procesador | 2 núcleos | 4 núcleos o más |
| Memoria RAM del equipo | 4 GB | 8 GB o más |
| Pantalla | 1280 × 720 | 1920 × 1080 |
| Conexión | Acceso al servidor | Conexión estable; Internet para Google Maps |

No requiere instalar Java, Node.js ni una base de datos en el equipo del usuario. No se prevé la necesidad de una GPU dedicada; se recomienda aceleración gráfica del navegador para el mapa.

### Desarrollo y pruebas locales

| Recurso | Mínimo orientativo | Recomendado |
| --- | --- | --- |
| Procesador | 4 núcleos lógicos | 6 núcleos lógicos o más |
| Memoria RAM del equipo | 8 GB | 16 GB o más |
| Almacenamiento libre | 10 GB | 20 GB en SSD |
| Java | JDK 17 | JDK 17 actualizado |
| Apache Maven | 3.9 | 3.9.x actualizado |
| Node.js | 22.12 (rama 22) | Rama 22 actualizada o rama compatible desde 24 |
| Herramientas | Git, npm | Git, npm y editor de código |

Estas cifras de hardware son estimaciones iniciales para uso habitual y pruebas con H2, no requisitos certificados ni mediciones del consumo de DeepTrack. La infraestructura del servidor y SQL Server debe dimensionarse por separado según el volumen de lecturas, la concurrencia y las pruebas de carga.

## Compatibilidad

| Entorno | Estado |
| --- | --- |
| Windows 10/11, Linux y macOS | Entornos de usuario previstos con navegador moderno; validación completa pendiente |
| Chromium | Pruebas automatizadas de integración |
| Google Chrome y Microsoft Edge | Compatibilidad prevista; validación específica pendiente |
| Mozilla Firefox y Safari | Compatibilidad prevista; pruebas adicionales Firefox/WebKit configuradas, validación pendiente |
| Equipos móviles y tabletas | Interfaz adaptable; pruebas en dispositivos reales pendientes |

El mapa requiere una clave autorizada de Google Maps JavaScript API y acceso a sus servicios. H2 permite evaluar los módulos restantes sin conexión a una base institucional.

## Estado del proyecto

DeepTrack Yaqui se encuentra en desarrollo y validación técnica. La versión de esta rama es **0.99.0-rc.1 — Release Candidate técnico en validación**, destinada a pruebas controladas. [Notas de versión](docs/RC_1.md). La rama `main` conserva las versiones integradas; `dev` contiene las entregas más recientes y la guía de pruebas.

La operación institucional requiere validar la integración real con SQL Server, Google Maps, la seguridad, el rendimiento y la aceptación de usuarios. No se recomienda el uso en producción hasta completar estas verificaciones.

## Documentación

- [Guía de desarrollo y pruebas (dev)](docs/GUIA_DESARROLLO.md)
- [Contrato de integración SQL Server](deploy/sqlserver/README.md)
- [Protocolo de rendimiento y memoria](docs/RENDIMIENTO_QA.md)
- [Criterios de aceptación institucional](docs/BETA_INSTITUCIONAL.md)
- [Incidencias y mejoras](https://github.com/JorgeRamirez6700/DeepTrack-Yaqui/issues)

- [Preparación de infraestructura local](docs/INFRAESTRUCTURA_LOCAL.md)
