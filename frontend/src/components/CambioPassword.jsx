import { useState } from 'react';
import { api } from '../services/api.js';
import { avisarCambioSesion } from '../utils/sesionPestanas.js';

export default function CambioPassword(){
  const [actual,setActual]=useState('');
  const [nueva,setNueva]=useState('');
  const [confirmar,setConfirmar]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  async function guardar(e){
    e.preventDefault();
    if(busy)return;
    if(nueva!==confirmar){setError('Las contraseñas nuevas no coinciden.');return;}
    setBusy(true);setError('');
    try {
      await api.cambiarPassword(actual,nueva);
      setActual('');setNueva('');setConfirmar('');
      avisarCambioSesion();
      window.dispatchEvent(new Event('deeptrack:session-expired'));
    } catch(e){setError(e.message);setBusy(false);}
  }
  return <section className="settings-card security-settings">
    <h2>Seguridad de la cuenta</h2>
    <p>Utiliza una frase de acceso única de al menos 15 caracteres. Cambiarla cierra esta sesión e invalida las demás en su próxima petición.</p>
    <form onSubmit={guardar}>
      <div className="field"><label htmlFor="pass-actual">Contraseña actual</label><input id="pass-actual" type="password" autoComplete="current-password" required maxLength={128} value={actual} onChange={e=>setActual(e.target.value)} disabled={busy}/></div>
      <div className="field"><label htmlFor="pass-nueva">Nueva contraseña</label><input id="pass-nueva" type="password" autoComplete="new-password" minLength={15} maxLength={128} required value={nueva} onChange={e=>setNueva(e.target.value)} disabled={busy}/></div>
      <div className="field"><label htmlFor="pass-confirmar">Confirmar nueva contraseña</label><input id="pass-confirmar" type="password" autoComplete="new-password" minLength={15} maxLength={128} required value={confirmar} onChange={e=>setConfirmar(e.target.value)} disabled={busy}/></div>
      {error&&<p role="alert" className="error-msg">{error}</p>}
      <button className="btn-primary" disabled={busy}>{busy?'Actualizando…':'Cambiar contraseña'}</button>
    </form>
  </section>;
}
