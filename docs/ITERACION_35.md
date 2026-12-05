# 0.35 — Optimización de Frontend y Renderizado

- Reutiliza objetos de icono, elementos de marcador y opciones de tooltip al cambiar el hover; índice de sondas por ID evita búsqueda lineal repetida. Hooks antes de retornos condicionales. No modifica colores, coordenadas ni filtros.
- Aísla módulos diferidos y dashboard mediante barrera de errores React con reintento/recarga; mantiene Suspense. No oculta errores de API ni sustituye registro técnico.
- No incorpora dependencias nuevas ni clustering/virtualización prematuros. Medir Maps real, React Profiler y compatibilidad antes de afirmar mejoras de RAM o FPS. CI habitual no utiliza clave Maps; prueba real y prueba específica de error de render pendientes.
