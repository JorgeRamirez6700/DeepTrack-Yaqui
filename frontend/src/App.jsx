import ModuloSeguro from './components/ModuloSeguro.jsx';
import { lazy, useEffect, useState } from 'react';
import LoginForm from './components/LoginForm.jsx';
const Dashboard = lazy(() => import('./components/Dashboard.jsx'));
import { api } from './services/api.js';

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    api.me().then((u) => {
      if (active) setUser(u);
    }).catch(() => {
      if (active) setUser(null);
    }).finally(() => {
      if (active) setChecking(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener('deeptrack:session-expired', onExpired);
    return () => window.removeEventListener('deeptrack:session-expired', onExpired);
  }, []);

  const handleLogout = async () => {
    try {
      await api.logout();
      setUser(null);
    } catch (err) {
      window.alert(`No se pudo cerrar sesión: ${err.message}`);
    }
  };

  if (checking) return <div className="login-screen"><main className="login-form-wrap">Verificando sesión…</main></div>;
  return user
    ? <ModuloSeguro fallback={<div className="app-loading" role="status">Preparando el panel de monitoreo…</div>}><Dashboard user={user} onLogout={handleLogout} /></ModuloSeguro>
    : <LoginForm onLogin={setUser} />;
}
