// Limita la espera del cliente y conserva la cancelación externa.
export async function conPlazo(operacion, externo, ms=20000) {
  const control = new AbortController();
  let agotado=false;
  const cancelar=()=>control.abort(externo.reason);
  if (externo?.aborted) cancelar();
  else externo?.addEventListener('abort', cancelar, {once:true});
  const timer=setTimeout(()=>{agotado=true;control.abort();},ms);
  try {
    control.signal.throwIfAborted();
    const resultado=await operacion(control.signal);
    control.signal.throwIfAborted();
    return resultado;
  } catch (e) {
    if (agotado && !externo?.aborted) {
      const error=new Error('La consulta excedió el tiempo de espera. Intenta nuevamente.');
      error.code='TIEMPO_AGOTADO'; throw error;
    }
    throw e;
  } finally {
    clearTimeout(timer);
    externo?.removeEventListener('abort', cancelar);
  }
}
