# DeepTrack Yaqui — Beta 2 (0.91.0-beta.2)

Segunda beta técnica para estabilizar QA sin modificar funcionalidades de Beta 1. No autoriza operación institucional.

## CI y cambios
- Beta 1 (47791771161): backend y frontend correctos; 9 de 11 E2E aprobados. Dos casos fallaron esperando el dashboard tras login. La hipótesis principal es agotamiento del límite de ocho intentos por cuenta en 900 segundos por reutilizar la cuenta administrativa; el log no demuestra el código HTTP.
- Se restauró el archivo E2E de Beta 1 tras detectar una edición defectuosa del primer commit Beta 2. Se separa la suite en dos ejecuciones Playwright secuenciales con servidores y bases H2 en memoria independientes: nueve casos base y dos casos de calidad/salud/coordenadas. Se mantienen todos los casos, los límites de autenticación y los timeouts.
- Ejecutar npm run test:e2e para ambos grupos; test:e2e:base o test:e2e:beta para diagnóstico. La separación no elimina todas las dependencias de orden dentro del grupo base. El aislamiento por caso y las pruebas independientes siguen pendientes (#29).
- Versiones npm/Maven 0.91.0-beta.2 y rótulo Beta 2. Sin dependencias nuevas ni cambio de esquema.

## Promoción y riesgos
CI completo del SHA exacto, comparación de ramas y conservación del README de main. No promover si falla. No se certifica aprobación de QA antes de obtener resultados.
Siguen pendientes #24–#31, incluidos concurrencia H2, agregados SQL y extremos gráficos, exportaciones entre pestañas, red lenta, Maps real, lockfile, auditoría Maven y aceptación institucional. Ver [Beta 1](BETA_1.md), [QA](QA_PRE_BETA.md) y [criterios institucionales](BETA_INSTITUCIONAL.md).
