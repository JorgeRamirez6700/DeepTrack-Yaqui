import test from 'node:test';
import assert from 'node:assert/strict';
import { CLAVE_SESION, esCambioSesion, avisarCambioSesion } from '../src/utils/sesionPestanas.js';

test('señal no almacena usuario ni credenciales',()=>{
  const datos=new Map();
  assert.equal(avisarCambioSesion({setItem:(k,v)=>datos.set(k,v)},'evento-1'),true);
  assert.deepEqual([...datos],[[CLAVE_SESION,'evento-1']]);
});
test('solo cambio de sesión invalida panel',()=>{
  assert.equal(esCambioSesion({key:CLAVE_SESION,newValue:'evento-2'}),true);
  assert.equal(esCambioSesion({key:'tema',newValue:'dark'}),false);
  assert.equal(esCambioSesion({key:CLAVE_SESION,newValue:null}),false);
});
test('almacenamiento bloqueado no impide login ni logout',()=>{
  assert.equal(avisarCambioSesion({setItem(){throw Error('bloqueado')}},'evento-3'),false);
});
