import { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import Map, { Source, Layer } from 'react-map-gl';
import * as turf from '@turf/turf';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;

const INITIAL_VIEW = {
  longitude: -118.24,
  latitude: 34.05,
  zoom: 10,
  pitch: 60,
  bearing: -20,
};

// Terrain source for 3D
const terrainSource = {
  type: 'raster-dem',
  url: 'mapbox://mapbox.mapbox-terrain-dem-v1',
  tileSize: 512,
  maxzoom: 14,
};

const skyLayer = {
  id: 'sky',
  type: 'sky',
  paint: {
    'sky-type': 'atmosphere',
    'sky-atmosphere-sun': [0.0, 0.0],
    'sky-atmosphere-sun-intensity': 15,
  },
};

export default function WarRoomMap({ alerts }) {
  const mapRef = useRef(null);
  const [viewState, setViewState] = useState(INITIAL_VIEW);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Process alerts into GeoJSON features
  const { orangeFeatures, redFeatures, hmFeatures } = useMemo(() => {
    const orange = [];
    const red = [];
    const hm = [];
    alerts.forEach((alert) => {
      const center = [alert.coordinates.lng, alert.coordinates.lat];
      hm.push(turf.point(center));
      
      if (alert.severity === 'orange') {
        // Highlight box — orange
        const circle = turf.circle(center, 2, { steps: 64, units: 'kilometers' });
        const box = turf.envelope(circle);
        box.properties = { id: alert.id };
        orange.push(box);
      } else if (alert.severity === 'red') {
        // Highlight box — red
        const circle = turf.circle(center, 3, { steps: 64, units: 'kilometers' });
        const box = turf.envelope(circle);
        box.properties = { id: alert.id };
        red.push(box);
      }
    });
    return { orangeFeatures: orange, redFeatures: red, hmFeatures: hm };
  }, [alerts]);

  const orangeGeoJson = useMemo(
    () => turf.featureCollection(orangeFeatures),
    [orangeFeatures]
  );

  const redGeoJson = useMemo(
    () => turf.featureCollection(redFeatures),
    [redFeatures]
  );

  const heatmapGeoJson = useMemo(
    () => turf.featureCollection(hmFeatures),
    [hmFeatures]
  );

  // flyTo on new alert
  useEffect(() => {
    if (!alerts.length || !mapRef.current) return;
    const latest = alerts[alerts.length - 1];
    mapRef.current.flyTo({
      center: [latest.coordinates.lng, latest.coordinates.lat],
      zoom: 13,
      pitch: 60,
      duration: 2000,
      essential: true,
    });
  }, [alerts]);

  const onMapLoad = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    // Enable 3D terrain
    map.addSource('mapbox-dem', terrainSource);
    map.setTerrain({ source: 'mapbox-dem', exaggeration: 1.5 });
    // Optional: add sky layer
    if (!map.getLayer('sky')) {
      map.addLayer(skyLayer);
    }
    setMapLoaded(true);
  }, []);

  const hasAlerts = alerts.length > 0;
  const latest = hasAlerts ? alerts[alerts.length - 1] : null;

  return (
    <div className="flex-1 relative m-4 rounded-xl overflow-hidden border border-outline-variant/10 shadow-inner group">
      <Map
        ref={mapRef}
        {...viewState}
        onMove={(e) => setViewState(e.viewState)}
        onLoad={onMapLoad}
        mapboxAccessToken={MAPBOX_TOKEN}
        mapStyle="mapbox://styles/mapbox/dark-v11"
        style={{ width: '100%', height: '100%' }}
        antialias
        terrain={{ source: 'mapbox-dem', exaggeration: 1.5 }}
      >
        {/* Orange threat zones — hollow pulsing ring */}
        {mapLoaded && orangeFeatures.length > 0 && (
          <Source id="orange-zones" type="geojson" data={orangeGeoJson}>
            <Layer
              id="orange-ring-outer"
              type="line"
              paint={{
                'line-color': '#ffb95f',
                'line-width': 2,
                'line-opacity': 0.9,
                'line-dasharray': [2, 1],
              }}
            />
            <Layer
              id="orange-ring-glow"
              type="line"
              paint={{
                'line-color': '#ffb95f',
                'line-width': 10,
                'line-opacity': 0.3,
                'line-blur': 10,
              }}
            />
          </Source>
        )}

        {/* Red threat zones — solid glowing polygon / highlight box */}
        {mapLoaded && redFeatures.length > 0 && (
          <Source id="red-zones" type="geojson" data={redGeoJson}>
            <Layer
              id="red-fill"
              type="fill"
              paint={{
                'fill-color': '#ff7a73',
                'fill-opacity': 0.15,
              }}
            />
            <Layer
              id="red-border"
              type="line"
              paint={{
                'line-color': '#ff4b4b',
                'line-width': 2,
                'line-opacity': 0.9,
                'line-dasharray': [2, 1],
              }}
            />
            <Layer
              id="red-glow"
              type="line"
              paint={{
                'line-color': '#ff7a73',
                'line-width': 10,
                'line-opacity': 0.3,
                'line-blur': 10,
              }}
            />
          </Source>
        )}

        {/* Threat Heatmap */}
        {mapLoaded && hmFeatures.length > 0 && (
          <Source id="heatmap-data" type="geojson" data={heatmapGeoJson}>
            <Layer
              id="disaster-heatmap"
              type="heatmap"
              paint={{
                'heatmap-weight': 1,
                'heatmap-intensity': 1,
                'heatmap-color': [
                  'interpolate',
                  ['linear'],
                  ['heatmap-density'],
                  0, 'rgba(255,0,0,0)',
                  0.3, 'rgba(255,185,95,0.4)',
                  1, 'rgba(255,75,75,0.8)'
                ],
                'heatmap-radius': 45,
                'heatmap-opacity': 0.7
              }}
            />
          </Source>
        )}
      </Map>

      {/* HUD Overlays */}
      <div className="absolute inset-0 pointer-events-none p-6 flex flex-col justify-between">
        <div className="flex justify-between items-start">
          <div className="flex flex-col gap-2">
            <div className="bg-surface-container/80 backdrop-blur-md px-3 py-1.5 border-l-2 border-primary rounded flex items-center gap-3">
              <span className="material-symbols-outlined text-primary text-sm">explore</span>
              <span className="text-[10px] font-space font-bold tracking-widest">
                SCANNING SECTOR: 42-ALPHA
              </span>
            </div>
            <div className="bg-surface-container/80 backdrop-blur-md px-3 py-1.5 border-l-2 border-secondary rounded flex items-center gap-3">
              <span className="material-symbols-outlined text-secondary text-sm">radar</span>
              <span className="text-[10px] font-space font-bold tracking-widest">
                DRONE SWARM: ACTIVE (08)
              </span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] font-space font-bold text-outline-variant uppercase">
              3D Render Engine
            </div>
            <div className="text-xs font-bold text-on-surface uppercase mt-1">
              Mapbox GL JS v3.0
            </div>
          </div>
        </div>
        <div className="flex justify-center">
          <div className="bg-surface-container/40 backdrop-blur-xl px-6 py-2 rounded-full border border-outline-variant/20 flex items-center gap-4">
            <div className="flex flex-col items-center">
              <span className="text-[9px] text-outline uppercase">Zoom</span>
              <span className="text-xs font-bold font-space">
                {viewState.zoom.toFixed(1)}x
              </span>
            </div>
            <div className="w-[1px] h-4 bg-outline-variant/30" />
            <div className="flex flex-col items-center">
              <span className="text-[9px] text-outline uppercase">Pitch</span>
              <span className="text-xs font-bold font-space">
                {viewState.pitch.toFixed(0)}°
              </span>
            </div>
            <div className="w-[1px] h-4 bg-outline-variant/30" />
            <div className="flex flex-col items-center">
              <span className="text-[9px] text-outline uppercase">Lat/Lng</span>
              <span className="text-xs font-bold font-space">
                {viewState.latitude.toFixed(2)}, {viewState.longitude.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Central "System Nominal" label — only when no threats */}
      {!hasAlerts && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">

        </div>
      )}
    </div>
  );
}
