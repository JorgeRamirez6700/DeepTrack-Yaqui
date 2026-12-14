import { conPlazo } from './plazoConsulta.js';
// Cliente REST con sesión HttpOnly.
const BASE = import.meta.env.VITE_API_URL || '';

function request(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  if (!['GET', 'HEAD'].includes(method)) return ejecutar(path, options);
  return conPlazo(signal => ejecutar(path, {...options, signal}), options.signal, 20000);
}

async function ejecutar(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    // Obtiene CSRF antes de modificar datos.
    const csrfRes = await fetch(`${BASE}/api/auth/csrf`, { credentials: 'include' });
    if (!csrfRes.ok) {
      if (csrfRes.status === 401) window.dispatchEvent(new Event('deeptrack:session-expired'));
      throw new Error('No se pudo iniciar la sesión de seguridad.');
    }
    const csrf = await csrfRes.json();
    headers[csrf.headerName] = csrf.token;
  }
  const res = await fetch(`${BASE}/api${path}`, {
    ...options,
    method,
    credentials: 'include',
    headers,
  });
  options.signal?.throwIfAborted();
  if (!res.ok) {
    if (res.status === 401 && !['/auth/login', '/auth/me', '/auth/password'].includes(path)) {
      window.dispatchEvent(new Event('deeptrack:session-expired'));
    }
    let message = 'Ocurrió un error. Intenta de nuevo.';
    try {
      const body = await res.json();
      if (body.message) message = body.message;
    } catch {
      /* respuesta sin cuerpo JSON */
    }
    options.signal?.throwIfAborted();
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }
  const datos = res.status === 204 ? null : await res.json();
  options.signal?.throwIfAborted();
  return datos;
}

const rutaSonda = (id, revision) => '/sondas/' + encodeURIComponent(id)
  + (revision == null ? '' : '?' + new URLSearchParams({revision}));

export const api = {
  login: (usuario, password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ usuario, password }) }),
  me: signal => request('/auth/me', {signal}),
  salud: signal => request('/salud/lista', {signal}),
  logout: () => request('/auth/logout', { method: 'POST' }),
  criteriosAlertas: signal => request('/alertas/criterios', {signal}),
  historialAlertas: (id, signal) => request(`/alertas/${encodeURIComponent(id)}/historial`, {signal}),
  capacidades: () => request('/configuracion/capacidades'),
  listarSondas: signal => request('/sondas', {signal}),
  resumenValle: (periodo, signal) => request(`/estadisticas/resumen?periodo=${encodeURIComponent(periodo)}`, {signal}),
  tendenciaValle: (meses = 12, signal) => request(`/reportes/tendencia?meses=${meses}`, {signal}),
  reporteMensual: (anio, mes, signal) => request(`/reportes/mensual?anio=${anio}&mes=${mes}`, {signal}),
  crearSonda: (data) => request('/sondas', { method: 'POST', body: JSON.stringify(data) }),
  actualizarSonda: (id, data, revision) =>
    request(rutaSonda(id, revision), { method: 'PUT', body: JSON.stringify(data) }),
  eliminarSonda: (id, revision) => request(rutaSonda(id, revision), { method: 'DELETE' }),
  historico: (id, rango, signal) =>
    request(`/sondas/${encodeURIComponent(id)}/historico?rango=${encodeURIComponent(rango)}`, {signal}),
  historicoIntervalo: (id, { desde, hasta }, signal) =>
    request('/sondas/' + encodeURIComponent(id) + '/historico/intervalo?' + new URLSearchParams({ desde, hasta }), {signal}),
  analisis: ({ desde, hasta }, ids = [], signal) => {
    const params = new URLSearchParams({ desde, hasta });
    ids.forEach(id => params.append('ids', id));
    return request('/estadisticas/analisis?' + params, {signal});
  },
  auditoria: (pagina=0, accion='') => request('/auditoria?' + new URLSearchParams({pagina:String(pagina),accion})),
  cambiarPassword: (actual,nueva) => request('/auth/password',{method:'POST',body:JSON.stringify({actual,nueva})}),
  listarUsuarios: () => request('/usuarios'),
  actualizarUsuario: (id, data) => request(`/usuarios/${encodeURIComponent(id)}`, { method:'PUT', body:JSON.stringify(data) }),
  crearUsuario: (data) => request('/usuarios', { method: 'POST', body: JSON.stringify(data) }),
};
