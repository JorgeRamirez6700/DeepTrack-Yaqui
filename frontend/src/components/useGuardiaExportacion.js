import { useLayoutEffect, useRef } from 'react';
import { crearGuardiaExportacion } from '../utils/guardiaExportacion.js';

export function useGuardiaExportacion(deps) {
  const ref = useRef(null);
  if (!ref.current) ref.current = crearGuardiaExportacion();
  const guardia = ref.current;
  useLayoutEffect(() => {
    guardia.activar();
    return () => guardia.invalidar();
  }, deps);
  return guardia;
}
