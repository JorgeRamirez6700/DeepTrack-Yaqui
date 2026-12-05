// Invalida tareas de exportación al cambiar el contexto.
export function crearGuardiaExportacion() {
  let generacion = 0, montado = false;
  return {
    activar() { montado = true; generacion++; },
    invalidar() { montado = false; generacion++; },
    ticket() { return generacion; },
    vigente(ticket) { return montado && ticket === generacion; },
    activa() { return montado; },
  };
}
