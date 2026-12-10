# DeepTrack Yaqui — Beta 2 (0.91.0-beta.2)

Segunda beta técnica, centrada en estabilizar QA sin alterar el comportamiento funcional de Beta 1. No autoriza operación institucional.

## Cambios
- El CI de Beta 1 (47791771161) aprobó backend/frontend y 9 de 11 E2E; dos escenarios fallaron esperando el dashboard tras login. La cuenta semilla admin se reutilizaba nueve o más veces y LimiteAcceso admite ocho intentos por cuenta en 900 segundos. Es una hipótesis respaldada por el código, pendiente de confirmar con la ejecución completa; el registro anterior no captura el HTTP del login.
- Playwright provisiona cuentas únicas por caso a través de una sesión administrativa en el H2 efímero. Las pruebas de cambio de contraseña y permisos tienen analistas propios; la prueba de auditoría crea su propio registro y el login comprueba explícitamente el estado HTTP. Conserva las protecciones de autenticación y no aumenta timeouts ni elimina pruebas.
- Identificadores únicos para altas de sondas de QA. Versiones npm/Maven y rótulo Beta 2 actualizados; sin dependencias nuevas ni cambios de esquema.
- El aprovisionador usa las credenciales semilla únicamente en el servidor local Playwright, que arranca H2 en memoria. Nunca ejecutar contra producción. Las cuentas desaparecen con el entorno efímero.

## Promoción
CI completo del SHA exacto, comparación de ramas y conservación del README de main. Si falla, no promover. No se considera aprobado hasta disponer de evidencia.

## Pendientes
Issues #24–#31: revocación de exportaciones entre pestañas, extremos SQL y gráficos, concurrencia H2, red lenta, Maps real, aislamiento QA, lockfile y auditoría Maven, aceptación institucional. Mantener abiertos hasta confirmación. Consultar [Beta 1](BETA_1.md), [QA](QA_PRE_BETA.md), [rendimiento](RENDIMIENTO_QA.md) y [criterios institucionales](BETA_INSTITUCIONAL.md).
