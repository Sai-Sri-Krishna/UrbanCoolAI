import React, { useEffect, useRef, useCallback } from "react";
import { MapContainer, TileLayer, useMap, GeoJSON } from "react-leaflet";
import L from "leaflet";
import "leaflet.heat";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// ── Build GeoJSON polygon for a zone (organic blob shape) ────────────────────
function buildZoneGeoJSON(zones) {
  return {
    type: "FeatureCollection",
    features: zones.map(z => ({
      type: "Feature",
      properties: { id: z.id, name: z.name, lst: z.current_lst },
      geometry: {
        type: "Polygon",
        coordinates: [generateBlob(z.lat, z.lng, 0.035)],
      },
    })),
  };
}

function generateBlob(lat, lng, r) {
  const pts = 14;
  const coords = [];
  // Use zone id as seed for consistent shape
  for (let i = 0; i <= pts; i++) {
    const angle = (i / pts) * 2 * Math.PI;
    const jitter = 0.75 + ((Math.sin(angle * 3 + lat * 10) * 0.5 + 0.5) * 0.5);
    const dr = r * jitter;
    coords.push([lng + dr * Math.sin(angle), lat + dr * Math.cos(angle)]);
  }
  coords[coords.length - 1] = coords[0];
  return coords;
}

function lstToColor(lst) {
  if (lst >= 46) return { fill: "#ef4444", stroke: "#dc2626" };
  if (lst >= 44) return { fill: "#f97316", stroke: "#ea580c" };
  if (lst >= 42) return { fill: "#eab308", stroke: "#ca8a04" };
  if (lst >= 38) return { fill: "#86efac", stroke: "#22c55e" };
  return              { fill: "#38bdf8", stroke: "#0ea5e9" };
}

// ── Heatmap layer ─────────────────────────────────────────────────────────────
function generateHeatPoints(zones, simulationResult) {
  if (!zones || zones.length === 0) return [];
  const points = [];
  zones.forEach(zone => {
    const isSim = simulationResult?.zone_id === zone.id;
    const intensityScale = isSim
      ? Math.max(0.12, 1 - Math.abs(simulationResult.delta_t) / 12)
      : 1.0;
    const base = zone.base_lst >= 46 ? 1.0 : zone.base_lst >= 44 ? 0.85
               : zone.base_lst >= 42 ? 0.70 : zone.base_lst >= 40 ? 0.55 : 0.40;
    for (let i = 0; i < 32; i++) {
      const r = Math.random() * 0.038;
      const a = Math.random() * 2 * Math.PI;
      points.push([
        zone.lat + r * Math.cos(a), zone.lng + r * Math.sin(a),
        Math.max(0.05, base * intensityScale * (1 - r/0.038*0.5) * (0.6 + Math.random()*0.4)),
      ]);
    }
    for (let i = 0; i < 12; i++) {
      const r = 0.038 + Math.random() * 0.04;
      const a = Math.random() * 2 * Math.PI;
      points.push([
        zone.lat + r * Math.cos(a), zone.lng + r * Math.sin(a),
        Math.max(0.04, base * intensityScale * 0.3 * Math.random()),
      ]);
    }
  });
  return points;
}

function HeatLayer({ zones, simulationResult }) {
  const map = useMap();
  const ref = useRef(null);
  useEffect(() => {
    const pts = generateHeatPoints(zones, simulationResult);
    if (pts.length === 0) { ref.current?.remove(); ref.current = null; return; }
    if (ref.current) { ref.current.setLatLngs(pts); }
    else {
      ref.current = L.heatLayer(pts, {
        radius: 48, blur: 38, maxZoom: 14, max: 1.0,
        gradient: { 0:"#00000000", 0.25:"#ff8c0066", 0.5:"#ff4500cc", 0.72:"#ff2000ff", 0.88:"#ff5500ff", 1:"#ffffffff" },
      }).addTo(map);
    }
    return () => { ref.current?.remove(); ref.current = null; };
  }, [zones, simulationResult, map]);
  return null;
}

