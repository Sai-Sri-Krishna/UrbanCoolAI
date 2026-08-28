import React, { useState, useCallback, useEffect } from "react";
import GlobeMap from "./components/GlobeMap";
import HeatMap from "./components/HeatMap";
import SearchBar from "./components/SearchBar";
import ControlDrawer from "./components/ControlDrawer";
import VoiceAssistant from "./components/VoiceAssistant";

// ── Zone generator for any city ───────────────────────────────────────────────
function generateZonesForCity(city) {
  const absLat = Math.abs(city.lat);
  const latRad = (absLat * Math.PI) / 180;
  const lngScale = 1 / Math.max(0.2, Math.cos(latRad));

  // 1. Cold / Polar Climate Detection (lat >= 55° or known cold regions)
  const isColdClimate = absLat >= 55 || (city.name && (
    city.name.includes("Reykjavik") || city.name.includes("Yakutsk") ||
    city.name.includes("Nuuk") || city.name.includes("Antarctica") ||
    city.name.includes("Tromsø") || city.name.includes("Anchorage") ||
    city.name.includes("Iceland") || city.name.includes("Greenland")
  ));

  if (isColdClimate) {
    return [{
      id: 1,
      name: `${city.name ? city.name.split(',')[0] : 'Central'} Cold Climate Zone`,
      base_lst: 8.5,
      current_lst: 8.5,
      vegetation_cover: 45.0,
      albedo_coefficient: 0.35,
      water_body_area: 25.0,
      building_density: 28.0,
      lat: city.lat,
      lng: city.lng,
      climate_type: "cold",
    }];
  }

  // 2. Uniformly Hot Desert Metros (e.g. Dubai, Riyadh, Abu Dhabi, Kuwait)
  const isUniformlyHot = city.name && (
    city.name.includes("Dubai") || city.name.includes("Riyadh") ||
    city.name.includes("Abu Dhabi") || city.name.includes("Doha") ||
    city.name.includes("Kuwait") || city.name.includes("Muscat")
  );

  if (isUniformlyHot) {
    return [{
      id: 1,
      name: `${city.name.split(',')[0]} Main Urban Heat Zone`,
      base_lst: 45.8,
      current_lst: 45.8,
      vegetation_cover: 8.0,
      albedo_coefficient: 0.15,
      water_body_area: 4.0,
      building_density: 85.0,
      lat: city.lat,
      lng: city.lng,
      climate_type: "extreme_hot",
    }];
  }

  // 3. Compact Neighborhood / Specific District (e.g. Gachibowli, Bandra, Madhapur)
  const isCompact = city.name && (
    city.name.includes("Gachibowli") || city.name.includes("Madhapur") ||
    city.name.includes("Bandra") || city.name.includes("Koramangala") ||
    city.name.includes("Connaught")
  );

  if (isCompact) {
    return [{
      id: 1,
      name: `${city.name.split(',')[0]} Core Zone`,
      base_lst: 44.5,
      current_lst: 44.5,
      vegetation_cover: 12.0,
      albedo_coefficient: 0.16,
      water_body_area: 6.0,
      building_density: 78.0,
      lat: city.lat,
      lng: city.lng,
      climate_type: "district",
    }];
  }

  // 4. Diverse Metros — Latitude-based LST Scaling
  // Tropical (<23.5°): ~45°C | Subtropical (23.5-40°): ~36°C | Temperate (40-55°): ~23°C
  const baseTemp = absLat < 23.5 ? 45.0 : absLat < 40 ? 36.0 : 23.0;

  const baseOffsets = [
    { dx: 0.000, dy: 0.000, density: 82, veg: 10, offset: 1.5, name: "Central Core" },
    { dx: 0.055, dy: 0.045, density: 76, veg: 14, offset: 0.2, name: "North Zone" },
    { dx: -0.050, dy: 0.038, density: 78, veg: 12, offset: -0.2, name: "West Zone" },
    { dx: 0.038, dy: -0.055, density: 68, veg: 22, offset: -1.9, name: "East Zone" },
    { dx: -0.045, dy: -0.048, density: 60, veg: 30, offset: -3.5, name: "South Zone" },
  ];

  const scale = 0.80;

  return baseOffsets.map((o, i) => {
    const lstVal = parseFloat((baseTemp + o.offset).toFixed(1));
    return {
      id: i + 1,
      name: o.name,
      base_lst: lstVal,
      current_lst: lstVal,
      vegetation_cover: o.veg + Math.random() * 4,
      albedo_coefficient: 0.12 + Math.random() * 0.08,
      water_body_area: 3 + Math.random() * 10,
      building_density: o.density + Math.random() * 4,
      lat: city.lat + (o.dx * scale) + (Math.random() - 0.5) * 0.005,
      lng: city.lng + (o.dy * scale * lngScale) + (Math.random() - 0.5) * 0.005,
      climate_type: baseTemp > 40 ? "hot" : baseTemp > 30 ? "moderate" : "cool",
    };
  });
}

