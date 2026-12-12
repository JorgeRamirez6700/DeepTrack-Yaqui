# 0.95 — Beta 6: Mantenimiento y dependencias

- Elimina la consulta histórica de entidades que fue sustituida por proyectarHistorico (issue #33). Conserva las dos consultas que utiliza CargaLecturasIntegrationTest. La revisión anterior no encontró referencias en servicios/pruebas relevantes; CI debe comprobar la compilación.
- Recuperado el artefacto auténtico de CI 48770971405, ID 16516341684. SHA-256 ZIP 74dc1a000804829d66586bb3983aaf43e9cda3120b45855bc2305a6f9a287019. Lock v3, 129 entradas de dependencias con integrity, resueltas desde registry.npmjs.org. El conector permite descargar el ZIP pero no incorporar directamente el archivo extraído por referencia; aún no hay lockfile en Git.
- Para fijar las dependencias: extraer package-lock.json en frontend, ajustar únicamente version de raíz y packages[""].version a la versión del package.json, ejecutar npm ci y npm audit --audit-level=high, y revisar/confirmar el archivo. No modificar resoluciones ni integrity manualmente. CI sigue publicando el lockfile utilizado.
- Auditoría Maven con NVD, SQL Server y aceptación institucional pendientes (#30/#31). No cambia esquema ni dependencias de ejecución.
