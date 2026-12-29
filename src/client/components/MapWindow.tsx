import type React from 'react';
import { useEffect, useState, useRef, useCallback } from 'react';
import * as maplibregl from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';

if (typeof window !== 'undefined') {
  maplibregl.setWorkerUrl(workerUrl);
}

// Single source of truth for presence integration mode.
// Flip to `false` to re-enable the live WebSocket / Durable Object stream.
export const DISABLE_PRESENCE = true;

export type UserLocation = {
  id: string;
  lat: number;
  lng: number;
  name?: string;
  status?: string;
  affiliation?: string;
  lastSeen?: string;
  ping?: number;
  networkType?: string;
  sector?: string;
};

type MapWindowProps = {
  onUserHover: (user: UserLocation | null) => void;
  onLocationsChange?: (locations: UserLocation[]) => void;
};

const SOURCE_ID = 'user-locations';
const CIRCLES_LAYER_ID = 'user-locations-circles';
const PULSE_LAYER_ID = 'user-locations-pulse';
const STYLE_TAG_ID = 'maplibre-cyber-styles';

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const AFFILIATIONS = [
  'PACK NET',
  'NETRUNNER',
  'EDGE OPS',
  'NOMAD',
  'FIXER',
  'CORPO',
] as const;

const STATUSES = ['ACTIVE', 'ACTIVE', 'IDLE', 'STANDBY'] as const;

const NETWORK_TYPES = [
  'OPTIC-PNW',
  'EDGE-RELAY',
  'SAT-UPLINK',
  'FIBER-MESH',
  'DARK-WAVE',
] as const;

const REGIONS = [
  {
    name: 'PNW / Cascadia',
    latRange: [44.5, 49.5],
    lngRange: [-124.8, -119.5],
  },
  { name: 'North America', latRange: [26, 62], lngRange: [-126, -68] },
  { name: 'South America', latRange: [-48, 10], lngRange: [-78, -38] },
  { name: 'Europe', latRange: [38, 66], lngRange: [-10, 42] },
  { name: 'Africa', latRange: [-32, 34], lngRange: [-14, 46] },
  { name: 'Asia', latRange: [8, 64], lngRange: [65, 145] },
  { name: 'East Asia Islands', latRange: [24, 46], lngRange: [122, 146] },
  { name: 'Oceania', latRange: [-43, -14], lngRange: [115, 175] },
] as const;

function buildGeoJSON(locations: UserLocation[]) {
  return {
    type: 'FeatureCollection' as const,
    features: locations.map((location, index) => ({
      type: 'Feature' as const,
      properties: {
        id: location.id,
        name: location.name || location.id,
        status: location.status || 'UNKNOWN',
        affiliation: location.affiliation || 'NETRUNNER',
        index,
      },
      geometry: {
        type: 'Point' as const,
        coordinates: [location.lng, location.lat],
      },
    })),
  };
}

function generateSimulatedLocations(count: number): UserLocation[] {
  const safeCount = Math.max(1, Math.min(50, Math.floor(count) || 10));
  const users: UserLocation[] = [];

  for (let i = 0; i < safeCount; i++) {
    const id = `node-${String(i + 1).padStart(2, '0')}`;
    const seed = hashString(`${id}-${safeCount}`);
    // Guarantee the first node anchors near the Olympic Peninsula / Seattle corridor
    const region =
      i === 0 ? REGIONS[0] : REGIONS[seed % REGIONS.length];

    const latT = ((seed >>> 4) % 1000) / 1000;
    const lngT = ((seed >>> 14) % 1000) / 1000;
    const lat =
      region.latRange[0] + latT * (region.latRange[1] - region.latRange[0]);
    const lng =
      region.lngRange[0] + lngT * (region.lngRange[1] - region.lngRange[0]);

    // Realistic latency buckets: low (<60ms), medium (60-140ms), high (140-260ms)
    const ping =
      i === 0
        ? 18 + (seed % 16)
        : 22 + (seed % 210);

    users.push({
      id,
      lat,
      lng,
      name: i === 0 ? 'OLY-WOLF-01' : `NODE-${String(100 + (seed % 900))}`,
      affiliation: AFFILIATIONS[seed % AFFILIATIONS.length],
      status: STATUSES[(seed >>> 3) % STATUSES.length],
      lastSeen: new Date(Date.now() - (seed % 3600000)).toISOString(),
      ping,
      networkType: NETWORK_TYPES[(seed >>> 5) % NETWORK_TYPES.length],
      sector: region.name,
    });
  }

  return users;
}

