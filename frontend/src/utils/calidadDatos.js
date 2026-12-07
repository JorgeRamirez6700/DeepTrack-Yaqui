// Valida coordenadas sin normalizar ubicaciones incorrectas.
export function coordenadasValidas(s) {
  return Number.isFinite(s.latitud) && Math.abs(s.latitud)<=90
    && Number.isFinite(s.longitud) && Math.abs(s.longitud)<=180;
}

// Diagnóstico de la última medición, sin criterios hidrológicos inventados.
export function calidadDatos(sondas) {
  const conteo = {activas:0, sinMedicion:0, sinValor:0, futura:0, atrasada:0, sinCriterio:0, sinFecha:0, coordenadas:0};
  const filas = [];
  for (const s of sondas) {
    const motivos = [];
    const marcar = (clave, texto) => { conteo[clave]++; motivos.push(texto); };
    if (!coordenadasValidas(s))
      marcar('coordenadas','Coordenadas inválidas');
    if (s.estado === 'ACTIVA') {
      conteo.activas++;
      if (s.vigenciaLectura === 'SIN_DATOS' && !s.ultimaLecturaFechaHora) marcar('sinMedicion','Sin mediciones');
      else {
        if (!Number.isFinite(s.profundidadActual)) marcar('sinValor','Último valor ausente o no válido');
        if (!s.ultimaLecturaFechaHora) marcar('sinFecha','Fecha ausente');
        if (s.vigenciaLectura === 'FECHA_FUTURA') marcar('futura','Fecha futura');
        if (s.vigenciaLectura === 'ATRASADA') marcar('atrasada','Lectura atrasada');
        if (s.vigenciaLectura === 'SIN_CRITERIO') marcar('sinCriterio','Vigencia sin criterio');
      }
    }
    if (motivos.length) filas.push({sonda:s,motivos});
  }
  return {conteo, filas};
}
