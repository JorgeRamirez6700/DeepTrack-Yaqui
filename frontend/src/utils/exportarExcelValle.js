import writeExcelFile from 'write-excel-file/universal';
import { filasResumen, filasSondas } from './reporteValle.js';

const celda = v => v == null ? null : typeof v === 'number' ? {value:v,type:Number} : {value:String(v),type:String};
const encabezado = v => ({...celda(v),fontWeight:'bold',backgroundColor:'#1B4552',textColor:'#FFFFFF'});
function hoja(sheet, widths, filas) {
  return {sheet,columns:widths.map(width=>({width})),stickyRowsCount:1,data:filas.map((fila,i)=>fila.map(i===0?encabezado:celda))};
}
export function generarExcelValle(r) {
  return writeExcelFile([hoja('Resumen',[34,100],filasResumen(r)),hoja('Sondas',[24,18,15,18,18,18],filasSondas(r))],{fontFamily:'Calibri',fontSize:11}).toBlob();
}
