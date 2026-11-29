import { useEffect, useState } from 'react';
import { api } from '../services/api.js';

const ACCIONES={LOGIN_OK:'Inicio de sesión',LOGIN_FALLIDO:'Acceso rechazado',LOGOUT:'Cierre de sesión',USUARIO_ALTA:'Alta de usuario',USUARIO_EDICION:'Edición de usuario',SONDA_ALTA:'Alta de sonda',SONDA_EDICION:'Edición de sonda',SONDA_RETIRO:'Retiro de sonda',PASSWORD_CAMBIO:'Cambio de contraseña'};

export default function AuditoriaPanel(){
  const [filtro,setFiltro]=useState('');
  const [pagina,setPagina]=useState(0);
  const [revision,setRevision]=useState(0);
  const [resultado,setResultado]=useState(null);
  const vigente=resultado?.filtro===filtro&&resultado?.pagina===pagina&&resultado?.revision===revision;
  const datos=vigente?resultado.datos:null;
  const error=vigente?resultado.error:null;
  useEffect(()=>{
    let activo=true;
    api.auditoria(pagina,filtro).then(datos=>{
      if(activo)setResultado({filtro,pagina,revision,datos,error:''});
    }).catch(e=>{
      if(activo)setResultado({filtro,pagina,revision,datos:null,error:e.message});
    });
    return()=>{activo=false;};
  },[filtro,pagina,revision]);
  return <section className="users-panel" aria-label="Registro de auditoría">
    <div className="report-header"><div><h2>Registro de actividad</h2><p>Accesos y modificaciones registradas por el servidor. Solo lectura.</p></div></div>
    <div className="users-toolbar">
      <label>Acción <select aria-label="Filtrar actividad" value={filtro} onChange={e=>{setPagina(0);setFiltro(e.target.value);}}>
        <option value="">Todas</option>{Object.entries(ACCIONES).map(([k,v])=><option value={k} key={k}>{v}</option>)}
      </select></label>
      <button className="btn-small" onClick={()=>setRevision(n=>n+1)}>Actualizar bitácora</button>
    </div>
    {!vigente&&<p role="status">Cargando actividad…</p>}
    {error&&<p role="alert" className="error-msg">{error}</p>}
    {datos&&<>
      <p className="users-note">{datos.total} eventos · Hora local del navegador (registro UTC)</p>
      <div className="report-table-wrap"><table className="report-table">
        <thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Objeto</th><th>Detalle</th></tr></thead>
        <tbody>{datos.eventos.map(e=><tr key={e.id}><td>{new Date(e.fechaUtc).toLocaleString('es-MX')}</td><td>{e.actor}</td><td>{ACCIONES[e.accion]??e.accion}</td><td>{e.objeto||'—'}</td><td>{e.detalle}</td></tr>)}</tbody>
      </table></div>
      {!datos.eventos.length&&<p>No hay registros para este filtro.</p>}
      <div className="audit-pagination"><button className="btn-small" disabled={pagina===0} onClick={()=>setPagina(p=>p-1)}>Anterior</button><span>Página {pagina+1} de {Math.max(1,datos.paginas)}</span><button className="btn-small" disabled={pagina+1>=datos.paginas} onClick={()=>setPagina(p=>p+1)}>Siguiente</button></div>
    </>}
    <p className="users-note">La bitácora no contiene contraseñas, tokens, IP ni cuerpos de solicitudes. Los registros previos a su implementación no se reconstruyen.</p>
  </section>;
}
