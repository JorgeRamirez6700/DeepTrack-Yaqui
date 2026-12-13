# Beta 5 — 0.94.0-beta.5 (bloque 0.92–0.94)

Una sola entrega agrupa objetivos de las tres iteraciones. Beta técnica para pruebas controladas; no autoriza producción.

## 0.92 — Integridad y correcciones
- Huella SHA-256 de metadatos de sonda expuesta como revisionEdicion. El cliente actualizado la envía en edición/retiro. Se bloquea la fila H2 durante la comprobación y escritura, y una discrepancia devuelve 409 antes de modificar datos o registrar lecturas.
- No hay cambios de esquema ni escritura institucional. La huella no detecta ABA (cambios que revierten exactamente al estado anterior), ni cambios únicamente de lecturas. El parámetro es opcional para clientes anteriores; no es un control de autorización ni elimina todos los conflictos. Pruebas unitarias de discrepancia y revisión vigente; concurrencia real con dos sesiones sigue pendiente (#26).
- El formulario conserva el valor original de revisión; el usuario debe cerrar, refrescar y revisar cambios si recibe conflicto.

## 0.93 — Seguridad y dependencias
- CI genera lockfile cuando no existe, lo publica como artefacto de la ejecución y usa npm ci para frontend y los navegadores con la misma resolución. Si ya existe un lockfile en Git, se conserva. No se inventa ni se confirma un lockfile no obtenido del registro.
- Node 22.12+ (rama 22) o >=24 según engines; CI usa 22. No cambia dependencias de ejecución. La resolución entre ejecuciones no es reproducible hasta incorporar el lockfile; revisión de artefacto, auditoría Maven con NVD y validación de navegadores pendientes (#30).

## 0.94 — Rendimiento y experiencia
- Actualización opcional cada minuto, desactivada inicialmente; solo en inicio/mapa/calidad/alertas, pestaña visible, sin diálogo, consulta o retiro activo. Conserva actualización manual y cancelación existente. No reintenta escrituras ni promete tiempo real.
- Prueba unitaria de condiciones de actualización. Validar ciclo completo de UI, exportaciones y RAM en navegador real. No se afirman mejoras cuantificadas de latencia o memoria.

## Promoción
CI habitual del SHA exacto en verde; conservar README descriptivo de main y tutorial de dev. Issues abiertos hasta aceptación. SQL Server/Maps reales, MFA/roles institucionales, carga, restauración y auditoría completa siguen siendo bloqueantes de operación. Ver [criterios institucionales](BETA_INSTITUCIONAL.md).
