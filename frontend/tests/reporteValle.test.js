import test from 'node:test';
import assert from 'node:assert/strict';
import { readSheet } from 'read-excel-file/node';
import { crearReporteValle, csvReporteValle, aniosReporte } from '../src/utils/reporteValle.js';
import { generarExcelValle } from '../src/utils/exportarExcelValle.js';
const datos = {anio:2001,mes:2,sondasActivas:2,sondasConDatos:1,lecturas:2,profundidadMediaM:-2.35,sondas:[
  {idSonda:'=1+1',cuadrante:'QA',lecturas:2,promedioM:-2.35,minimoM:-4,maximoM:-.7},
  {idSonda:'SIN',cuadrante:'QA',lecturas:0,promedioM:null,minimoM:null,maximoM:null}]};
test('calendario alineado con API',()=>{
  assert.deepEqual(aniosReporte(new Date(2001,0,1)),[2001,2000]);
  assert.equal(aniosReporte(new Date(2101,0,1))[0],2100);
});
test('consolidado conserva fuente, texto no ejecutable, signos y ausentes',async()=>{
  assert.throws(()=>crearReporteValle(datos,'Fuente sin confirmar'));
  const r=crearReporteValle(datos,'DATOS FICTICIOS DE DESARROLLO',new Date('2026-12-01T12:00:00Z'));
  const csv=csvReporteValle(r);
  assert.ok(csv.includes(r.fuente));
  assert.ok(csv.includes('"\'=1+1"'));
  assert.ok(csv.includes('-2.35'));
  const blob=await generarExcelValle(r);
  const bytes=Buffer.from(await blob.arrayBuffer());
  assert.equal((await readSheet(bytes,'Resumen'))[0][1],r.fuente);
  const filas=await readSheet(bytes,'Sondas');
  assert.equal(filas[1][0],'=1+1');
  assert.equal(filas[1][3],-2.35);
  assert.equal(filas[2][3] ?? null,null);
});
