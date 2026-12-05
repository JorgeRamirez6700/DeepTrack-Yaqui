import { useGuardiaExportacion } from './useGuardiaExportacion.js';
import { useEffect, useRef, useState } from 'react';
import { ResponsiveContainer, LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts';
import { api } from '../services/api.js';
import { useTheme } from './ThemeProvider.jsx';
import { crearReporteValle, csvReporteValle, aniosReporte } from '../utils/reporteValle.js';
import { descargarBlob } from '../utils/reporteSonda.js';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio',
  'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
// El calendario se actualiza al montar, al volver a la pestaña y cada minuto.
const fmt = (n) => n == null ? 'Sin datos' : `${n.toFixed(2)} m`;

export default function ValleReports({ mode = 'all', revision = 0, laboratorio = false, fuenteConfirmada = true, usuario = null, fuente = laboratorio ? 'DATOS SINTÉTICOS DE LABORATORIO' : 'Fuente sin confirmar' }) {
  const { theme } = useTheme();
  const showTrend = mode === 'all' || mode === 'trend';
  const showReport = mode === 'all' || mode === 'report';
  const [meses, setMeses] = useState(12);
  const [tendencia, setTendencia] = useState(null);
  const [errorTendencia, setErrorTendencia] = useState('');
  const [now, setNow] = useState(() => new Date());
  const [anio, setAnio] = useState(() => new Date().getFullYear());
  const [mes, setMes] = useState(() => new Date().getMonth() + 1);
  useEffect(() => {
    const actualizar = () => setNow(new Date());
    actualizar();
    const timer = setInterval(actualizar, 60_000);
    window.addEventListener('focus', actualizar);
    document.addEventListener('visibilitychange', actualizar);
    return () => { clearInterval(timer); window.removeEventListener('focus', actualizar); document.removeEventListener('visibilitychange', actualizar); };
  }, [revision]);
  const [reporte, setReporte] = useState(null);
  const [errorReporte, setErrorReporte] = useState('');
  const [cargando, setCargando] = useState(true);
  const [exportando, setExportando] = useState(false);
  const [errorExportacion, setErrorExportacion] = useState('');
  const bloqueoExportacion = useRef(false);
  const claveReporte = `${anio}-${mes}-${revision}`;
  const reporteVigente = reporte?.clave === claveReporte && reporte?.datos.anio === anio && reporte?.datos.mes === mes;
  const datosReporte = reporteVigente ? reporte.datos : null;
  const puedeExportar = Boolean(datosReporte && !cargando && fuenteConfirmada && !exportando);
  const guardia = useGuardiaExportacion([claveReporte, fuente, fuenteConfirmada, usuario, showReport]);
  async function exportar(formato) {
    if (!puedeExportar || bloqueoExportacion.current) return;
    const ticket = guardia.ticket();
    bloqueoExportacion.current = true;
    setExportando(true); setErrorExportacion('');
    try {
      const r = crearReporteValle(datosReporte, fuente);
      const blob = formato === 'xlsx' ? await (await import('../utils/exportarExcelValle.js')).generarExcelValle(r)
        : new Blob([csvReporteValle(r)], { type: 'text/csv;charset=utf-8' });
      if (!guardia.vigente(ticket)) return;
      const cuenta = await api.me();
      if (!guardia.vigente(ticket)) return;
      if (usuario && cuenta.usuario !== usuario) throw new Error('La sesión cambió.');
      descargarBlob(blob, r.nombre + '.' + formato);
    } catch (e) { if (guardia.vigente(ticket)) setErrorExportacion('No se pudo exportar el reporte. Intenta nuevamente.'); }
    finally { bloqueoExportacion.current = false; if (guardia.activa()) setExportando(false); }
  }

  useEffect(() => {
    let active = true;
    const control = new AbortController();
    setErrorTendencia('');
    setTendencia(null);
    if (!showTrend) return () => { active = false; control.abort(); };
    api.tendenciaValle(meses, control.signal)
      .then(d => { if (active) setTendencia(d); })
      .catch(err => { if (active) { setTendencia(null); setErrorTendencia(err.message); } });
    return () => { active = false; control.abort(); };
  }, [meses, showTrend, revision]);

  useEffect(() => {
    let active = true;
    const control = new AbortController();
    setCargando(true);
    setReporte(null);
    setErrorReporte('');
    if (!showReport) return () => { active = false; control.abort(); };
    api.reporteMensual(anio, mes, control.signal)
      .then(d => { if (active) setReporte({clave: claveReporte, datos: d}); })
      .catch(err => { if (active) { setReporte(null); setErrorReporte(err.message); } })
      .finally(() => { if (active) setCargando(false); });
    return () => { active = false; control.abort(); };
  }, [anio, mes, showReport, revision]);

  const anios = aniosReporte(now);
  const datosGrafica = tendencia?.meses.map(p => ({
    ...p, etiqueta: `${MESES[Number(p.mes.slice(5)) - 1].slice(0, 3)} ${p.mes.slice(2, 4)}`,
  })) ?? [];

  return (
    <section className="valle-reports">
      {showTrend && <div className="valle-report-chart">
        <div className="report-header">
          <div><h2>Evolución mensual del Valle del Yaqui</h2>
            <p>Media entre los promedios de las sondas activas con lecturas.</p></div>
          <label>Visualizar{' '}
            <select aria-label="Periodo de evolución" value={meses} onChange={e => setMeses(Number(e.target.value))}>
              <option value={6}>6 meses</option><option value={12}>12 meses</option>
              <option value={24}>24 meses</option>
            </select>
          </label>
        </div>
        {errorTendencia && <p role="alert" className="error-msg">{errorTendencia}</p>}
        {!errorTendencia && !tendencia && <p role="status">Cargando tendencia…</p>}
        {tendencia && (
          <div className="report-chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={datosGrafica} margin={{ top: 12, right: 20, bottom: 8, left: 4 }}>
                <CartesianGrid stroke={theme === 'dark' ? '#40505c' : '#dfe9e5'} vertical={false}/>
                <XAxis dataKey="etiqueta" tick={{ fontSize: 11, fill: theme === 'dark' ? '#aebfc6' : '#60757d' }} minTickGap={16}/>
                <YAxis unit=" m" tick={{ fontSize: 11, fill: theme === 'dark' ? '#aebfc6' : '#60757d' }} domain={['auto', 'auto']}/>
                <Tooltip formatter={(v, name) => [fmt(v), name]}
                  labelFormatter={(l) => l}/>
                <Line dataKey="profundidadMediaM" name="Profundidad media" type="monotone"
                  stroke={theme === 'dark' ? '#7ec5cd' : '#2e6e7e'} strokeWidth={2.5} dot={{ r: 2 }} connectNulls={false}/>
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
        <p className="valle-nota">Los meses sin lecturas aparecen sin valor. Las lecturas negativas se conservan si la sonda usa referencia firmada; no representan por sí solas el estado del acuífero.</p>
      </div>}

      {showReport && <div className="valle-report-print" id="reporte-mensual-deeptrack">
        <div className="report-header">
          <div><h2>Reporte mensual del Valle del Yaqui</h2>
            <p>Resumen descriptivo · {fuente}</p></div>
          <div className="report-controls no-print">
            <label>Año{' '}
              <select aria-label="Año" disabled={exportando} value={anio} onChange={e => {
                const year = Number(e.target.value);
                setAnio(year);
                if (year === now.getFullYear() && mes > now.getMonth() + 1)
                  setMes(now.getMonth() + 1);
              }}>{anios.map(a => <option key={a} value={a}>{a}</option>)}</select>
            </label>
            <label>Mes{' '}
              <select aria-label="Mes" disabled={exportando} value={mes} onChange={e => setMes(Number(e.target.value))}>
                {MESES.map((m, i) => <option key={m} value={i + 1}
                  disabled={anio === now.getFullYear() && i > now.getMonth()}>{m}</option>)}
              </select>
            </label>
          </div>
        </div>
        {(cargando || (!reporteVigente && !errorReporte)) && <p role="status">Generando reporte…</p>}
        {!cargando && errorReporte && <p role="alert" className="error-msg">{errorReporte}</p>}
        {!cargando && reporteVigente && (
          <>
            <h3 className="print-only">{MESES[datosReporte.mes - 1]} {datosReporte.anio}</h3>
            <div className="valle-cards report-cards">
              <div><small>Media por sonda</small><strong>{fmt(datosReporte.profundidadMediaM)}</strong></div>
              <div><small>Sondas con datos</small><strong>{datosReporte.sondasConDatos} / {datosReporte.sondasActivas}</strong></div>
              <div><small>Lecturas del mes</small><strong>{datosReporte.lecturas}</strong></div>
            </div>
            <div className="report-table-wrap" tabIndex={0} role="region" aria-label="Tabla del reporte mensual">
              <table className="report-table">
                <thead><tr><th>Sonda</th><th>Cuadrante</th><th>Lecturas</th><th>Media</th><th>Mínimo</th><th>Máximo</th></tr></thead>
                <tbody>{datosReporte.sondas.map(s => <tr key={s.idSonda}>
                  <td>{s.idSonda}</td><td>{s.cuadrante}</td><td>{s.lecturas}</td>
                  <td>{fmt(s.promedioM)}</td><td>{fmt(s.minimoM)}</td><td>{fmt(s.maximoM)}</td>
                </tr>)}</tbody>
              </table>
            </div>
            <p className="valle-nota">Se incluyen sondas actualmente activas y su cuadrante actual; el reporte no reconstruye el inventario histórico. Las sondas sin lecturas permanecen visibles. Los valores firmados, incluidos los negativos, se incluyen en los promedios. Interprétalos solo con una referencia de medición consistente; no representan una estimación hidrológica espacial.</p>
            <div className="report-actions no-print">
              <button className="btn-small" type="button" disabled={!puedeExportar} onClick={() => exportar("csv")}>Exportar CSV (Excel)</button>
              <button className="btn-small" type="button" disabled={!puedeExportar} onClick={() => exportar("xlsx")}>{exportando ? "Generando archivo…" : "Exportar Excel (.xlsx)"}</button>
              <button className="btn-small" type="button" disabled={!puedeExportar} onClick={() => { if (puedeExportar && !bloqueoExportacion.current) window.print(); }}>Imprimir / Guardar PDF</button>
            </div>
            {errorExportacion && <p className="error-msg" role="alert">{errorExportacion}</p>}
          </>
        )}
      </div>}
    </section>
  );
}
