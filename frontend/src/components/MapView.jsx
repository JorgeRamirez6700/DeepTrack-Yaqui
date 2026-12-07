import { memo, useMemo, useState, useCallback } from 'react';
import { useTheme } from './ThemeProvider.jsx';
import { coordenadasValidas } from '../utils/calidadDatos.js';
import { condicionSonda } from '../utils/filtrarSondas.js';
import { etiquetaVigencia, fechaRegistrada } from '../utils/monitoreoSonda.js';
import { GoogleMap, InfoWindow, Marker, useJsApiLoader } from '@react-google-maps/api';

// Centro aproximado del Valle del Yaqui, Sonora.
const CENTER = { lat: 27.32, lng: -109.95 };
const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
const COLORES = { inactive: '#81939b', missing: '#81939b', unassessed: '#81939b', alert: '#B5502E', warning: '#B98729', normal: '#2E6E7E' };
const ESTADOS = { alert: 'Alerta — fuera de límites', warning: 'Advertencia', missing: 'Sin datos', unassessed: 'Sin evaluar', normal: 'Normal' };

function MapView({ sondas, onSelect }) {
  const ubicables = useMemo(() => sondas.filter(coordenadasValidas), [sondas]);
  const omitidas = sondas.length - ubicables.length;
  return (
    <div className="map-wrap">
      {API_KEY ? (
        <LoadedMap sondas={ubicables} onSelect={onSelect} />
      ) : (
        <div className="map-placeholder" role="status">
          Falta la API Key de Google Maps.<br />
          Copia <code>frontend/.env.example</code> a <code>.env.local</code> y completa{' '}
          <code>VITE_GOOGLE_MAPS_API_KEY</code>.
        </div>
      )}
      <div className="map-caption">Google Maps — Valle del Yaqui, Sonora</div>
      {omitidas > 0 && <p className="valle-nota" role="status">{omitidas === 1 ? '1 sonda sin ubicación válida; no se muestra en el mapa.' : omitidas + ' sondas sin ubicación válida; no se muestran en el mapa.'}</p>}
    </div>
  );
}

export default memo(MapView);

function LoadedMap({ sondas, onSelect }) {
  const { theme } = useTheme();
  const { isLoaded, loadError } = useJsApiLoader({ googleMapsApiKey: API_KEY });
  const [hoverId, setHover] = useState(null);
  const porId = useMemo(() => new Map(sondas.map(s => [s.idSonda, s])), [sondas]);
  const hover = porId.get(hoverId);
  const salir = useCallback(() => setHover(null), []);

  const mapOptions = useMemo(() => ({
    mapTypeId: 'roadmap', streetViewControl: false, fullscreenControl: false,
    styles: theme === 'dark' ? [
      { elementType: 'geometry', stylers: [{ color: '#26343f' }] },
      { elementType: 'labels.text.fill', stylers: [{ color: '#c0ced2' }] },
      { elementType: 'labels.text.stroke', stylers: [{ color: '#25333d' }] },
      { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#345e72' }] },
      { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#42525c' }] },
      { featureType: 'poi', stylers: [{ visibility: 'off' }] },
    ] : [],
  }), [theme]);

  // Reutiliza símbolos y marcadores cuando cambia únicamente el tooltip.
  const iconos = useMemo(() => isLoaded ? Object.fromEntries(Object.entries(COLORES).map(([estado, fillColor]) => [estado, {
    path: window.google.maps.SymbolPath.CIRCLE,
    scale: 9, fillColor, fillOpacity: 1, strokeColor: '#FFFFFF', strokeWeight: 2,
  }])) : null, [isLoaded]);
  const marcadores = useMemo(() => iconos && sondas.map(s => {
    const condicion = condicionSonda(s);
    return <Marker key={s.idSonda}
      position={{ lat: s.latitud, lng: s.longitud }}
      icon={iconos[condicion]}
      title={s.idSonda + " · " + (ESTADOS[condicion] ?? s.estado)}
      onMouseOver={() => setHover(s.idSonda)}
      onMouseOut={salir}
      onClick={() => onSelect(s)} />;
  }), [sondas, iconos, salir, onSelect]);
  const opcionesInfo = useMemo(() => isLoaded ? {pixelOffset: new window.google.maps.Size(0, -12)} : null, [isLoaded]);

  if (loadError) return <div className="map-placeholder" role="alert">No se pudo cargar Google Maps.</div>;
  if (!isLoaded) return <div className="map-placeholder" role="status">Cargando mapa…</div>;

  return (
    <GoogleMap
      mapContainerClassName="gmap"
      center={CENTER}
      zoom={10}
      options={mapOptions}
    >
      {marcadores}

      {hover && (
        <InfoWindow position={{ lat: hover.latitud, lng: hover.longitud }} options={opcionesInfo}>
          <div className="info-window">
            <strong>{hover.idSonda}</strong>
            <div>Cuadrante: {hover.cuadrante}</div>
            <div>Profundidad: {hover.profundidadActual ?? '—'} m</div>
            <div>Estado: {ESTADOS[condicionSonda(hover)] ?? hover.estado}</div>
            <div>Última medición: {fechaRegistrada(hover.ultimaLecturaFechaHora)}</div>
            <div>Vigencia: {etiquetaVigencia(hover)}</div>
          </div>
        </InfoWindow>
      )}
    </GoogleMap>
  );
}
