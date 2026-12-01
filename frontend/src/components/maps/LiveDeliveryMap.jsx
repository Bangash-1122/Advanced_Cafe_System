import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Layers, Navigation } from 'lucide-react';

const TILE_LAYERS = {
  dark: {
    label: 'Dark Ops',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
  },
  street: {
    label: 'Street Map',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
};

function createCustomMarkerIcon(type, label) {
  if (type === 'driver') {
    return L.divIcon({
      className: 'custom-driver-marker',
      html: `
        <div style="position:relative;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);">
          <div style="background:#f59e0b;color:#0f172a;font-size:10px;font-weight:800;padding:2px 8px;border-radius:9999px;white-space:nowrap;box-shadow:0 4px 12px rgba(245,158,11,0.5);margin-bottom:4px;border:1px solid rgba(255,255,255,0.4);">
            ${label}
          </div>
          <div style="width:18px;height:18px;border-radius:9999px;background:#f59e0b;border:3px solid #ffffff;box-shadow:0 0 0 6px rgba(245,158,11,0.3);"></div>
        </div>
      `,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });
  }

  if (type === 'cafe') {
    return L.divIcon({
      className: 'custom-cafe-marker',
      html: `
        <div style="position:relative;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-80%);">
          <div style="background:#10b981;color:#022c22;font-size:10px;font-weight:800;padding:2px 8px;border-radius:8px;white-space:nowrap;box-shadow:0 4px 12px rgba(16,185,129,0.4);margin-bottom:4px;">
            ${label}
          </div>
          <div style="width:14px;height:14px;border-radius:9999px;background:#10b981;border:2px solid #ecfdf5;"></div>
        </div>
      `,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });
  }

  return L.divIcon({
    className: 'custom-vendor-marker',
    html: `
      <div style="position:relative;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-80%);">
        <div style="background:#1e293b;color:#e2e8f0;font-size:10px;font-weight:700;padding:2px 7px;border-radius:6px;white-space:nowrap;border:1px solid #475569;box-shadow:0 4px 10px rgba(0,0,0,0.5);margin-bottom:3px;">
          ${label}
        </div>
        <div style="width:11px;height:11px;border-radius:9999px;background:#06b6d4;border:2px solid #ffffff;"></div>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export function LiveDeliveryMap({
  cafeHub,
  driver,
  vendors = [],
  recenterSignal = 0,
  isLiveGps = false,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const overlayGroupRef = useRef(null);
  const [tileMode, setTileMode] = useState('dark');

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const hubLatLng = cafeHub?.coordinates
      ? [cafeHub.coordinates[1], cafeHub.coordinates[0]]
      : [40.7224, -73.9982];

    const map = L.map(containerRef.current, {
      center: hubLatLng,
      zoom: 15,
      zoomControl: true,
      attributionControl: true,
    });

    const layer = L.tileLayer(TILE_LAYERS.dark.url, {
      attribution: TILE_LAYERS.dark.attribution,
      maxZoom: 19,
    }).addTo(map);

    const overlayGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    tileLayerRef.current = layer;
    overlayGroupRef.current = overlayGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      overlayGroupRef.current = null;
    };
  }, []);

  // Switch tile style dynamically
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const cfg = TILE_LAYERS[tileMode];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 19,
    }).addTo(map);
  }, [tileMode]);

  // Update GeoJSON markers & route polylines when MongoDB coordinates update
  useEffect(() => {
    const map = mapRef.current;
    const group = overlayGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    const boundsPoints = [];

    // 1. Cafe Hub
    if (cafeHub?.coordinates?.length === 2) {
      const hubPos = [cafeHub.coordinates[1], cafeHub.coordinates[0]];
      boundsPoints.push(hubPos);
      L.marker(hubPos, { icon: createCustomMarkerIcon('cafe', cafeHub.name || 'Café Luxe') })
        .bindPopup(`<b>${cafeHub.name}</b><br/>${cafeHub.address || 'Destination Hub'}`)
        .addTo(group);
    }

    // 2. Vendors (GeoJSON Points)
    vendors.forEach((v) => {
      const coords = v.location?.coordinates;
      if (!coords || coords.length !== 2) return;
      const pos = [coords[1], coords[0]];
      boundsPoints.push(pos);
      const distKm = v.distanceMeters ? `${(v.distanceMeters / 1000).toFixed(2)} km` : '';
      L.marker(pos, { icon: createCustomMarkerIcon('vendor', v.name) })
        .bindPopup(
          `<b>${v.name}</b><br/>${v.supplyType}<br/>${distKm ? `Mongo $geoNear: ${distKm}` : ''}`
        )
        .addTo(group);
    });

    // 3. Active Driver GeoJSON Location + Route History Polyline + Remaining Route Line
    if (driver?.location?.coordinates?.length === 2) {
      const driverPos = [driver.location.coordinates[1], driver.location.coordinates[0]];
      boundsPoints.push(driverPos);

      // Past GPS trail
      if (Array.isArray(driver.routeHistory) && driver.routeHistory.length > 1) {
        const trailLatLngs = driver.routeHistory.map(([lng, lat]) => [lat, lng]);
        L.polyline(trailLatLngs, {
          color: '#10b981',
          weight: 4,
          opacity: 0.85,
        }).addTo(group);
      }

      // Planned remaining route to Cafe Hub
      if (cafeHub?.coordinates?.length === 2) {
        const hubPos = [cafeHub.coordinates[1], cafeHub.coordinates[0]];
        L.polyline([driverPos, hubPos], {
          color: '#f59e0b',
          weight: 3,
          dashArray: '8, 8',
          opacity: 0.9,
        }).addTo(group);
      }

      L.marker(driverPos, {
        icon: createCustomMarkerIcon('driver', `${driver.vehicleCode} • ${driver.riderName.split(' ')[0]}`),
      })
        .bindPopup(
          `<b>${driver.riderName}</b> (${driver.vehicleCode})<br/>Status: ${driver.status}<br/>Speed: ${driver.speedKmh || 0} km/h`
        )
        .addTo(group);
    }

    if (recenterSignal > 0 && boundsPoints.length > 0) {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [45, 45], maxZoom: 16 });
    }
  }, [cafeHub, driver, vendors, recenterSignal]);

  // Initial fit bounds once data first arrives
  const initialFitDone = useRef(false);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || initialFitDone.current) return;
    if (!driver?.location?.coordinates || !cafeHub?.coordinates) return;
    const pts = [
      [cafeHub.coordinates[1], cafeHub.coordinates[0]],
      [driver.location.coordinates[1], driver.location.coordinates[0]],
    ];
    vendors.forEach((v) => {
      if (v.location?.coordinates?.length === 2) {
        pts.push([v.location.coordinates[1], v.location.coordinates[0]]);
      }
    });
    map.fitBounds(L.latLngBounds(pts), { padding: [42, 42], maxZoom: 16 });
    initialFitDone.current = true;
  }, [cafeHub, driver, vendors]);

  return (
    <div className="relative w-full h-[360px] rounded-2xl overflow-hidden border border-slate-800 bg-slate-950">
      <div ref={containerRef} className="w-full h-full z-0" />

      {/* Top Left Live Status Pill */}
      <div className="absolute top-3 left-14 z-[400] flex items-center gap-2 pointer-events-none">
        <span className="px-3 py-1 rounded-full bg-slate-900/90 border border-slate-700/80 text-[11px] font-bold text-slate-200 backdrop-blur-md flex items-center gap-1.5 shadow-lg">
          <span
            className={`w-2 h-2 rounded-full ${
              isLiveGps ? 'bg-emerald-400 animate-ping' : 'bg-amber-400 animate-pulse'
            }`}
          />
          {isLiveGps ? 'Device GPS Stream Active' : 'MongoDB 2dsphere Live Map'}
        </span>
      </div>

      {/* Top Right Map Layer Switcher */}
      <div className="absolute top-3 right-3 z-[400] flex items-center gap-1.5 bg-slate-900/90 border border-slate-700/80 rounded-xl p-1 backdrop-blur-md shadow-lg">
        <Layers className="w-3.5 h-3.5 text-amber-400 ml-1.5" />
        {Object.entries(TILE_LAYERS).map(([key, cfg]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTileMode(key)}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
              tileMode === key
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {cfg.label}
          </button>
        ))}
      </div>

      {/* Bottom Right Coordinate Legend */}
      {driver?.location?.coordinates && (
        <div className="absolute bottom-3 left-3 z-[400] px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-[10px] text-slate-300 backdrop-blur-md flex items-center gap-2 shadow-lg">
          <Navigation className="w-3 h-3 text-amber-400" />
          <span>
            GPS: {driver.location.coordinates[1].toFixed(5)},{' '}
            {driver.location.coordinates[0].toFixed(5)}
          </span>
        </div>
      )}
    </div>
  );
}
