# Beta institucional — puerta de aceptación (0.98.0-beta.9)

No es autorización de despliegue. Cada criterio requiere responsable, evidencia y aprobación. No usar datos ni credenciales reales en GitHub Actions.

| Criterio bloqueante | Responsable propuesto | Evidencia requerida | Estado inicial |
|---|---|---|---|
| Contrato real de datos, unidades, signo, reloj, frecuencia | TI + área técnica | Diccionario y muestras autorizadas | Pendiente |
| Laboratorio SQL Server con TLS y permisos mínimos | DBA + desarrollo | SQLCMD 00–03 y SqlServerLabIntegrationTest | Pendiente |
| Vistas reales sin escritura ni duplicación | DBA | Permisos efectivos y cotejo de muestras | Pendiente |
| Roles, acceso por pozo, MFA/IdP y política de sesión | TI + seguridad | Matriz aprobada y casos negativos | Pendiente |
| Seguridad de dependencias y secretos | Desarrollo + seguridad | npm audit, Maven OWASP, revisión hallazgos, lockfile | Pendiente |
| Proxy HTTPS, firewall, CSP y Google Maps real | TI + desarrollo | Validación TLS, cabeceras, clave restringida | Pendiente |
| Rendimiento de extremo a extremo | QA + TI | Mapa <=3 s e histórico <=2 s en condiciones acordadas; p95, errores y RAM | Pendiente |
| Compatibilidad y accesibilidad | QA | Chromium, Firefox, Edge real y pruebas manuales | Pendiente |
| Restauración y reversión | TI + DBA | Restauración aislada, RPO/RTO acordados | Pendiente |
| Aceptación de usuarios y reportes | Usuarios designados | Casos ejecutados y aprobación | Pendiente |

## QA adicional
- En GitHub Actions, DeepTrack CI, Run workflow, activar beta. Requiere que el workflow esté disponible en la rama por defecto. La auditoría requiere secreto NVD_API_KEY configurado por el administrador de GitHub; no imprimir ni guardar claves.
- Alternativa local: backend, `mvn -Pbeta-auditoria verify` con NVD_API_KEY en entorno seguro. El perfil usa OWASP Dependency-Check y falla ante CVSS >=7 o error del analizador. Revisar también hallazgos menores; no suprimir sin justificación. Referencia: https://dependency-check.github.io/DependencyCheck/dependency-check-maven/check-mojo.html
- Frontend: instalar navegador con `npx playwright install firefox` o `npx playwright install webkit`; definir DEEPTRACK_E2E_BROWSER en el entorno y ejecutar `npm run test:e2e`. Cada ejecución crea su propia H2. WebKit no certifica Safari real y Chromium no certifica Edge real.
- Mantener abiertos los issues mitigados hasta confirmación de QA. Ninguna prueba H2 certifica producción.

## Operación y reversión
1. Confirmar ventana, responsables, artefacto y SHA exactos, versión Java/Node y dependencias resueltas.
2. Provisionar base de aplicación separada y vistas con el DBA; no ejecutar scripts de laboratorio en producción. Respaldar y ensayar restauración antes de activar.
3. Configurar secretos por canal seguro, TLS, proxy loopback, permisos y clave Maps restringida. Confirmar salud y comprobar acceso permitido y denegado.
4. Habilitar solo usuarios piloto autorizados. Validar lectura, filtros, alertas (sin criterios no aprobados) y reportes contra muestras. Registrar errores sin datos sensibles.
5. Suspender beta ante fuga de datos, escritura indebida, fallo de autenticación, divergencia de mediciones o indisponibilidad persistente. Revertir al artefacto aprobado compatible con esquema y hashes, o retirar acceso; nunca restaurar ni alterar telemetría sin DBA.
6. Documentar evidencia, riesgos aceptados, responsable y decisión de continuar. No marcar beta aceptada por CI verde solamente.

## Evidencia de rendimiento
Consultar [protocolo de medición](RENDIMIENTO_QA.md). No utilizar reducción de puntos dibujados como porcentaje de reducción de RAM de la aplicación.

## Regresión básica pre-beta
Ver [QA_PRE_BETA.md](QA_PRE_BETA.md). La comprobación de salud es manual y administrativa. El panel de calidad analiza últimas mediciones; no certifica el histórico. El plazo de cliente de 20 s no es el objetivo de rendimiento ni cancela necesariamente SQL.

La beta técnica 0.98.0-beta.9 no equivale a la aprobación de esta puerta institucional. No habilitar `prod` antes de completar los criterios.

La versión Pre-RC 0.98.0-beta.9 es exclusivamente técnica; requiere resolver las puertas de [PRE_RC.md](PRE_RC.md) antes de declarar RC y no autoriza producción.
