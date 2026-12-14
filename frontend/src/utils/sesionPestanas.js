// Señal de invalidación sin identidad ni credenciales.
export const CLAVE_SESION = 'deeptrack:cambio-sesion';
export function esCambioSesion(e) {
  return e?.key === CLAVE_SESION && typeof e.newValue === 'string';
}
export function avisarCambioSesion(almacen, nonce) {
  try {
    const storage = almacen ?? globalThis.localStorage;
    storage.setItem(CLAVE_SESION, nonce ?? globalThis.crypto.randomUUID());
    return true;
  } catch { return false; }
}
