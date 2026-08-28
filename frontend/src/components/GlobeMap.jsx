import React, { useRef, useEffect, useState } from "react";
import Globe from "react-globe.gl";

function wToColor(w, a = 0.9) {
  if (w >= 0.93) return `rgba(239,68,68,${a})`;
  if (w >= 0.82) return `rgba(249,115,22,${a})`;
  if (w >= 0.68) return `rgba(234,179,8,${a})`;
  if (w >= 0.50) return `rgba(134,239,172,${a})`;
  return `rgba(56,189,248,${a})`;
}

function lstToW(lst) {
  return Math.max(0.1, Math.min(1.0, (lst - 28) / 22));
}

export default function GlobeMap({
  zones, selectedZone, onZoneSelect, simulationResult,
  flyToCity, isSearching, onBackToGlobe,
}) {
  const globeRef = useRef();
  const [dims, setDims] = useState({ w: window.innerWidth, h: window.innerHeight });
  const rotating = useRef(true);
  const zoomOutCount = useRef(0);
  const lastDistance = useRef(null);

  // Responsive resize
  useEffect(() => {
    const fn = () => setDims({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);

  // On mount: init controls & start rotation
  useEffect(() => {
    if (!globeRef.current) return;
    const ctrl = globeRef.current.controls();
    ctrl.autoRotate      = true;
    ctrl.autoRotateSpeed = 0.55;
    ctrl.enableZoom      = true;
    ctrl.enablePan       = false;
    ctrl.minDistance     = 120;   // don't zoom too close
    ctrl.maxDistance     = 800;   // don't zoom too far out
    rotating.current     = true;
    // Start at nice world view of the globe
    globeRef.current.pointOfView({ lat: 22, lng: 78, altitude: 2.4 }, 0);
  }, []);

  // Listen to camera controls zoom out
  useEffect(() => {
    if (!globeRef.current) return;
    const ctrl = globeRef.current.controls();

    const handleControlChange = () => {
      if (!ctrl) return;
      const currentDist = ctrl.getDistance ? ctrl.getDistance() : null;
      if (currentDist !== null && lastDistance.current !== null) {
        if (currentDist - lastDistance.current > 15) {
          zoomOutCount.current += 1;
          if (zoomOutCount.current >= 5) {
            zoomOutCount.current = 0;
            if (onBackToGlobe) onBackToGlobe();
          }
        }
      }
      if (currentDist !== null) {
        lastDistance.current = currentDist;
      }
    };

    ctrl.addEventListener("change", handleControlChange);
    return () => {
      ctrl.removeEventListener("change", handleControlChange);
    };
  }, [onBackToGlobe]);

  const prevFlyToCityRef = useRef(flyToCity);

  // Reset zoom count when city changes
  useEffect(() => {
    zoomOutCount.current = 0;
  }, [flyToCity]);

  // Pause rotation while user is typing in search; resume from current position when search closes
  useEffect(() => {
    if (!globeRef.current) return;
    const ctrl = globeRef.current.controls();
    if (isSearching) {
      ctrl.autoRotate = false;
      rotating.current = false;
    } else if (!flyToCity) {
      // Resume rotation from exact current orientation if no city is active
      ctrl.autoRotate      = true;
      ctrl.autoRotateSpeed = 0.55;
      rotating.current     = true;
    }
  }, [isSearching, flyToCity]);

  // Fly + zoom-in to searched city
  useEffect(() => {
    if (!flyToCity || !globeRef.current) return;
    const ctrl = globeRef.current.controls();
    ctrl.autoRotate  = false;
    rotating.current = false;

    // Zoom out slightly then fly to city
    globeRef.current.pointOfView({ lat: flyToCity.lat, lng: flyToCity.lng, altitude: 2.8 }, 800);
    setTimeout(() => {
      if (!globeRef.current) return;
      globeRef.current.pointOfView({ lat: flyToCity.lat, lng: flyToCity.lng, altitude: 1.2 }, 1400);
    }, 900);
  }, [flyToCity]);

  // Reset to default world view ONLY when backing out from a selected city view back to globe mode
  useEffect(() => {
    if (!globeRef.current) return;
    const hadCity = !!prevFlyToCityRef.current;
    prevFlyToCityRef.current = flyToCity;

    if (hadCity && !flyToCity && !isSearching) {
      const ctrl = globeRef.current.controls();
      ctrl.autoRotate      = true;
      ctrl.autoRotateSpeed = 0.55;
      rotating.current     = true;
      // Zoom back out to default world view
      globeRef.current.pointOfView({ lat: 22, lng: 78, altitude: 2.4 }, 1200);
    }
  }, [flyToCity, isSearching]);

  // HTML label elements for each zone
  const htmlData = (zones || []).map(zone => {
    const isSim  = simulationResult?.zone_id === zone.id;
    const lst    = isSim ? simulationResult.simulated_lst : zone.current_lst;
    const isSel  = selectedZone?.id === zone.id;
    const color  = wToColor(lstToW(lst), 1);
    return {
      lat: zone.lat + 0.012, lng: zone.lng,
      altitude: 0.03,
      html: `
        <div style="
          background:rgba(8,10,18,0.93);
          border:1.5px solid ${isSel ? "#38bdf8" : color};
          border-radius:10px; padding:5px 10px;
          font-family:Inter,sans-serif;
          box-shadow:0 0 14px ${color}55, 0 3px 14px rgba(0,0,0,0.6);
          white-space:nowrap; cursor:pointer;
          pointer-events:all;
          transform:translate(-50%,-110%);
          transition:border-color 0.2s;
        ">
          <div style="font-size:11px;font-weight:700;color:#fff;">${zone.name}</div>
          <div style="display:flex;align-items:center;gap:5px;margin-top:2px;">
            <span style="width:6px;height:6px;border-radius:50%;background:${color};display:inline-block;"></span>
            <span style="font-size:11px;font-weight:800;color:${color};font-variant-numeric:tabular-nums;">${lst.toFixed(1)}°C</span>
            ${isSim ? "<span style='font-size:10px;'>❄️</span>" : ""}
          </div>
        </div>`,
      zoneId: zone.id,
    };
  });

  return (
    <div style={{ width:"100%", height:"100%", background:"#000008", overflow:"hidden" }}>
      <Globe
        ref={globeRef}
        width={dims.w}
        height={dims.h}

        // Earth textures
        globeImageUrl="https://unpkg.com/three-globe/example/img/earth-night.jpg"
        bumpImageUrl="https://unpkg.com/three-globe/example/img/earth-topology.png"
        backgroundImageUrl="https://unpkg.com/three-globe/example/img/night-sky.png"

        // Atmosphere glow - clean blue sky atmosphere
        showAtmosphere={true}
        atmosphereColor="#38bdf8"
        atmosphereAltitude={0.15}

        // Hide/Remove all heat dots or colors on globe surface
        pointsData={[]}

        // Zone HTML labels (after search)
        htmlElementsData={htmlData}
        htmlLat="lat"
        htmlLng="lng"
        htmlAltitude="altitude"
        htmlElement={d => {
          const el = document.createElement("div");
          el.innerHTML = d.html;
          el.style.pointerEvents = "all";
          el.addEventListener("click", () => {
            const z = zones?.find(z => z.id === d.zoneId);
            if (z) onZoneSelect(z);
          });
          return el;
        }}

        rendererConfig={{ antialias: true, alpha: true }}
      />
    </div>
  );
}
