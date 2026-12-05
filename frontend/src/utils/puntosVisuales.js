// Reduce la gráfica sin cambiar los registros ni unir huecos.
export function puntosVisuales(puntos, objetivo = 2000) {
  if (!Number.isInteger(objetivo) || objetivo < 8) throw new RangeError('Objetivo inválido');
  if (puntos.length <= objetivo) return puntos;
  const paso = Math.ceil(puntos.length / Math.floor(objetivo / 4));
  const elegidos = new Set();
  const valido = i => Number.isFinite(puntos[i].profundidadM);
  for (let inicio = 0; inicio < puntos.length; inicio += paso) {
    const fin = Math.min(inicio + paso, puntos.length);
    let min = -1, max = -1;
    elegidos.add(inicio); elegidos.add(fin - 1);
    for (let i = inicio; i < fin; i++) {
      if (valido(i)) {
        if (min < 0 || puntos[i].profundidadM < puntos[min].profundidadM) min = i;
        if (max < 0 || puntos[i].profundidadM > puntos[max].profundidadM) max = i;
      }
      // Conserva ambos lados de cada transición entre valor y hueco.
      if (i > 0 && valido(i) !== valido(i - 1)) {
        elegidos.add(i - 1); elegidos.add(i);
      }
    }
    if (min >= 0) { elegidos.add(min); elegidos.add(max); }
  }
  return [...elegidos].sort((a,b) => a-b).map(i => puntos[i]);
}
