import { csvCell } from './csvCell.js';

export const NOTA_VALLE = 'Media de promedios por sonda actualmente activa. Cuadrante y estado actuales; no reconstruye inventario histórico ni representa una estimación espacial del acuífero.';
export function aniosReporte(now = new Date()) {
  const ultimo = Math.min(now.getFullYear(), 2100);
  return Array.from({length: Math.max(0, ultimo - 2000 + 1)}, (_, i) => ultimo - i);
}
export function crearReporteValle(datos, fuente, generado = new Date()) {
  if (!fuente || fuente === 'Fuente sin confirmar') throw new Error('Fuente sin confirmar');
  const periodo = String(datos.anio) + '-' + String(datos.mes).padStart(2, '0');
  return { ...datos, sondas: datos.sondas.map(s => ({...s})), fuente, periodo, generado: generado.toISOString(), nombre: 'deeptrack-reporte-' + periodo };
}
export function filasResumen(r) {
  return [['DeepTrack Yaqui', r.fuente], ['Periodo', r.periodo], ['Generado (UTC)', r.generado],
    ['Sondas activas', r.sondasActivas], ['Sondas con datos', r.sondasConDatos], ['Lecturas', r.lecturas],
    ['Media descriptiva (m)', r.profundidadMediaM], ['Método', NOTA_VALLE]];
}
export function filasSondas(r) {
  return [['Sonda','Cuadrante','Lecturas','Media (m)','Minimo (m)','Maximo (m)'],
    ...r.sondas.map(s => [s.idSonda,s.cuadrante,s.lecturas,s.promedioM,s.minimoM,s.maximoM])];
}
export function csvReporteValle(r) {
  return '\uFEFF' + [...filasResumen(r), [], ...filasSondas(r)].map(f => f.map(csvCell).join(',')).join('\r\n');
}
