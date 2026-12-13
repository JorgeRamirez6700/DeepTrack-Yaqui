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

  const handleLogout = async () => {
    try {
      await api.logout();
      epoca.current++;
      setUser(null);
      avisarCambioSesion();
    } catch (err) {
      window.alert(`No se pudo cerrar sesión: ${err.message}`);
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
