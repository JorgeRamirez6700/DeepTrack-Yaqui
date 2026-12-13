// Solo refresca vistas de monitoreo sin interrumpir operaciones.
export function permiteActualizacion({pagina,visible,cargando,modal,retirando}) {
  return Boolean(visible && ['inicio','mapa','calidad','alertas'].includes(pagina)
    && !cargando && !modal && !retirando);
}
