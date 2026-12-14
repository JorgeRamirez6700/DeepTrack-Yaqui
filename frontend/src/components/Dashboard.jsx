import ModuloSeguro from './ModuloSeguro.jsx';
import { lazy, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../services/api.js';
import { condicionSonda, filtrarSondas } from '../utils/filtrarSondas.js';
import { crearCargaVigente } from '../utils/cargaVigente.js';
const MapView = lazy(() => import('./MapView.jsx'));
import SondaPanel from './SondaPanel.jsx';
import SondaForm from './SondaForm.jsx';
import { permiteActualizacion } from '../utils/actualizacionSondas.js';
const TrendModal = lazy(() => import('./TrendModal.jsx'));
import ValleSummary from './ValleSummary.jsx';
const ValleReports = lazy(() => import('./ValleReports.jsx'));
const AnalisisAvanzado = lazy(() => import('./AnalisisAvanzado.jsx'));
const UsuariosPanel = lazy(() => import('./UsuariosPanel.jsx'));
const AuditoriaPanel = lazy(() => import('./AuditoriaPanel.jsx'));
import CambioPassword from './CambioPassword.jsx';
import { ThemeSelector } from './ThemeProvider.jsx';
import { useDialog } from './useDialog.js';

const SaludPanel = lazy(() => import('./SaludPanel.jsx'));
const CalidadPanel = lazy(() => import('./CalidadPanel.jsx'));
const AlertasPanel = lazy(() => import('./AlertasPanel.jsx'));
const PAGES = [
  { id: 'inicio', icon: '◫', title: 'Inicio', subtitle: 'Vista general del monitoreo' },
  { id: 'mapa', icon: '⌖', title: 'Mapa de pozos', subtitle: 'Ubicación y estado de las sondas' },
  { id: 'estadisticas', icon: '▥', title: 'Estadísticas', subtitle: 'Indicadores y evolución del valle' },
  { id: 'alertas', icon: '!', title: 'Alertas', subtitle: 'Condiciones y vigencia de mediciones' },
  { id: 'calidad', icon: '✓', title: 'Calidad de datos', subtitle: 'Revisión técnica de las últimas mediciones' },
  { id: 'reportes', icon: '▤', title: 'Reportes', subtitle: 'Informes mensuales y exportación' },
  { id: 'configuracion', icon: '⚙', title: 'Configuración', subtitle: 'Preferencias de visualización' },
];

export default function Dashboard({ user, onLogout }) {
  const [capacidades, setCapacidades] = useState(null);
  const [errorCapacidades, setErrorCapacidades] = useState(false);
  const [reintentoCapacidades, setReintentoCapacidades] = useState(0);
  useEffect(() => {
    let activo = true;
    setErrorCapacidades(false);
    api.capacidades().then(c => { if (activo) setCapacidades(c); })
      .catch(() => { if (activo) { setCapacidades(null); setErrorCapacidades(true); } });
    return () => { activo = false; };
  }, [user.usuario, user.rol, reintentoCapacidades]);
  const fuenteReporte = capacidades ? (capacidades.laboratorio ? 'DATOS SINTÉTICOS DE LABORATORIO' : capacidades.institucional ? 'Datos institucionales' : 'DATOS FICTICIOS DE DESARROLLO') : 'Fuente sin confirmar';
  const fuente = capacidades ? (capacidades.laboratorio ? 'Laboratorio SQL Server' : capacidades.institucional ? 'Datos institucionales' : 'Datos de desarrollo') : 'Fuente sin confirmar';
  const canManage = capacidades?.escrituraSondas === true && ['ADMINISTRADOR', 'ANALISTA'].includes(user.rol);
  const pages = PAGES.concat(user.rol === 'ADMINISTRADOR' ? [{ id:'usuarios', icon:'♙', title:'Usuarios', subtitle:'Administración de cuentas y permisos' }, { id:'auditoria', icon:'▤', title:'Auditoría', subtitle:'Trazabilidad de accesos y cambios' }, { id:'salud', icon:'+', title:'Salud del sistema', subtitle:'Disponibilidad del servicio y base de datos' }] : []);
  const [page, setPage] = useState(() => pages.some(p => p.id === location.hash.slice(1)) ? location.hash.slice(1) : 'inicio');
  const mainRef = useRef(null);
  const menuRef = useRef(null);
  const sidebarRef = useRef(null);
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('deeptrack-sidebar-collapsed') === 'true'; }
    catch { return false; }
  });
  const [mobileMenu, setMobileMenu] = useState(false);
  useDialog(sidebarRef, () => setMobileMenu(false), mobileMenu);
  const retiroEnCurso = useRef(false);
  const [retirando, setRetirando] = useState(false);
  const [sondas, setSondas] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [autoActualizar, setAutoActualizar] = useState(false);
  const [revision, setRevision] = useState(0);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [formState, setFormState] = useState(null);
  const [trendSonda, setTrendSonda] = useState(null);
  const [notice, setNotice] = useState(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [vigenciaFilter, setVigenciaFilter] = useState('all');
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(null), 4500); return () => clearTimeout(timer); }, [notice]);

  const carga = useMemo(() => crearCargaVigente({
    consultar: api.listarSondas,
    alInicio: () => setLoading(true),
    alExito: datos => {
      setSondas(datos);
      setLoadError('');
      setLastUpdate(new Date());
      setRevision(n => n + 1);
    },
    alError: err => setLoadError(err.message),
    alFinal: () => setLoading(false),
  }), []);
  const cargar = carga.ejecutar;

  useEffect(() => {
    cargar();
    return carga.invalidar;
  }, [carga, cargar]);
  useEffect(() => {
    try { localStorage.setItem('deeptrack-sidebar-collapsed', String(collapsed)); }
    catch { /* almacenamiento no disponible */ }
  }, [collapsed]);

  useEffect(() => {
    const onHash = () => {
      const target = location.hash.slice(1);
      setPage(pages.some(p => p.id === target) ? target : 'inicio');
      setMobileMenu(false);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [user.rol]);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 820px)');
    const cambio = () => { if (!media.matches) setMobileMenu(false); };
    media.addEventListener('change', cambio);
    return () => media.removeEventListener('change', cambio);
  }, []);

  const elegirPagina = (target) => {
    if (location.hash !== '#' + target) location.hash = target;
    setPage(target);
    setMobileMenu(false);
    requestAnimationFrame(() => mainRef.current?.focus());
  };

  const handleSave = async (data, editingId, revisionEdicion) => {
    if (editingId) {
      if (!revisionEdicion) throw new Error('Actualiza los datos antes de editar esta sonda.');
      await api.actualizarSonda(editingId, data, revisionEdicion);
    }
    else await api.crearSonda(data);
    setFormState(null);
    setNotice({ text: 'Sonda guardada correctamente', error: false });
    await cargar();
  };

  const handleDelete = async (id, revisionEdicion) => {
    if (retiroEnCurso.current) return false;
    if (!window.confirm(`¿Retirar la sonda ${id}? Su información y sus lecturas históricas se conservarán. Podrás reactivarla desde Editar.`)) return false;
    retiroEnCurso.current = true;
    setRetirando(true);
    try {
      if (!revisionEdicion) throw new Error('Actualiza los datos antes de retirar esta sonda.');
      await api.eliminarSonda(id, revisionEdicion);
      setFormState(null);
      setNotice({ text: 'Sonda retirada. Su historial permanece disponible.', error: false });
      await cargar();
      return true;
    } catch (err) {
      setNotice({ text: err.message, error: true });
      return false;
    } finally {
      retiroEnCurso.current = false;
      setRetirando(false);
    }
  };

  useEffect(() => {
    if (!autoActualizar) return;
    const timer = setInterval(() => {
      if (permiteActualizacion({pagina:page, visible:document.visibilityState === 'visible',
        cargando:loading, modal:Boolean(formState || trendSonda), retirando})) cargar();
    }, 60000);
    return () => clearInterval(timer);
  }, [autoActualizar, page, loading, formState, trendSonda, retirando, cargar]);

  const activa = pages.find((item) => item.id === page) || pages[0];
  const { activas, alertas, atrasadas, advertencias } = useMemo(() => {
    let activas = 0;
    let alertas = 0;
    let advertencias = 0;
    let atrasadas = 0;
    for (const sonda of sondas) {
      if (sonda.estado === 'ACTIVA') {
        activas++;
        if (sonda.vigenciaLectura === 'ATRASADA') atrasadas++;
      }
      if (condicionSonda(sonda) === 'alert') alertas++;
      if (condicionSonda(sonda) === 'warning') advertencias++;
    }
    return { activas, alertas, atrasadas, advertencias };
  }, [sondas]);
  const visible = useMemo(() => filtrarSondas(sondas, query, filter, stateFilter, vigenciaFilter), [sondas, query, filter, stateFilter, vigenciaFilter]);
  const mapaPanel = (
    <div className="dash-body">
      <ModuloSeguro fallback={<div className="map-wrap app-loading" role="status">Cargando mapa…</div>}>
        <MapView sondas={visible} onSelect={setTrendSonda} />
      </ModuloSeguro>
      <SondaPanel
        canManage={canManage}
        retirando={retirando}
        sondas={visible}
        total={sondas.length} query={query} onQuery={setQuery}
        filter={filter} onFilter={setFilter} stateFilter={stateFilter} onStateFilter={setStateFilter}
        vigenciaFilter={vigenciaFilter} onVigenciaFilter={setVigenciaFilter}
        onNew={() => setFormState({ sonda: null })}
        onEdit={(s) => setFormState({ sonda: s })}
        onDelete={handleDelete}
        onTrend={setTrendSonda}
      />
    </div>
  );

  return (
    <div className={`app-shell${collapsed ? ' shell-collapsed' : ''}`}>
      {mobileMenu && (
        <div className="sidebar-backdrop" aria-hidden="true" onClick={() => setMobileMenu(false)} />
      )}
      <a className="skip-link" href="#main-content" onClick={e => { e.preventDefault(); mainRef.current?.focus(); }}>Ir al contenido</a>
      <aside ref={sidebarRef} id="app-navigation" className={`app-sidebar${mobileMenu ? ' mobile-open' : ''}`} role={mobileMenu ? 'dialog' : undefined} aria-modal={mobileMenu ? true : undefined} tabIndex={-1} aria-label="Navegación principal">
        <div className="sidebar-brand">
          <span className="brand-symbol" aria-hidden="true">≈</span>
          <span className="brand-label"><strong>DeepTrack</strong><small>VALLE DEL YAQUI · 1.0</small></span>
          {mobileMenu && <button type="button" className="mobile-nav-close btn-small" aria-label="Cerrar navegación" onClick={() => setMobileMenu(false)}>×</button>}
          <button type="button" className="sidebar-collapse" onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expandir barra lateral' : 'Plegar barra lateral'}
            title={collapsed ? 'Expandir' : 'Plegar'}>{collapsed ? '›' : '‹'}</button>
        </div>
        <nav className="sidebar-nav" aria-label="Secciones">
          <span className="nav-heading">PLATAFORMA</span>
          {pages.map((item) => (
            <button key={item.id} type="button" title={item.title} aria-label={item.title}
              className={`nav-item${page === item.id ? ' selected' : ''}`}
              aria-current={page === item.id ? 'page' : undefined}
              onClick={() => elegirPagina(item.id)}>
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              <span className="nav-label">{item.title}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-user"><span className="avatar" aria-hidden="true">
            {(user.nombreCompleto || user.usuario || 'U').slice(0, 1).toUpperCase()}</span>
            <span className="sidebar-user-info"><strong>{user.nombreCompleto || user.usuario}</strong><small>{user.rol}</small></span>
          </div>
          <button type="button" className="nav-item sidebar-logout" onClick={onLogout}
            title="Cerrar sesión" aria-label="Cerrar sesión"><span className="nav-icon" aria-hidden="true">↪</span><span className="nav-label">Cerrar sesión</span></button>
        </div>
      </aside>

      <div className="app-content">
        <header className="app-topbar">
          <button ref={menuRef} className="mobile-menu-toggle" type="button" aria-label="Abrir navegación"
            aria-expanded={mobileMenu} aria-controls="app-navigation" onClick={() => setMobileMenu(true)}>☰</button>
          <div className="topbar-location"><span>MONITOREO HÍDRICO</span><strong>{activa.title}</strong></div>
          <div className="topbar-actions">
            <span className="live-indicator"><i aria-hidden="true" /> {fuente}</span>
            <ThemeSelector compact />
            <span className="topbar-avatar" title={user.nombreCompleto || user.usuario} aria-hidden="true">
              {(user.nombreCompleto || user.usuario || 'U').slice(0, 1).toUpperCase()}
            </span>
          </div>
        </header>

        <main ref={mainRef} tabIndex={-1} className="app-main" id="main-content">
          <div className="page-heading" key={page}>
            <div><span className="eyebrow">DEEPTRACK YAQUI</span>
              <h1>{activa.title}</h1><p>{activa.subtitle}</p></div>
            {page === 'mapa' && canManage && (
              <button type="button" className="btn-primary page-action" disabled={retirando}
                onClick={() => setFormState({ sonda: null })}>＋ Nueva sonda</button>
            )}
          </div>

          {!['configuracion','usuarios','auditoria','salud'].includes(page) && <div className="refresh-row"><span role="status">{loading ? 'Actualizando sondas…' : lastUpdate ? `Sondas: última consulta ${lastUpdate.toLocaleTimeString('es-MX')}${loadError ? ' (datos anteriores)' : ''}` : 'Sin datos cargados'}</span><button type="button" className="btn-small" disabled={loading} onClick={cargar}>↻ Actualizar datos</button><label className="users-note"><input type="checkbox" checked={autoActualizar} onChange={e => setAutoActualizar(e.target.checked)} /> Actualización automática (1 min, inicio, mapa, calidad y alertas)</label></div>}
          {errorCapacidades && <div className="error-msg banner" role="alert">No se pudo verificar la fuente de datos. Las modificaciones y exportaciones quedan deshabilitadas. <button className="btn-small" onClick={() => setReintentoCapacidades(n=>n+1)}>Reintentar configuración</button></div>}
          {loadError && <div className="error-msg banner" role="alert">
            No se pudieron cargar las sondas: {loadError}. ¿Está funcionando el backend?
            <button type="button" className="btn-small" disabled={loading} onClick={cargar}>Reintentar</button>
          </div>}

          {page === 'inicio' && (
            <>
              <div className="overview-cards monitor-overview">
                <div className="overview-card"><span>Sondas registradas</span><strong>{lastUpdate ? sondas.length : '—'}</strong><small>Dispositivos en el sistema</small></div>
                <div className="overview-card"><span>Sondas activas</span><strong>{lastUpdate ? activas : '—'}</strong><small>Disponibles para monitoreo</small></div>
                <div className="overview-card"><span>Alertas de profundidad</span><strong>{lastUpdate && capacidades?.alertaHabilitada ? alertas : '—'}</strong><small>{capacidades?.alertaHabilitada ? `${advertencias} advertencias · criterios configurados` : 'Evaluación no habilitada'}</small></div>
                <div className="overview-card"><span>Lecturas atrasadas</span><strong>{lastUpdate ? atrasadas : '—'}</strong><small>Sondas activas · vigencia al consultar</small></div>
              </div>
              <ValleSummary revision={revision} fuente={fuente} />
              <div className="section-heading"><h2>Mapa y sondas</h2>
                <button className="btn-small" type="button" onClick={() => elegirPagina('mapa')}>Abrir mapa completo ›</button>
              </div>
              {mapaPanel}
            </>
          )}

          {capacidades?.institucional && <p className="users-note" role="status">{capacidades.laboratorio ? 'Laboratorio SQL Server · Datos sintéticos' : 'Modo institucional'} · Telemetría de solo lectura{!capacidades.alertaHabilitada ? ' · Alertas sin criterio habilitado' : ''}</p>}
          {page === 'mapa' && mapaPanel}
          {page === 'calidad' && <ModuloSeguro fallback={<div role="status">Cargando calidad de datos…</div>}><CalidadPanel sondas={sondas} cargando={loading} error={loadError} ultimaConsulta={lastUpdate} fuente={fuente} onTrend={setTrendSonda} /></ModuloSeguro>}
          {page === 'alertas' && <ModuloSeguro fallback={<div className="app-loading" role="status">Cargando alertas…</div>}><AlertasPanel sondas={sondas} revision={revision} cargando={loading} onTrend={setTrendSonda} /></ModuloSeguro>}

          {page === 'estadisticas' && (
            <>
              <ValleSummary revision={revision} fuente={fuente} />
              <ModuloSeguro fallback={<div className="app-loading" role="status">Cargando estadísticas…</div>}><ValleReports mode="trend" revision={revision} laboratorio={capacidades?.laboratorio} fuente={fuenteReporte} usuario={user.usuario} fuenteConfirmada={capacidades !== null} /></ModuloSeguro>
              <ModuloSeguro fallback={<div className="app-loading" role="status">Cargando análisis…</div>}>
                <AnalisisAvanzado sondas={sondas} revision={revision} />
              </ModuloSeguro>
            </>
          )}

          {page === 'reportes' && <ModuloSeguro fallback={<div className="app-loading" role="status">Preparando reportes…</div>}><ValleReports mode="report" revision={revision} laboratorio={capacidades?.laboratorio} fuente={fuenteReporte} usuario={user.usuario} fuenteConfirmada={capacidades !== null} /></ModuloSeguro>}

          {page === 'usuarios' && user.rol === 'ADMINISTRADOR' && <ModuloSeguro fallback={<div className="app-loading" role="status">Cargando usuarios…</div>}><UsuariosPanel currentUser={user.usuario} /></ModuloSeguro>}
          {page === 'auditoria' && user.rol === 'ADMINISTRADOR' && <ModuloSeguro fallback={<div className="app-loading" role="status">Cargando auditoría…</div>}><AuditoriaPanel /></ModuloSeguro>}
          {page === 'salud' && user.rol === 'ADMINISTRADOR' && <ModuloSeguro fallback={<p role="status">Cargando salud…</p>}><SaludPanel /></ModuloSeguro>}
          {page === 'configuracion' && (<>
            <CambioPassword />
            <section className="settings-card">
              <div className="settings-icon" aria-hidden="true">◐</div>
              <div><h2>Personalizar apariencia</h2>
                <p>Selecciona cómo deseas visualizar DeepTrack. El modo oscuro utiliza grises azulados suaves.</p></div>
              <ThemeSelector />
              <div className="settings-note">La apariencia y el estado de la barra lateral se guardan en este navegador. Estas opciones no cambian los permisos ni los datos del servidor.</div>
            </section>
          </>)}
        </main>
      </div>

      {notice && <div className={`monitor-toast${notice.error ? ' toast-error' : ''}`} role={notice.error ? 'alert' : 'status'}>{notice.text}<button type="button" aria-label="Cerrar aviso" onClick={() => setNotice(null)}>×</button></div>}
      {formState && <SondaForm
        sonda={formState.sonda} onSave={handleSave} onDelete={handleDelete}
        onClose={() => setFormState(null)} />}
      {trendSonda && <ModuloSeguro fallback={<div className="app-loading" role="status">Cargando histórico de la sonda…</div>}><TrendModal sonda={sondas.find(s => s.idSonda === trendSonda.idSonda) ?? trendSonda} revision={revision} laboratorio={capacidades?.laboratorio} fuente={fuenteReporte} usuario={user.usuario} fuenteConfirmada={capacidades !== null} onClose={() => setTrendSonda(null)} /></ModuloSeguro>}
    </div>
  );
}
