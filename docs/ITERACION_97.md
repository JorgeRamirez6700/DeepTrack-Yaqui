# 0.97 — Beta 8: Estrés y recuperación

- Tres pruebas adicionales de estrés: 600,000 lecturas procesadas en 30 series de 20,000; 500 consultas superpuestas (resolución inversa y cancelación); 1,000 cambios de contexto de exportación. Series/guardia aprobadas en ejecución aislada; cancelación aprobada con Node 22 real tras discrepancia del intérprete aislado. CI real pendiente.
- Si falla el inicio de descarga, revoca URL inmediatamente y elimina el elemento temporal. No altera descargas correctas.
- Firefox y WebKit se ejecutan también en pull requests hacia main; auditoría Maven sigue manual y requiere NVD. Compatibilidad real, RAM del navegador, red y SQL Server pendientes.
