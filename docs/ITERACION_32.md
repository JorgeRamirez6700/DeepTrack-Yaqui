# 0.32 — Optimización de históricos y gráficas

- Reduce puntos enviados a Recharts y trazados PDF con selección por bloques de extremos, bordes y transiciones de huecos. Objetivo 2,000 puntos, no límite estricto si hay muchos huecos. Mantiene todos los registros originales para estadísticas y XLSX; indica reducción visual.
- Desactiva animación de línea histórica para reducir trabajo al cambiar periodos. No cambia consultas ni el límite de 20,000 registros.
- Regresiones de 20,000 puntos, orden, extremos y huecos. No se afirma reducción medida de RAM ni latencia real.
