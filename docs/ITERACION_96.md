# 0.96 — Beta 7: Concurrencia y estrés H2

- Dos transacciones independientes intentan editar con la misma huella; se exige un éxito y un 409, y únicamente una nueva lectura.
- Ocho lectores concurrentes realizan 80 consultas y verifican los 16 registros, extremos y orden. H2 aislado, sin usuarios reales ni credenciales externas. Registra duración total sin imponer un umbral dependiente del runner.
- No prueba SQL Server, HTTP completo ni RAM de navegador; la huella sigue siendo opcional y no monotónica (#26). Resultados del SHA exacto deben verificarse en CI.
