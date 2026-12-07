import test from 'node:test';
import assert from 'node:assert/strict';
import { conPlazo } from '../src/services/plazoConsulta.js';
const esperarAbort=signal=>new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}));
test('consulta normal conserva resultado y plazo libera temporizador',async()=>{
  assert.equal(await conPlazo(async()=>42,undefined,1000),42);
});
test('consulta estancada recibe error de plazo',async()=>{
  await assert.rejects(conPlazo(esperarAbort,undefined,10),e=>e.code==='TIEMPO_AGOTADO');
});
test('cancelacion externa no se interpreta como timeout',async()=>{
  const c=new AbortController(); const p=conPlazo(esperarAbort,c.signal,1000);c.abort();
  await assert.rejects(p,e=>e.name==='AbortError' && !e.code?.includes?.('TIEMPO_AGOTADO'));
});
test('una señal cancelada no inicia operacion',async()=>{
  const c=new AbortController();c.abort();let inicio=false;
  await assert.rejects(conPlazo(()=>{inicio=true},c.signal,1000));
  assert.equal(inicio,false);
});