function runLocalSim(zones, req) {
  const zone = zones.find(z => z.id === req.zone_id);
  if (!zone) return null;
  const dT = -(0.08 * req.delta_vegetation + 0.05 * req.delta_albedo + 0.03 * req.delta_water);
  const lst = parseFloat(Math.max(28, zone.base_lst + dT).toFixed(2));
  return {
    zone_id: zone.id, zone_name: zone.name,
    base_lst: zone.base_lst, simulated_lst: lst,
    delta_t: parseFloat(dT.toFixed(2)),
    breakdown: {
      vegetation_cooling: parseFloat((-0.08 * req.delta_vegetation).toFixed(2)),
      albedo_cooling: parseFloat((-0.05 * req.delta_albedo).toFixed(2)),
      water_cooling: parseFloat((-0.03 * req.delta_water).toFixed(2)),
    },
  };
}

// ── Floating map toolbar ──────────────────────────────────────────────────────
function MapToolbar({ onShowSimulator, showingSimulator, showHeat, onToggleHeat, onBackToGlobe, isMobile }) {
  const btn = (active, onClick, children, tip) => (
    <button onClick={onClick} title={tip} style={{
      width: isMobile ? 36 : 40, height: isMobile ? 36 : 40,
      borderRadius: 11, cursor: "pointer", outline: "none",
      background: active ? "rgba(56,189,248,0.22)" : "rgba(8,10,18,0.92)",
      backdropFilter: "blur(14px)",
      border: `1px solid ${active ? "rgba(56,189,248,0.5)" : "rgba(255,255,255,0.1)"}`,
      color: active ? "#38bdf8" : "#94a3b8",
      display: "flex", alignItems: "center", justifyContent: "center",
      transition: "all 0.15s",
      boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
    }}>{children}</button>
  );

  return (
    <div style={{
      position: "absolute",
      top: isMobile ? 64 : "50%",
      right: isMobile ? 12 : 16,
      transform: isMobile ? "none" : "translateY(-50%)",
      zIndex: 400,
      display: "flex",
      flexDirection: isMobile ? "row" : "column",
      gap: 8,
    }}>
      {/* Back to globe */}
      {btn(false, onBackToGlobe,
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>,
        "Back to globe"
      )}
      {/* Toggle heatmap */}
      {btn(showHeat, onToggleHeat,
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polygon points="12,2 2,7 12,12 22,7" />
          <polyline points="2,17 12,22 22,17" />
          <polyline points="2,12 12,17 22,12" />
        </svg>,
        showHeat ? "Hide heatmap" : "Show heatmap"
      )}
      {/* Toggle simulator (desktop side panel toggle) */}
      {!isMobile && btn(showingSimulator, onShowSimulator,
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="3" />
          <path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83" />
        </svg>,
        "Cooling Simulator"
      )}
    </div>
  );
}

