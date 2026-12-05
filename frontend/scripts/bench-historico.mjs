import { performance } from 'node:perf_hooks';
import { puntosVisuales } from '../src/utils/puntosVisuales.js';
import { resumenHistorico } from '../src/utils/monitoreoSonda.js';

const mediana = xs => [...xs].sort((a,b)=>a-b)[Math.floor(xs.length/2)];
const mib = n => Math.round(n / 1048576 * 100) / 100;
for (const cantidad of [1000, 10000, 20000]) {
  const datos = Array.from({length:cantidad}, (_,i)=>({tiempo:i,profundidadM:Math.sin(i)}));
  for(let i=0;i<10;i++) puntosVisuales(datos);
  global.gc?.();
  const antes=process.memoryUsage();
  const tiempos=[];
  let visuales;
  for(let i=0;i<30;i++){
    const inicio=performance.now();
    visuales=puntosVisuales(datos);
    tiempos.push(performance.now()-inicio);
  }
  global.gc?.();
  const despues=process.memoryUsage();
  console.log(JSON.stringify({registros:cantidad,puntosVisuales:visuales.length,
    lecturasValidas:resumenHistorico(datos).cantidad,medianaMs:Math.round(mediana(tiempos)*1000)/1000,
    heapAntesMiB:mib(antes.heapUsed),heapDespuesMiB:mib(despues.heapUsed),
    rssAntesMiB:mib(antes.rss),rssDespuesMiB:mib(despues.rss)}));
}
console.log('Microbenchmark Node; no mide renderizado, RAM del navegador ni JVM.');
