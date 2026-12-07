import { useEffect, useState } from 'react';
import { api } from '../services/api.js';

export default function SaludPanel() {
  const [revision,setRevision]=useState(0);
  const [resultado,setResultado]=useState(null);
  const actual=resultado?.revision===revision?resultado:null;
  useEffect(()=>{
    const control=new AbortController();
    const inicio=performance.now();
    api.salud(control.signal).then(d=>{
      if(!control.signal.aborted) setResultado({revision,ok:d.estado==='OK',ms:Math.round(performance.now()-inicio),fecha:new Date()});
    }).catch(e=>{
      if(!control.signal.aborted) setResultado({revision,ok:false,error:e.message,fecha:new Date()});
    });
    return ()=>control.abort();
  },[revision]);
  return <section className="valle-reports" aria-label="Salud del sistema">
    <div className="report-header"><div><h2>Salud del sistema</h2><p>Comprobación administrativa de disponibilidad.</p></div><button className="btn-small" disabled={!actual} onClick={()=>setRevision(n=>n+1)}>Comprobar nuevamente</button></div>
    {!actual && <p role="status">Comprobando disponibilidad…</p>}
    {actual && <><div className="alert-criteria-grid"><div><small>Estado</small><strong>{actual.ok?'Disponible':'No disponible'}</strong></div><div><small>Tiempo de respuesta HTTP</small><strong>{actual.ms!=null?actual.ms+' ms':'—'}</strong></div><div><small>Comprobación</small><strong>{actual.fecha.toLocaleString('es-MX')}</strong></div></div>{actual.error && <p role="alert" className="error-msg">{actual.error}</p>}</>}
    <p className="valle-nota">Una comprobación correcta no certifica disponibilidad continua, permisos completos, rendimiento de todas las consultas ni calidad de la telemetría.</p>
  </section>;
}
