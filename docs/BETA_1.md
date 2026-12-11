# DeepTrack Yaqui — Beta 1 (0.90.0-beta.1)

Primera beta técnica para pruebas locales y controladas. No es autorización institucional, release estable ni certificación de seguridad. La integración real sigue sujeta a aprobación.

## Alcance
- Login, sesiones, roles y auditoría; mapa, sondas y filtros; históricos diarios, semanales, mensuales y personalizados; estadísticas, análisis y reportes PDF/XLSX/CSV.
- Alertas por criterios configurables, revisión de calidad de últimas mediciones, salud administrativa.
- H2 simulado por defecto para QA; SQL Server institucional separado y telemetría de solo lectura. No usar datos reales en CI.
- Reducción visual de históricos, proyecciones DTO, cancelación de consultas, límites y controles de exportación.

## Cambios respecto a 0.39
- Aísla la cuenta analista del escenario E2E de salud: la prueba anterior cambia la contraseña de la cuenta semilla. El CI de 0.39 tuvo 9/10 E2E aprobadas, backend 81/81 ejecutadas (2 omitidas) y frontend 42/42.
- Omite coordenadas inválidas solo del mapa, muestra aviso y conserva las sondas en el listado/calidad. Pruebas de coordenadas y flujo de lista; Maps real pendiente.
- Versiones Maven y npm 0.90.0-beta.1 y etiqueta visible Beta 1. No cambia dependencias ni esquema.

## Puerta de promoción
1. CI habitual del SHA exacto en verde (backend, frontend, npm audit, Chromium).
2. Si falla, no integrar; registrar y corregir en dev. Conservar README breve de main y guía de dev.
3. Antes de beta institucional, completar [BETA_INSTITUCIONAL.md](BETA_INSTITUCIONAL.md). No activar producción con credenciales de pruebas.

## Riesgos conocidos
- #26 conflictos de edición H2; #25 agregación SQL y escalas extremas; #24 revocación entre pestañas; #27 plazos de red y escrituras inciertas; #28 Maps real. Los issues mitigados siguen abiertos hasta QA.
- SQL Server y Maps reales, Firefox/WebKit/Edge, auditoría Maven con NVD, lockfile npm, pruebas de carga/RAM y recuperación institucional pendientes. La ausencia de hallazgos npm no implica ausencia de vulnerabilidades.
- Para reportar: SHA, rol, entorno, pasos, esperado/obtenido y evidencia sin secretos. Ver [QA_PRE_BETA.md](QA_PRE_BETA.md) y [RENDIMIENTO_QA.md](RENDIMIENTO_QA.md).
