import test from 'node:test';
import assert from 'node:assert/strict';
import { calidadDatos } from '../src/utils/calidadDatos.js';
const base={estado:'ACTIVA',latitud:27,longitud:-109,ultimaLecturaFechaHora:'2026-01-01T12:00:00',profundidadActual:-2};
test('distingue ausencia, futuro y falta de criterio sin penalizar valores firmados',()=>{
  const r=calidadDatos([
    {...base,idSonda:'A',vigenciaLectura:'RECIENTE'},
    {...base,idSonda:'B',vigenciaLectura:'SIN_DATOS',ultimaLecturaFechaHora:null,profundidadActual:null},
    {...base,idSonda:'C',vigenciaLectura:'FECHA_FUTURA',profundidadActual:null},
    {...base,idSonda:'D',vigenciaLectura:'SIN_CRITERIO'},
    {...base,idSonda:'E',estado:'RETIRADA',vigenciaLectura:'ATRASADA',latitud:91}]);
  assert.equal(r.conteo.activas,4); assert.equal(r.conteo.sinMedicion,1);
  assert.equal(r.conteo.sinValor,1); assert.equal(r.conteo.futura,1);
  assert.equal(r.conteo.sinCriterio,1); assert.equal(r.conteo.atrasada,0);
  assert.equal(r.conteo.coordenadas,1); assert.equal(r.filas.length,4);
});