// ── Desktop analysis panel ────────────────────────────────────────────────────
function AnalysisPanel({ city, zones, selectedZone, onZoneSelect, simResult }) {
  return (
    <div style={{
      width: 300, flexShrink: 0,
      background: "linear-gradient(180deg,#0a1020 0%,#070b14 100%)",
      borderLeft: "1px solid rgba(255,255,255,0.05)",
      display: "flex", flexDirection: "column", overflow: "hidden",
    }}>
      <div style={{ padding: "18px 16px 14px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <span style={{ fontSize: 20 }}>🏙️</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{
              fontWeight: 800, fontSize: 14, color: "#fff", margin: 0, fontFamily: "Inter,sans-serif",
              whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"
            }}>{city?.name?.split(",")[0]}</p>
            <p style={{ fontSize: 10, color: "#475569", margin: 0, fontFamily: "Inter,sans-serif" }}>
              {city?.name?.split(",").slice(1, 3).join(",").trim()}
            </p>
          </div>
          <span style={{
            fontSize: 10, padding: "2px 8px", borderRadius: 99,
            background: "rgba(0,212,106,0.1)", color: "#00d46a",
            border: "1px solid rgba(0,212,106,0.2)", fontWeight: 600, fontFamily: "Inter,sans-serif"
          }}>● LIVE</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7, marginTop: 10 }}>
          {[
            { label: "Peak LST", value: zones[0]?.base_lst.toFixed(1) + "°C", color: "#ef4444" },
            { label: "Zones", value: zones.length + " areas", color: "#38bdf8" },
            { label: "Avg Density", value: Math.round(zones.reduce((a, z) => a + z.building_density, 0) / zones.length) + "%", color: "#f97316" },
            { label: "Avg Green", value: Math.round(zones.reduce((a, z) => a + z.vegetation_cover, 0) / zones.length) + "%", color: "#22c55e" },
          ].map(({ label, value, color }) => (
            <div key={label} style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: "8px 10px", border: "1px solid rgba(255,255,255,0.05)" }}>
              <p style={{ fontSize: 9, color: "#475569", margin: "0 0 2px", textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: "Inter,sans-serif" }}>{label}</p>
              <p style={{ fontSize: 14, fontWeight: 700, color, margin: 0, fontFamily: "JetBrains Mono,monospace" }}>{value}</p>
            </div>
          ))}
        </div>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: "12px" }}>
        <p style={{ fontSize: 10, color: "#334155", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8, fontFamily: "Inter,sans-serif" }}>🔥 Heat Zones</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          {zones.map(z => {
            const isSel = selectedZone?.id === z.id, isSim = simResult?.zone_id === z.id;
            const lst = isSim ? simResult.simulated_lst : z.current_lst;
            const color = lst >= 46 ? "#ef4444" : lst >= 44 ? "#f97316" : lst >= 42 ? "#eab308" : lst >= 38 ? "#86efac" : "#38bdf8";
            return (
              <div key={z.id} onClick={() => onZoneSelect(z)} style={{
                background: isSel ? "rgba(56,189,248,0.07)" : "rgba(255,255,255,0.025)",
                border: `1px solid ${isSel ? "rgba(56,189,248,0.25)" : "rgba(255,255,255,0.05)"}`,
                borderRadius: 10, padding: "9px 11px", cursor: "pointer",
                display: "flex", alignItems: "center", gap: 9, transition: "all 0.15s",
              }}>
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: color, flexShrink: 0, boxShadow: `0 0 6px ${color}` }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontWeight: 600, fontSize: 12, color: "#e2e8f0", margin: 0, fontFamily: "Inter,sans-serif" }}>{z.name}</p>
                  <p style={{ fontSize: 10, color: "#475569", margin: 0, fontFamily: "Inter,sans-serif" }}>
                    {z.building_density.toFixed(0)}% density · {z.vegetation_cover.toFixed(0)}% green
                  </p>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <p style={{ fontWeight: 800, fontSize: 13, color, margin: 0, fontFamily: "JetBrains Mono,monospace" }}>{lst.toFixed(1)}°C</p>
                  {isSim && simResult.delta_t < 0 && <p style={{ fontSize: 10, color: "#00d46a", margin: 0 }}>↓{Math.abs(simResult.delta_t).toFixed(1)}°</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Welcome hint ──────────────────────────────────────────────────────────────
function WelcomeHint({ onCitySelect, isMobile }) {
  const defaultCities = [
    { name: "Mumbai, India", country: "India", lat: 19.0760, lng: 72.8777, code: "in" },
    { name: "London, UK", country: "UK", lat: 51.5074, lng: -0.1278, code: "gb" },
    { name: "New York, USA", country: "USA", lat: 40.7128, lng: -74.0060, code: "us" },
    { name: "Dubai, UAE", country: "UAE", lat: 25.2048, lng: 55.2708, code: "ae" },
    { name: "Tokyo, Japan", country: "Japan", lat: 35.6762, lng: 139.6503, code: "jp" },
  ];

  return (
    <div style={{
      position: "absolute",
      bottom: isMobile ? "10%" : 20,
      left: "50%",
      transform: "translateX(-50%)",
      zIndex: 400,
      textAlign: "center",
      pointerEvents: "auto",
      width: isMobile ? "92vw" : "auto",
      maxWidth: 480,
    }}>
      <div style={{
        background: "rgba(6,8,16,0.88)", backdropFilter: "blur(20px)",
        border: "1px solid rgba(255,255,255,0.1)", borderRadius: 20,
        padding: isMobile ? "12px 16px" : "16px 24px",
        boxShadow: "0 12px 40px rgba(0,0,0,0.65)",
        display: "flex", flexDirection: "column", alignItems: "center", gap: isMobile ? 8 : 10,
      }}>
        {/* Logo as attached image */}
        <div style={{ display: "flex", alignItems: "center", gap: isMobile ? 10 : 14 }}>
          <img
            src="/logo.jpg"
            alt="UrbanCool AI Logo"
            style={{
              width: isMobile ? 38 : 48,
              height: isMobile ? 38 : 48,
              borderRadius: "50%",
              objectFit: "cover",
              border: "2px solid rgba(56,189,248,0.5)",
              boxShadow: "0 0 20px rgba(56,189,248,0.35)",
            }}
          />
          <div style={{ textAlign: "left" }}>
            <h1 style={{ fontWeight: 800, fontSize: isMobile ? 16 : 19, color: "#fff", margin: 0, fontFamily: "Inter,sans-serif", letterSpacing: "-0.02em" }}>
              UrbanCool AI
            </h1>
            <p style={{ fontSize: isMobile ? 10 : 11, color: "#94a3b8", margin: "2px 0 0", fontFamily: "Inter,sans-serif" }}>
              Urban Heat Analytics & Simulation Platform
            </p>
          </div>
        </div>

        <p style={{ fontSize: isMobile ? 11 : 12, color: "#64748b", margin: 0, fontFamily: "Inter,sans-serif" }}>
          Select a city below to analyze urban heat stress:
        </p>

        {/* Location Chips */}
        <div style={{ display: "flex", gap: isMobile ? 6 : 8, justifyContent: "center", flexWrap: "wrap" }}>
          {defaultCities.map(c => (
            <button
              key={c.name}
              onClick={() => onCitySelect(c)}
              style={{
                fontSize: isMobile ? 11 : 12,
                fontWeight: 600,
                padding: isMobile ? "4px 10px" : "5px 12px",
                borderRadius: 99,
                background: "rgba(56,189,248,0.10)",
                color: "#38bdf8",
                border: "1px solid rgba(56,189,248,0.25)",
                fontFamily: "Inter,sans-serif",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 5,
                transition: "all 0.2s",
                boxShadow: "0 2px 10px rgba(0,0,0,0.3)",
              }}
            >
              <img
                src={`https://flagcdn.com/20x15/${c.code}.png`}
                width="14"
                height="10"
                alt={c.country}
                style={{ borderRadius: 2, objectFit: "cover" }}
              />
              <span>{c.name.split(",")[0]}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [city, setCity] = useState(null);   // null = globe mode
  const [zones, setZones] = useState([]);
  const [selectedZone, setSelectedZone] = useState(null);
  const [simResult, setSimResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showSimPanel, setShowSimPanel] = useState(false);
  const [showHeat, setShowHeat] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [mapVisible, setMapVisible] = useState(false);
  const [screenWidth, setScreenWidth] = useState(typeof window !== "undefined" ? window.innerWidth : 1024);

  useEffect(() => {
    const handleResize = () => setScreenWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const isMobile = screenWidth < 768;

  const handleCitySelect = useCallback((cityData) => {
    const newZones = generateZonesForCity(cityData);
    setCity(cityData);
    setZones(newZones);
    setSelectedZone(newZones[0]);
    setSimResult(null);
    setIsSearching(false);
    if (isMobile) setDrawerOpen(true);
    setTimeout(() => setMapVisible(true), 1800);
  }, [isMobile]);

  const handleBackToGlobe = useCallback(() => {
    setMapVisible(false);
    setCity(null);
    setZones([]);
    setSelectedZone(null);
    setSimResult(null);
    setDrawerOpen(false);
    setShowSimPanel(false);
  }, []);

  const handleZoneSelect = useCallback((zone) => {
    setSelectedZone(zone);
    if (isMobile) setDrawerOpen(true);
  }, [isMobile]);

  const handleSimulate = useCallback(async (req) => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/simulate", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(req),
      });
      if (res.ok) {
        const data = await res.json();
        setSimResult(data);
        setZones(prev => prev.map(z => z.id === data.zone_id ? { ...z, current_lst: data.simulated_lst } : z));
        setIsLoading(false); return;
      }
    } catch (_) { }
    await new Promise(r => setTimeout(r, 700));
    const result = runLocalSim(zones, req);
    if (result) {
      setSimResult(result);
      setZones(prev => prev.map(z => z.id === result.zone_id ? { ...z, current_lst: result.simulated_lst } : z));
    }
    setIsLoading(false);
  }, [zones]);

  const drawerProps = {
    zones, selectedZone, onZoneSelect: handleZoneSelect,
    onSimulate: handleSimulate, isLoading,
    isMobile, mobileOpen: drawerOpen,
    onMobileClose: () => setDrawerOpen(p => !p),
    city, simResult,
  };

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden", background: "#000008" }}>

      {/* ── Map container ── */}
      <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>

        {/* GLOBE — shown while no city selected */}
        <div style={{
          position: "absolute", inset: 0,
          opacity: mapVisible ? 0 : 1,
          transition: "opacity 0.7s ease",
          pointerEvents: mapVisible ? "none" : "all",
          zIndex: mapVisible ? 0 : 1,
        }}>
          <GlobeMap
            zones={[]}
            selectedZone={null}
            onZoneSelect={() => { }}
            simulationResult={null}
            flyToCity={city}
            isSearching={isSearching}
            showHeat={true}
            onBackToGlobe={handleBackToGlobe}
          />
        </div>

        {/* LEAFLET MAP — fades in after city zoom completes */}
        <div style={{
          position: "absolute", inset: 0,
          opacity: mapVisible ? 1 : 0,
          transition: "opacity 0.7s ease",
          pointerEvents: mapVisible ? "all" : "none",
          zIndex: mapVisible ? 1 : 0,
        }}>
          {city && (
            <HeatMap
              zones={zones}
              selectedZone={selectedZone}
              onZoneSelect={handleZoneSelect}
              simulationResult={simResult}
              flyToCity={city}
              showHeat={showHeat}
              onBackToGlobe={handleBackToGlobe}
            />
          )}
        </div>

        {/* Search bar — always on top */}
        <SearchBar
          onCitySelect={handleCitySelect}
          isAnalysed={mapVisible}
          cityName={city?.name}
          onSearchStateChange={active => {
            setIsSearching(active);
            if (!active && !city) setMapVisible(false);
          }}
        />

        {/* Toolbar — map mode */}
        {mapVisible && zones.length > 0 && (
          <MapToolbar
            onShowSimulator={() => setShowSimPanel(p => !p)}
            showingSimulator={showSimPanel}
            showHeat={showHeat}
            onToggleHeat={() => setShowHeat(p => !p)}
            onBackToGlobe={handleBackToGlobe}
            isMobile={isMobile}
          />
        )}

        {/* Welcome hint — globe mode only */}
        {!city && !isSearching && <WelcomeHint onCitySelect={handleCitySelect} isMobile={isMobile} />}

        {/* Simulation toast — positioned at top for mobile, bottom for desktop */}
        {simResult && mapVisible && (
          <div className="animate-fade-in" style={{
            position: "absolute",
            top: isMobile ? 68 : "auto",
            bottom: isMobile ? "auto" : 20,
            left: "50%", transform: "translateX(-50%)",
            zIndex: 450,
            background: "rgba(8,11,20,0.95)", backdropFilter: "blur(14px)",
            borderRadius: 12, padding: isMobile ? "8px 14px" : "10px 18px",
            border: "1px solid rgba(0,212,106,0.3)",
            display: "flex", alignItems: "center", gap: isMobile ? 8 : 12,
            whiteSpace: "nowrap", maxWidth: "90vw", overflow: "hidden",
            boxShadow: "0 8px 32px rgba(0,0,0,0.6)",
          }}>
            <span>❄️</span>
            <span style={{ fontSize: isMobile ? 12 : 13, color: "#fff", fontWeight: 700, fontFamily: "Inter,sans-serif" }}>{simResult.zone_name}:</span>
            <span style={{ fontSize: isMobile ? 12 : 13, color: "#00d46a", fontWeight: 800, fontFamily: "JetBrains Mono,monospace" }}>
              -{Math.abs(simResult.delta_t).toFixed(1)}°C
            </span>
            {!isMobile && (
              <span style={{ fontSize: 11, color: "#475569", fontFamily: "Inter,sans-serif" }}>
                (Veg {simResult.breakdown.vegetation_cooling}° + Roof {simResult.breakdown.albedo_cooling}° + Water {simResult.breakdown.water_cooling}°)
              </span>
            )}
            <button onClick={() => setSimResult(null)}
              style={{ background: "none", border: "none", color: "#475569", cursor: "pointer", marginLeft: 4 }}>✕</button>
          </div>
        )}

        {/* Mobile: drawer + voice */}
        {isMobile && mapVisible && zones.length > 0 && <ControlDrawer {...drawerProps} />}
        {isMobile && mapVisible && zones.length > 0 && <VoiceAssistant selectedZone={selectedZone} isMobile={isMobile} drawerOpen={drawerOpen} />}
      </div>

      {/* Desktop: Analysis panel */}
      {!isMobile && mapVisible && zones.length > 0 && (
        <AnalysisPanel city={city} zones={zones} selectedZone={selectedZone}
          onZoneSelect={handleZoneSelect} simResult={simResult} />
      )}

      {/* Desktop: Simulator panel */}
      {!isMobile && showSimPanel && mapVisible && zones.length > 0 && (
        <div style={{
          width: 280, flexShrink: 0,
          background: "linear-gradient(180deg,#0a1020 0%,#070b14 100%)",
          borderLeft: "1px solid rgba(255,255,255,0.05)", overflow: "hidden"
        }}>
          <ControlDrawer {...drawerProps} />
        </div>
      )}
      {!isMobile && mapVisible && zones.length > 0 && <VoiceAssistant selectedZone={selectedZone} isMobile={false} drawerOpen={false} />}
    </div>
  );
}
