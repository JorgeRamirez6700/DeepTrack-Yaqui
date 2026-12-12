# DeepTrack Yaqui — 0.98.0-beta.9, Pre-RC técnico

Cierre del bloque beta, no release candidate institucional. Cuatro commits separados: 0.95 mantenimiento, 0.96 concurrencia H2, 0.97 estrés frontend y 0.98 integración/documentación.

## Evidencia y limitaciones
- Base de partida: main a4feb1e y dev f5256cc con CI habitual en verde. 0.95 backend/frontend aprobados; E2E falló al iniciar webServer sin diagnóstico suficiente. Se habilita stdout/stderr en ambos servidores de Playwright. No se atribuye una causa sin evidencia.
- 0.96 backend aprobó 85 pruebas ejecutadas y 2 omitidas, incluidos dos escritores y 80 consultas concurrentes. 0.97 frontend aprobó; las pruebas aisladas de estrés verificaron 600,000 registros, 500 consultas solapadas y 1,000 invalidaciones.
- Integra el historial de main en dev; los tres archivos de hotfix compartido tienen blobs idénticos. README descriptivo preservado; guía de pruebas trasladada a docs/GUIA_DESARROLLO.md para evitar conflictos recurrentes. No se modifica main.
- No hay lockfile confirmado en Git, auditoría Maven efectiva, SQL Server real, clave Maps, pruebas completas de RAM o aceptación institucional.

## Puerta para RC técnico
- [ ] CI completo del SHA actual y de la pull request (Chromium, Firefox, WebKit, Maven y npm).
- [ ] Diagnosticar cualquier fallo E2E de arranque sin deshabilitar controles.
- [ ] Incorporar lockfile auténtico y comprobar npm ci.
- [ ] Ejecutar auditoría Maven autorizada y revisar hallazgos.
- [ ] Confirmar mitigaciones con tester, incluidos #24–#33; documentar riesgos residuales de #26.
- [ ] Medir RAM/latencia y recuperación con carga reproducible.

## Puerta de operación institucional
Completar [BETA_INSTITUCIONAL.md](BETA_INSTITUCIONAL.md). Prohibido asumir que una aprobación CI equivale a autorización institucional. La telemetría sigue en solo lectura en prod.

## Iteraciones
- [0.95](ITERACION_95.md)
- [0.96](ITERACION_96.md)
- [0.97](ITERACION_97.md)
- [Guía de pruebas](GUIA_DESARROLLO.md)
