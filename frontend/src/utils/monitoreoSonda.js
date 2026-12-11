// UTC conserva la hora registrada sin asignar zona al sensor.
export function tiempoRegistrado(iso) {
  if (typeof iso !== 'string') return NaN;
  const partes = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?$/.exec(iso);
  if (!partes) return NaN;
  const base = partes[1] + ':' + (partes[2] ?? '00');
  const tiempo = Date.parse(base + '.' + (partes[3] ?? '').padEnd(3, '0').slice(0, 3) + 'Z');
  // Rechaza fechas que Date.parse normaliza en lugar de validar.
  return Number.isFinite(tiempo) && new Date(tiempo).toISOString().slice(0, 19) === base ? tiempo : NaN;
}

export function fechaRegistrada(iso) {
  const t = tiempoRegistrado(iso);
  return Number.isFinite(t) ? new Date(t).toISOString().slice(0, 19).replace('T', ' ') : 'Sin fecha';
}

export const VIGENCIAS = {
  RECIENTE: 'Lectura reciente',
  ATRASADA: 'Lectura atrasada',
  SIN_DATOS: 'Sin mediciones',
  SIN_CRITERIO: 'Vigencia sin definir',
  FECHA_FUTURA: 'Fecha futura: revisar',
};

export function etiquetaVigencia(sonda) {
  return VIGENCIAS[sonda.vigenciaLectura] ?? 'Vigencia sin definir';
}

// Desempata por la fracción original, sin alterar el eje temporal en milisegundos.
function fraccionRegistrada(iso) {
  return Number((iso.split('.')[1] ?? '').padEnd(9, '0'));
}

export function prepararHistorico(lecturas) {
  return lecturas
    .map(p => ({
      ...p,
      tiempo: tiempoRegistrado(p.fechaHora),
      profundidadM: Number.isFinite(p.profundidadM) ? p.profundidadM : null,
    }))
    .filter(p => Number.isFinite(p.tiempo))
    .sort((a, b) => a.tiempo - b.tiempo ||
      fraccionRegistrada(a.fechaHora) - fraccionRegistrada(b.fechaHora));
}

/** Estadística descriptiva del periodo; la variación es última menos primera. */
export function resumenHistorico(puntos) {
  let cantidad = 0, minimo = Infinity, maximo = -Infinity, promedio = 0;
  let primera = null, ultima = null;
  for (const p of puntos) {
    const v = p.profundidadM;
    if (!Number.isFinite(v)) continue;
    if (cantidad === 0) primera = v;
    ultima = v;
    cantidad++;
    minimo = Math.min(minimo, v);
    maximo = Math.max(maximo, v);
    const diferencia = v - promedio;
    promedio = Number.isFinite(diferencia) ? promedio + diferencia / cantidad
      : promedio * ((cantidad - 1) / cantidad) + v / cantidad;
  }
  const variacion = cantidad > 1 ? ultima - primera : null;
  return {
    cantidad, minimo: cantidad ? minimo : null, maximo: cantidad ? maximo : null,
    promedio: cantidad && Number.isFinite(promedio) ? promedio : null,
    variacion: Number.isFinite(variacion) ? variacion : null,
  };
}

export function metros(valor, firmado = false) {
  return Number.isFinite(valor) ? `${firmado && valor > 0 ? '+' : ''}${valor.toFixed(2)} m` : '—';
}
