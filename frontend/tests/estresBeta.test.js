import test from 'node:test';
import assert from 'node:assert/strict';
import { puntosVisuales } from '../src/utils/puntosVisuales.js';
import { resumenHistorico } from '../src/utils/monitoreoSonda.js';
import { crearCargaVigente } from '../src/utils/cargaVigente.js';
import { crearGuardiaExportacion } from '../src/utils/guardiaExportacion.js';

test('estrés: 30 históricos de 20 mil registros preservan extremos y huecos',()=>{
  const inicio=performance.now();
  for(let ronda=0;ronda<30;ronda++){
    const puntos=Array.from({length:20000},(_,i)=>({tiempo:i,profundidadM:i===1234?-100:i===17777?150:i>=8000&&i<=8030?null:Math.sin(i+ronda)}));
    const visual=puntosVisuales(puntos);
    assert.ok(visual.length<=2010);
    assert.equal(visual[0],puntos[0]); assert.equal(visual.at(-1),puntos.at(-1));
    for(const i of [1234,17777,7999,8000,8030,8031]) assert.ok(visual.includes(puntos[i]));
    assert.ok(visual.every((p,i)=>i===0||p.tiempo>visual[i-1].tiempo));
    const r=resumenHistorico(puntos);
    assert.equal(r.cantidad,19969); assert.equal(r.minimo,-100); assert.equal(r.maximo,150);
  }
  console.log('ESTRES_JS registros=600000 rondas=30 ms='+Math.round(performance.now()-inicio));
});

test('estrés: 500 consultas superpuestas y resolución inversa solo aceptan la última',async()=>{
  const pendientes=[], exitos=[], errores=[];let finales=0;
  const carga=crearCargaVigente({consultar:signal=>new Promise(resolve=>pendientes.push({resolve,signal})),
    alInicio(){},alExito:d=>exitos.push(d),alError:e=>errores.push(e),alFinal:()=>finales++});
  const tareas=Array.from({length:500},()=>carga.ejecutar());
  assert.equal(pendientes.filter(p=>p.signal.aborted).length,499);
  for(let i=499;i>=0;i--) pendientes[i].resolve(i);
  await Promise.all(tareas);
  assert.deepEqual(exitos,[499]); assert.equal(finales,1); assert.equal(errores.length,0);
  const ultima=carga.ejecutar(); carga.invalidar(); pendientes.at(-1).resolve(500);
  await ultima; assert.deepEqual(exitos,[499]); assert.equal(finales,1);
});

test('estrés: 1000 cambios de contexto invalidan exportaciones anteriores',()=>{
  const g=crearGuardiaExportacion();g.activar();
  for(let i=0;i<1000;i++){const t=g.ticket();g.invalidar();g.activar();assert.ok(!g.vigente(t));assert.ok(g.vigente(g.ticket()));}
  g.invalidar();assert.equal(g.activa(),false);
});
