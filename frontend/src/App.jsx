import ModuloSeguro from './components/ModuloSeguro.jsx';
import { lazy, useEffect, useRef, useState } from 'react';
import LoginForm from './components/LoginForm.jsx';
const Dashboard = lazy(() => import('./components/Dashboard.jsx'));
import { api } from './services/api.js';
import { esCambioSesion, avisarCambioSesion } from './utils/sesionPestanas.js';

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const epoca = useRef(0);

  useEffect(() => {
    let active = true;
    const ticket = epoca.current;
    api.me().then((u) => {
      if (active && ticket === epoca.current) setUser(u);
    }).catch(() => {
      if (active && ticket === epoca.current) setUser(null);
    }).finally(() => {
      if (active && ticket === epoca.current) setChecking(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const onExpired = () => {
      epoca.current++;
      setUser(null);
      setChecking(false);
    };
    const onStorage = e => { if (esCambioSesion(e)) onExpired(); };
    window.addEventListener('deeptrack:session-expired', onExpired);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('deeptrack:session-expired', onExpired);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // Revalida al volver a una pestaña, incluso si no recibió el evento storage.
  useEffect(() => {
    if (!user) return;
    let consulta;
    const comprobar = async () => {
      if (document.visibilityState !== 'visible' || consulta) return;
      const controlador = new AbortController();
      consulta = controlador;
      const ticket = epoca.current;
      try {
        const cuenta = await api.me(controlador.signal);
        if (!controlador.signal.aborted && ticket === epoca.current
            && (cuenta.usuario !== user.usuario || cuenta.rol !== user.rol)) {
          window.dispatchEvent(new Event('deeptrack:session-expired'));
        }
      } catch (err) {
        if (!controlador.signal.aborted && ticket === epoca.current && err.status === 401)
          window.dispatchEvent(new Event('deeptrack:session-expired'));
      } finally { consulta = undefined; }
    };
    window.addEventListener('focus', comprobar);
    document.addEventListener('visibilitychange', comprobar);
    return () => {
      consulta?.abort();
      window.removeEventListener('focus', comprobar);
      document.removeEventListener('visibilitychange', comprobar);
    };
  }, [user]);

  const handleLogout = async () => {
    try {
      await api.logout();
      epoca.current++;
      setUser(null);
      avisarCambioSesion();
    } catch (err) {
      if (err.status === 401) {
        epoca.current++;
        setUser(null);
        avisarCambioSesion();
      } else window.alert(`No se pudo cerrar sesión: ${err.message}`);
    }
  };

  const handleLogin = u => {
    epoca.current++;
    setUser(u);
    setChecking(false);
    avisarCambioSesion();
  };

  if (checking) return <div className="login-screen"><main className="login-form-wrap">Verificando sesión…</main></div>;
  return user
    ? <ModuloSeguro fallback={<div className="app-loading" role="status">Preparando el panel de monitoreo…</div>}><Dashboard key={user.usuario + ':' + user.rol} user={user} onLogout={handleLogout} /></ModuloSeguro>
    : <LoginForm onLogin={handleLogin} />;
}