function isValidCoordinate(location: UserLocation): boolean {
  return (
    typeof location.lat === 'number' &&
    typeof location.lng === 'number' &&
    !Number.isNaN(location.lat) &&
    !Number.isNaN(location.lng) &&
    Math.abs(location.lat) <= 90 &&
    Math.abs(location.lng) <= 180
  );
}

const MapWindow: React.FC<MapWindowProps> = ({
  onUserHover,
  onLocationsChange,
}) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const locationsRef = useRef<UserLocation[]>([]);
  const onUserHoverRef = useRef(onUserHover);
  const layersInitializedRef = useRef(false);

  const [locations, setLocations] = useState<UserLocation[]>([]);
  const [isMapReady, setIsMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mockCount, setMockCount] = useState<number>(12);

  const wsRef = useRef<WebSocket | null>(null);
  const heartbeatRef = useRef<number | null>(null);
  const geoWatchIdRef = useRef<number | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    onUserHoverRef.current = onUserHover;
  }, [onUserHover]);

  useEffect(() => {
    locationsRef.current = locations;
  }, [locations]);

  const initLayersOnce = useCallback((instance: maplibregl.Map) => {
    if (layersInitializedRef.current || instance.getSource(SOURCE_ID)) {
      return;
    }
    layersInitializedRef.current = true;

    instance.addSource(SOURCE_ID, {
      type: 'geojson',
      data: buildGeoJSON(locationsRef.current),
    });

    instance.addLayer({
      id: PULSE_LAYER_ID,
      type: 'circle',
      source: SOURCE_ID,
      paint: {
        'circle-radius': [
          'interpolate',
          ['linear'],
          ['zoom'],
          1.5,
          9,
          6,
          16,
          12,
          28,
        ],
        'circle-color': 'rgba(0, 240, 255, 0.14)',
        'circle-stroke-color': '#DF00FE',
        'circle-stroke-width': 1.25,
        'circle-stroke-opacity': 0.55,
        'circle-opacity': 0.35,
      },
    });

    instance.addLayer({
      id: CIRCLES_LAYER_ID,
      type: 'circle',
      source: SOURCE_ID,
      paint: {
        'circle-radius': [
          'interpolate',
          ['linear'],
          ['zoom'],
          1.5,
          4.5,
          6,
          8,
          12,
          14,
        ],
        'circle-color': '#00F0FF',
        'circle-stroke-color': '#FEF851',
        'circle-stroke-width': [
          'interpolate',
          ['linear'],
          ['zoom'],
          2,
          1.5,
          10,
          2.5,
        ],
        'circle-opacity': 0.95,
        'circle-stroke-opacity': 1,
      },
    });

    const selectFeature = (e: maplibregl.MapLayerMouseEvent) => {
      const id = e.features?.[0]?.properties?.id;
      if (typeof id !== 'string') return;
      const found = locationsRef.current.find((loc) => loc.id === id);
      if (found) {
        onUserHoverRef.current(found);
      }
    };

    const handleEnter = (e: maplibregl.MapLayerMouseEvent) => {
      instance.getCanvas().style.cursor = 'pointer';
      selectFeature(e);
    };

    const handleLeave = () => {
      instance.getCanvas().style.cursor = '';
    };

    for (const layerId of [CIRCLES_LAYER_ID, PULSE_LAYER_ID]) {
      instance.on('click', layerId, selectFeature);
      instance.on('mouseenter', layerId, handleEnter);
      instance.on('mouseleave', layerId, handleLeave);
    }
  }, []);

  // Initialize MapLibre map instance once
  useEffect(() => {
    if (!mapContainer.current || mapRef.current) return;

    let styleElement: HTMLStyleElement | null = null;
    let instance: maplibregl.Map | null = null;

    try {
      instance = new maplibregl.Map({
        container: mapContainer.current,
        style: {
          version: 8,
          sources: {
            'carto-dark': {
              type: 'raster',
              tiles: [
                'https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
              ],
              tileSize: 256,
              attribution: '© OpenStreetMap © CARTO',
            },
          },
          layers: [
            {
              id: 'carto-dark-layer',
              type: 'raster',
              source: 'carto-dark',
            },
          ],
        },
        center: [-40, 26],
        zoom: 1.65,
        attributionControl: { compact: true },
      });

      mapRef.current = instance;

      instance.addControl(
        new maplibregl.NavigationControl({ showCompass: false }),
        'bottom-left'
      );

      instance.on('load', () => {
        if (!mapRef.current) return;

        const canvas = mapRef.current.getCanvas();
        if (canvas) {
          canvas.style.filter =
            'hue-rotate(-10deg) saturate(1.15) brightness(0.95) contrast(1.08)';
        }

        if (!document.getElementById(STYLE_TAG_ID)) {
          styleElement = document.createElement('style');
          styleElement.id = STYLE_TAG_ID;
          styleElement.textContent = `
            .maplibregl-map {
              background: #060d0e !important;
            }
            .maplibregl-ctrl-group {
              border: 1px solid rgba(0, 240, 255, 0.45) !important;
              background: rgba(6, 13, 14, 0.88) !important;
              backdrop-filter: blur(8px) !important;
              border-radius: 0 !important;
              box-shadow: 0 0 12px rgba(0, 240, 255, 0.15) !important;
            }
            .maplibregl-ctrl button {
              color: #00f0ff !important;
              background: transparent !important;
              border: none !important;
            }
            .maplibregl-ctrl button:hover {
              color: #fef851 !important;
              background: rgba(0, 240, 255, 0.12) !important;
            }
            .maplibregl-ctrl button .maplibregl-ctrl-icon {
              filter: invert(84%) sepia(89%) saturate(2100%) hue-rotate(138deg) brightness(102%) contrast(103%);
            }
            .maplibregl-ctrl-attrib {
              background: rgba(6, 13, 14, 0.84) !important;
              color: rgba(156, 200, 208, 0.85) !important;
              font-family: ui-monospace, SFMono-Regular, Menlo, monospace !important;
              font-size: 9px !important;
              border-top: 1px solid rgba(0, 240, 255, 0.25) !important;
              border-left: 1px solid rgba(0, 240, 255, 0.25) !important;
            }
            .maplibregl-ctrl-attrib a {
              color: #00f0ff !important;
            }
            .maplibregl-ctrl-attrib-button {
              background-color: rgba(6, 13, 14, 0.9) !important;
              color: #00f0ff !important;
            }
          `;
          document.head.appendChild(styleElement);
        }

        initLayersOnce(mapRef.current);
        setIsMapReady(true);
      });
    } catch (error) {
      console.warn('MapLibre WebGL2 unavailable; falling back to node matrix:', error);
      setMapError('WebGL2 unavailable on this device — interactive node matrix active.');
      setIsLoading(false);
    }

    return () => {
      layersInitializedRef.current = false;
      setIsMapReady(false);

      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }

      const existingStyles = document.getElementById(STYLE_TAG_ID);
      if (existingStyles) {
        existingStyles.remove();
      } else if (styleElement?.parentNode) {
        styleElement.parentNode.removeChild(styleElement);
      }
    };
  }, [initLayersOnce]);

  // Populate simulated nodes & optionally connect presence WebSocket
  useEffect(() => {
    setIsLoading(true);
    const validMockLocations =
      generateSimulatedLocations(mockCount).filter(isValidCoordinate);

    locationsRef.current = validMockLocations;
    setLocations(validMockLocations);
    onLocationsChange?.(validMockLocations);

    if (DISABLE_PRESENCE) {
      setIsLoading(false);
      return;
    }

    let unmounted = false;
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    let host = window.location.host;
    if (import.meta.env.DEV && host.startsWith('localhost:517')) {
      host = 'localhost:8787';
    }
    const wsUrl = `${protocol}://${host}/api/presence`;

    const applyLocations = (next: UserLocation[]) => {
      if (unmounted) return;
      locationsRef.current = next;
      setLocations(next);
      onLocationsChange?.(next);
      setIsLoading(false);
    };

    const connect = () => {
      if (unmounted) return;
      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        const sendHeartbeat = (user?: UserLocation) => {
          if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(
              JSON.stringify(user ?? { type: 'ping', id: 'local-user' })
            );
          }
        };

        ws.onopen = () => {
          if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
              (position) => {
                const localUser: UserLocation = {
                  id: 'local-user',
                  lat: position.coords.latitude,
                  lng: position.coords.longitude,
                  name: 'LOCAL-NODE',
                  status: 'ACTIVE',
                  affiliation: 'SELF',
                  lastSeen: new Date().toISOString(),
                };
                sendHeartbeat(localUser);

                if (geoWatchIdRef.current === null) {
                  geoWatchIdRef.current = navigator.geolocation.watchPosition(
                    (pos) => {
                      sendHeartbeat({
                        ...localUser,
                        lat: pos.coords.latitude,
                        lng: pos.coords.longitude,
                        lastSeen: new Date().toISOString(),
                      });
                    },
                    (err) => console.error('Geolocation watch error:', err),
                    { enableHighAccuracy: true, maximumAge: 15000 }
                  );
                }
              },
              (error) => console.error('Geolocation error:', error)
            );
          }

          heartbeatRef.current = window.setInterval(() => {
            sendHeartbeat();
          }, 25000);
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data) as UserLocation[];
            const validWSData = Array.isArray(data)
              ? data.filter(isValidCoordinate)
              : [];
            applyLocations(
              validWSData.length > 0
                ? [...validWSData, ...validMockLocations]
                : validMockLocations
            );
          } catch (err) {
            console.error('Error parsing presence data:', err);
            applyLocations(validMockLocations);
          }
        };

        ws.onerror = () => {
          applyLocations(validMockLocations);
        };

        ws.onclose = () => {
          if (heartbeatRef.current !== null) {
            clearInterval(heartbeatRef.current);
            heartbeatRef.current = null;
          }
          if (geoWatchIdRef.current !== null) {
            navigator.geolocation.clearWatch(geoWatchIdRef.current);
            geoWatchIdRef.current = null;
          }

          if (!unmounted) {
            applyLocations(validMockLocations);
            reconnectTimerRef.current = window.setTimeout(connect, 5000);
          }
        };
      } catch (connErr) {
        console.error('WebSocket connection failed:', connErr);
        applyLocations(validMockLocations);
      }
    };

    connect();
    fallbackTimerRef.current = window.setTimeout(() => {
      applyLocations(validMockLocations);
    }, 2000);

    return () => {
      unmounted = true;
      if (reconnectTimerRef.current !== null) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (fallbackTimerRef.current !== null) {
        clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
      if (heartbeatRef.current !== null) {
        clearInterval(heartbeatRef.current);
        heartbeatRef.current = null;
      }
      if (geoWatchIdRef.current !== null) {
        navigator.geolocation.clearWatch(geoWatchIdRef.current);
        geoWatchIdRef.current = null;
      }
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [mockCount, onLocationsChange]);

  // Update GeoJSON source data in-place without tearing down layers
  useEffect(() => {
    if (!mapRef.current || !isMapReady) return;

    const source = mapRef.current.getSource(SOURCE_ID) as
      | maplibregl.GeoJSONSource
      | undefined;

    if (source) {
      source.setData(buildGeoJSON(locations));
    } else {
      initLayersOnce(mapRef.current);
    }
  }, [locations, isMapReady, initLayersOnce]);

  return (
    <div className="relative w-full h-full bg-[#060d0e]">
      {/* Simulated node density control */}
      <div
        className="absolute top-2.5 right-2.5 z-[400] px-2 py-1 text-[#00f0ff] font-mono text-[10px] border border-[#00f0ff]/35 opacity-85 hover:opacity-100 transition-opacity"
        style={{
          backgroundColor: 'rgba(6, 13, 14, 0.88)',
          backdropFilter: 'blur(8px)',
        }}
      >
        <label className="flex items-center gap-1.5 cursor-pointer">
          <span className="uppercase tracking-wider text-cyber-yellow/90">
            Nodes
          </span>
          <input
            type="number"
            min={1}
            max={50}
            value={mockCount}
            onChange={(e) => {
              const next = parseInt(e.target.value, 10);
              if (!Number.isNaN(next)) {
                setMockCount(Math.max(1, Math.min(50, next)));
              }
            }}
            aria-label="Simulated node count"
            className="w-10 bg-black/60 text-[#00f0ff] border border-[#00f0ff]/40 text-[10px] px-1 py-0.5 focus:outline-none focus:border-cyber-yellow"
          />
        </label>
      </div>

      {/* Graceful interactive node matrix fallback when WebGL2 is unavailable */}
      {mapError && (
        <div
          className="absolute inset-0 z-20 flex flex-col justify-between p-6 pt-14 text-[#00f0ff] font-mono overflow-auto"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 50% 40%, rgba(0,240,255,0.08), rgba(6,13,14,0.96) 72%)',
          }}
        >
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 border border-cyber-yellow/40 bg-cyber-yellow/10 text-[10px] uppercase tracking-[0.16em] text-cyber-yellow mb-3">
              <span>Telemetry Fallback</span>
            </div>
            <p className="text-xs text-slate-300 max-w-md">{mapError}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 mt-5">
              {locations.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onMouseEnter={() => onUserHover(loc)}
                  onFocus={() => onUserHover(loc)}
                  onClick={() => onUserHover(loc)}
                  className="text-left p-3 border border-[#00f0ff]/25 bg-[#0c1614]/80 hover:border-cyber-yellow hover:bg-[#00f0ff]/10 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-cyber-yellow">
                    <span className="truncate">{loc.name || loc.id}</span>
                    <span className="text-[9px] text-cyber-green shrink-0">
                      {loc.ping ? `${loc.ping}ms` : 'SIM'}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#00f0ff]/75 mt-1">
                    {loc.lat.toFixed(2)}°, {loc.lng.toFixed(2)}°
                  </div>
                  <div className="text-[9px] text-slate-400 uppercase tracking-wider mt-0.5">
                    {loc.affiliation || 'NODE'} · {loc.status || 'ACTIVE'}
                  </div>
                </button>
              ))}
            </div>
          </div>
          <div className="text-[10px] text-slate-500 mt-4 pt-2 border-t border-white/10">
            Select or hover any relay node to trigger Target Scanner.
          </div>
        </div>
      )}

      {/* Loading indicator until map tiles bootstrap */}
      {!mapError && (isLoading || !isMapReady) && (
        <div
          className="absolute inset-0 z-10 flex flex-col items-center justify-center text-[#00f0ff] font-mono pointer-events-none"
          style={{ backgroundColor: 'rgba(6, 13, 14, 0.84)' }}
        >
          <div className="w-12 h-12 border-2 border-t-[#00f0ff] border-r-[#df00fe] border-b-[#fef851] border-l-transparent rounded-full animate-spin mb-3" />
          <div className="text-[11px] uppercase tracking-[0.2em]">
            Linking Dark Matter Grid
          </div>
          <div className="text-[10px] text-[#00f0ff]/60 mt-1">
            Calibrating telemetry layers...
          </div>
        </div>
      )}

      <div ref={mapContainer} className="w-full h-full" />

      {/* Top-left telemetry pill */}
      <div
        className="absolute top-2.5 left-2.5 z-[400] px-2 py-1 text-[10px] font-mono text-[#00f0ff] border border-[#00f0ff]/35 pointer-events-none"
        style={{
          backgroundColor: 'rgba(6, 13, 14, 0.84)',
          backdropFilter: 'blur(8px)',
        }}
      >
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-cyber-green animate-pulse" />
          <span className="tracking-wider">NODES: {locations.length}</span>
        </div>
      </div>

      {/* Subtle grid & scan reticle frame */}
      <div className="absolute inset-0 z-[390] pointer-events-none bg-[linear-gradient(0deg,rgba(0,240,255,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(0,240,255,0.035)_1px,transparent_1px)] bg-[size:44px_44px]" />
      <div className="absolute inset-0 z-[391] pointer-events-none overflow-hidden">
        <div className="w-full h-[1px] bg-gradient-to-r from-transparent via-[#00f0ff]/40 to-transparent animate-[mapScan_4.5s_ease-in-out_infinite]" />
      </div>

      <style>{`
        @keyframes mapScan {
          0%, 100% { transform: translateY(-4px); opacity: 0; }
          15%, 85% { opacity: 0.45; }
          50% { transform: translateY(60vh); opacity: 0.45; }
        }
      `}</style>
    </div>
  );
};

export default MapWindow;
