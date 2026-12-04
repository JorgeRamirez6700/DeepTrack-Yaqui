/** Solo la última petición iniciada puede modificar el estado del panel. */
export function crearCargaVigente({ consultar, alInicio, alExito, alError, alFinal }) {
  let vigente = 0;
  let controlador;
  return {
    async ejecutar() {
      const id = ++vigente;
      controlador?.abort();
      const actual = new AbortController();
      controlador = actual;
      alInicio();
      try {
        const datos = await consultar(actual.signal);
        if (id === vigente) alExito(datos);
      } catch (error) {
        if (id === vigente) alError(error);
      } finally {
        if (id === vigente) { controlador = null; alFinal(); }
      }
    },
    invalidar() { vigente++; controlador?.abort(); controlador = null; },
  };
}
