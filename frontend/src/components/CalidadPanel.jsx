import { useMemo, useState } from 'react';
import { calidadDatos } from '../utils/calidadDatos.js';
import { fechaRegistrada, metros } from '../utils/monitoreoSonda.js';

export default function CalidadPanel({sondas,cargando,error,ultimaConsulta,fuente,onTrend}) {
  const {conteo,filas}=useMemo(()=>calidadDatos(sondas),[sondas]);
  const [pagina,setPagina]=useState(0);
  const tam=50, ultima=Math.max(0,Math.ceil(filas.length/tam)-1), actual=Math.min(pagina,ultima);
  const indicadores=[['Sondas activas',conteo.activas],['Sin mediciones',conteo.sinMedicion],['Sin valor válido',conteo.sinValor],['Fecha futura',conteo.futura],['Lectura atrasada',conteo.atrasada],['Vigencia sin criterio',conteo.sinCriterio],['Fecha ausente',conteo.sinFecha],['Coordenadas inválidas',conteo.coordenadas]];
  return <section className="valle-reports" aria-label="Calidad de datos">
    <div className="report-header"><div><h2>Calidad de datos</h2><p>{fuente} · Última consulta: {ultimaConsulta?.toLocaleString('es-MX') ?? 'Sin consulta'}</p></div></div>
    <p className="valle-nota">Revisión de la última medición disponible, no del histórico completo. Los motivos pueden coincidir; no equivalen a fallos de conectividad ni alertas hidrológicas.</p>
    {cargando && <p role="status">Actualizando información…</p>}
    {error && <p className="error-msg" role="alert">Consulta fallida. Se muestran datos anteriores si están disponibles.</p>}
    {ultimaConsulta && <>
      <div className="alert-criteria-grid">{indicadores.map(([titulo,n])=><div key={titulo}><small>{titulo}</small><strong>{n}</strong></div>)}</div>
      <h3>Sondas que requieren revisión ({filas.length})</h3>
      {!filas.length && <p>No se detectaron incidencias con los criterios disponibles.</p>}
      {filas.length>0 && <>
        <div className="report-table-wrap" role="region" aria-label="Incidencias técnicas" tabIndex={0}><table className="report-table"><thead><tr><th>Sonda</th><th>Lectura</th><th>Fecha registrada</th><th>Motivos</th><th>Acción</th></tr></thead><tbody>
          {filas.slice(actual*tam,(actual+1)*tam).map(({sonda:s,motivos})=><tr key={s.idSonda}><td>{s.idSonda}</td><td>{metros(s.profundidadActual)}</td><td>{fechaRegistrada(s.ultimaLecturaFechaHora)}</td><td>{motivos.join(' · ')}</td><td><button className="btn-small" onClick={()=>onTrend(s)}>Ver tendencia</button></td></tr>)}
        </tbody></table></div>
        <div className="alert-section-head"><button className="btn-small" disabled={actual===0} onClick={()=>setPagina(actual-1)}>Anterior</button><span>Página {actual+1} de {ultima+1}</span><button className="btn-small" disabled={actual===ultima} onClick={()=>setPagina(actual+1)}>Siguiente</button></div>
      </>}
    </>}
  </section>;
}