// ── Zone label markers ────────────────────────────────────────────────────────
function ZoneMarkers({ zones, selectedZone, simulationResult, onZoneSelect }) {
  const map = useMap();
  const refs = useRef([]);
  useEffect(() => {
    refs.current.forEach(m => m.remove()); refs.current = [];
    if (!zones?.length) return;
    zones.forEach(zone => {
      const isSim = simulationResult?.zone_id === zone.id;
      const lst   = isSim ? simulationResult.simulated_lst : zone.current_lst;
      const isSel = selectedZone?.id === zone.id;
      const { fill } = lstToColor(lst);
      const icon = L.divIcon({
        className: "",
        html: `<div style="display:flex;flex-direction:column;align-items:center;cursor:pointer;">
          <div style="background:rgba(9,10,15,0.92);border:1.5px solid ${isSel?"#38bdf8":fill};border-radius:10px;padding:5px 10px;font-family:Inter,sans-serif;box-shadow:0 0 14px ${fill}55,0 4px 16px rgba(0,0,0,0.5);white-space:nowrap;">
            <div style="font-size:11px;font-weight:700;color:#fff;">${zone.name}</div>
            <div style="display:flex;align-items:center;gap:5px;margin-top:2px;">
              <span style="width:6px;height:6px;border-radius:50%;background:${fill};display:inline-block;"></span>
              <span style="font-size:11px;font-weight:800;color:${fill};font-variant-numeric:tabular-nums;">${lst.toFixed(1)}°C</span>
              ${isSim?"<span style='font-size:10px;'>❄️</span>":""}
            </div>
          </div>
          <div style="width:2px;height:6px;background:${fill};opacity:0.5;"></div>
          <div style="width:5px;height:5px;border-radius:50%;background:${fill};box-shadow:0 0 6px ${fill};"></div>
        </div>`,
        iconAnchor: [50, 48], iconSize: [100, 48],
      });
      const m = L.marker([zone.lat, zone.lng], { icon, zIndexOffset: 200 }).addTo(map);
      m.on("click", () => onZoneSelect(zone));
      refs.current.push(m);
    });
    return () => refs.current.forEach(m => m.remove());
  }, [zones, selectedZone, simulationResult, map, onZoneSelect]);
  return null;
}

// ── Fly to searched city ──────────────────────────────────────────────────────
function FlyTo({ city }) {
  const map = useMap();
  useEffect(() => {
    if (!city) return;
    const isCompact = city.name && (
      city.name.includes("Gachibowli") ||
      city.name.includes("Madhapur") ||
      city.name.includes("Bandra") ||
      city.name.includes("Koramangala") ||
      city.name.includes("Connaught")
    );
    const zoomLevel = isCompact ? 12.5 : 10;
    map.flyTo([city.lat, city.lng], zoomLevel, { duration: 1.5, easeLinearity: 0.2 });
  }, [city, map]);
  return null;
}

// ── Map click → nearest zone ──────────────────────────────────────────────────
function ClickHandler({ zones, onZoneSelect }) {
  const map = useMap();
  useEffect(() => {
    if (!zones?.length) return;
    const fn = e => {
      const { lat, lng } = e.latlng;
      let best = null, minD = Infinity;
      zones.forEach(z => {
        const d = Math.hypot(lat - z.lat, lng - z.lng);
        if (d < minD) { minD = d; best = z; }
      });
      if (best && minD < 0.08) onZoneSelect(best);
    };
    map.on("click", fn);
    return () => map.off("click", fn);
  }, [map, zones, onZoneSelect]);
  return null;
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function HeatMap({ zones, selectedZone, onZoneSelect, simulationResult, flyToCity, showHeat = true, onBackToGlobe }) {
  const geoData = zones?.length ? buildZoneGeoJSON(zones) : null;

  const styleFeature = useCallback((feature) => {
    const { lst, id } = feature.properties;
    const { fill, stroke } = lstToColor(lst);
    const isSel = selectedZone?.id === id;
    const isSim = simulationResult?.zone_id === id;
    return {
      fillColor: fill, color: isSel ? "#38bdf8" : stroke,
      weight: isSel ? 2.5 : 1.2,
      fillOpacity: isSim ? 0.55 : 0.30,
      opacity: 0.85, dashArray: isSim ? null : "5 4",
    };
  }, [selectedZone, simulationResult]);

  const onEachFeature = useCallback((feature, layer) => {
    layer.on({ click: () => onZoneSelect(zones.find(z => z.id === feature.properties.id)) });
  }, [zones, onZoneSelect]);

  return (
    <MapContainer
      center={[20.5937, 78.9629]}
      zoom={5}
      minZoom={2}
      maxZoom={19}
      maxBounds={[[-85, -180], [85, 180]]}
      maxBoundsViscosity={0.7}
      worldCopyJump={true}
      style={{ height: "100%", width: "100%" }}
      zoomControl={false}
      attributionControl={false}
    >
      {/* Free OSM tiles + CSS dark filter — no API key ever */}
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        minZoom={2}
        maxZoom={19}
        className="dark-tiles"
      />
      {zones?.length > 0 && (
        <>
          {showHeat && <HeatLayer zones={zones} simulationResult={simulationResult} />}
          {geoData && (
            <GeoJSON
              key={JSON.stringify(zones.map(z => z.current_lst))}
              data={geoData}
              style={styleFeature}
              onEachFeature={onEachFeature}
            />
          )}
          <ZoneMarkers
            zones={zones} selectedZone={selectedZone}
            simulationResult={simulationResult} onZoneSelect={onZoneSelect}
          />
          <ClickHandler zones={zones} onZoneSelect={onZoneSelect} />
        </>
      )}
      {flyToCity && <FlyTo city={flyToCity} />}
    </MapContainer>
  );
}


