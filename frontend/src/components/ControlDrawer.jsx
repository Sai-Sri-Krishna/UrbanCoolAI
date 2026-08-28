import React, { useState, useEffect } from "react";

function calcLSTDrop(v, a, w) {
  return -(0.08 * v + 0.05 * a + 0.03 * w);
}

// ── Touch-Optimized Slider Component ──────────────────────────────────────────
function MockupSlider({ id, label, icon, value, onChange, color, suffix = "%" }) {
  return (
    <div className="mb-2">
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-2">
          <span className="text-base leading-none">{icon}</span>
          <span className="text-[13px] font-semibold text-slate-200">{label}</span>
        </div>
        <span className="text-[13px] font-bold tabular-nums font-mono" style={{ color }}>
          {value.toFixed(1)}{suffix}
        </span>
      </div>
      <div className="relative flex items-center gap-3 py-1">
        <div className="flex-1 relative h-[6px] rounded-full" style={{ background: "rgba(255,255,255,0.12)" }}>
          <div
            className="absolute left-0 top-0 h-full rounded-full"
            style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: `linear-gradient(90deg, #38bdf8, ${color})` }}
          />
          <input
            id={id}
            type="range"
            min={0}
            max={100}
            step={0.5}
            value={value}
            onChange={e => onChange(Number(e.target.value))}
            className="absolute inset-0 w-full opacity-0 cursor-pointer h-8 -top-3"
            style={{ zIndex: 2, touchAction: "none" }}
          />
          {/* Thumb */}
          <div
            className="absolute top-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 border-white pointer-events-none transition-transform"
            style={{
              left: `calc(${Math.min(100, Math.max(0, value))}% - 10px)`,
              background: "#1c1c1e",
              boxShadow: "0 2px 10px rgba(0,0,0,0.6), 0 0 12px rgba(56,189,248,0.3)",
            }}
          />
        </div>
      </div>
    </div>
  );
}

// ── Main Control Drawer ───────────────────────────────────────────────────────
export default function ControlDrawer({
  zones, selectedZone, onZoneSelect, onSimulate, isLoading,
  isMobile, mobileOpen, onMobileClose, city, simResult,
}) {
  const [activeTab, setActiveTab] = useState("sim"); // "sim" | "overview"
  const [veg, setVeg]             = useState(selectedZone?.vegetation_cover ?? 12);
  const [alb, setAlb]             = useState((selectedZone?.albedo_coefficient ?? 0.15) * 100);
  const [water, setWater]         = useState(selectedZone?.water_body_area ?? 5);

  useEffect(() => {
    if (selectedZone) {
      setVeg(selectedZone.vegetation_cover);
      setAlb(selectedZone.albedo_coefficient * 100);
      setWater(selectedZone.water_body_area);
    }
  }, [selectedZone?.id]);

  const previewDrop = calcLSTDrop(veg, alb, water);

  const handleSimulate = () => {
    if (!selectedZone) return;
    onSimulate({ zone_id: selectedZone.id, delta_vegetation: veg, delta_albedo: alb, delta_water: water });
    if (isMobile) onMobileClose?.();
  };

  // ── Mobile Bottom Sheet Render ───────────────────────────────────────────────
  if (isMobile) {
    return (
      <>
        {/* Backdrop overlay when open on mobile */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-[490] bg-black/50 backdrop-blur-xs transition-opacity duration-300"
            onClick={onMobileClose}
          />
        )}

        <div
          className="fixed left-0 right-0 z-[500] transition-transform duration-300 ease-out flex flex-col"
          style={{
            bottom: 0,
            transform: mobileOpen ? "translateY(0)" : "translateY(calc(100% - 56px))",
            maxHeight: "82dvh",
          }}
        >
          {/* Header & Pull Handle */}
          <div
            className="flex items-center justify-between px-4 py-3 cursor-pointer select-none"
            style={{
              background: "rgba(10,14,24,0.96)",
              backdropFilter: "blur(24px)",
              borderTop: "1px solid rgba(56,189,248,0.2)",
              borderRadius: "20px 20px 0 0",
              boxShadow: "0 -8px 32px rgba(0,0,0,0.6)",
            }}
            onClick={onMobileClose}
          >
            <div className="flex items-center gap-2">
              <div className="w-8 h-1 rounded-full bg-slate-600/60 mx-auto absolute top-2 left-1/2 -translate-x-1/2" />
              <span className="text-[14px] font-bold text-white mt-1">
                {selectedZone ? selectedZone.name : "City Analytics"}
              </span>
              {selectedZone && (
                <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-400 border border-sky-500/20">
                  {selectedZone.current_lst.toFixed(1)}°C
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 mt-1">
              {previewDrop < 0 && (
                <span className="text-[11px] font-bold text-emerald-400 font-mono bg-emerald-400/10 px-2 py-0.5 rounded-full border border-emerald-400/20">
                  ↓{Math.abs(previewDrop).toFixed(1)}°C
                </span>
              )}
              <span className="text-xs text-sky-400 font-semibold flex items-center gap-1">
                {mobileOpen ? "Close ✕" : "Options ▲"}
              </span>
            </div>
          </div>

          {/* Sheet Content Body */}
          <div
            className="overflow-y-auto px-4 pt-2 pb-6 space-y-3"
            style={{
              background: "linear-gradient(180deg, rgba(10,14,24,0.98) 0%, rgba(6,8,15,1) 100%)",
              maxHeight: "calc(82dvh - 56px)",
            }}
          >
            {/* Mobile Tab Selector */}
            <div className="flex rounded-xl p-1 bg-white/5 border border-white/10 gap-1 my-1">
              <button
                onClick={() => setActiveTab("sim")}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === "sim"
                    ? "bg-sky-500/20 text-sky-300 border border-sky-500/40 shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <span>🎛️ Simulator</span>
              </button>
              <button
                onClick={() => setActiveTab("overview")}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === "overview"
                    ? "bg-sky-500/20 text-sky-300 border border-sky-500/40 shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <span>📊 Heat Zones</span>
              </button>
            </div>

            {/* Zone Pills (always visible) */}
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {zones.map(z => (
                <button
                  key={z.id}
                  onClick={() => onZoneSelect(z)}
                  className="flex-shrink-0 px-3 py-1 rounded-full text-xs font-semibold border transition-all"
                  style={{
                    background: selectedZone?.id === z.id ? "rgba(56,189,248,0.2)" : "rgba(255,255,255,0.04)",
                    borderColor: selectedZone?.id === z.id ? "rgba(56,189,248,0.5)" : "rgba(255,255,255,0.08)",
                    color: selectedZone?.id === z.id ? "#38bdf8" : "#94a3b8",
                  }}
                >
                  {z.name}
                </button>
              ))}
            </div>

            {/* TAB 1: Simulator Sliders */}
            {activeTab === "sim" && (
              <div className="space-y-3 pt-1">
                <MockupSlider id="veg-m"   label="Greening Cover"     icon="🌿" value={veg}   onChange={setVeg}   color="#22c55e" />
                <MockupSlider id="alb-m"   label="Cool Roofs (Albedo)"icon="🏠" value={alb}   onChange={setAlb}   color="#e0e0e0" suffix="%" />
                <MockupSlider id="water-m" label="Water Bodies"        icon="💧" value={water} onChange={setWater} color="#60a5fa" />

                {/* Run Simulation button */}
                <button
                  onClick={handleSimulate}
                  disabled={isLoading || !selectedZone}
                  className="w-full py-3.5 rounded-xl font-bold text-[15px] tracking-wide flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.98]"
                  style={{
                    background: isLoading ? "rgba(0,212,106,0.3)" : "#00d46a",
                    color: "#000",
                    boxShadow: isLoading ? "none" : "0 0 24px rgba(0,212,106,0.45)",
                  }}
                >
                  {isLoading ? (
                    <>
                      <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeOpacity="0.3"/>
                        <path d="M12 3a9 9 0 019 9" strokeLinecap="round"/>
                      </svg>
                      Running Simulation…
                    </>
                  ) : (
                    "Run AI Simulation"
                  )}
                </button>
              </div>
            )}

            {/* TAB 2: Overview & Zone List */}
            {activeTab === "overview" && (
              <div className="space-y-3 pt-1">
                {/* Stats Summary Grid */}
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: "Peak LST", value: (zones[0]?.base_lst ?? 45).toFixed(1) + "°C", color: "#ef4444" },
                    { label: "Total Zones", value: zones.length + " areas", color: "#38bdf8" },
                    { label: "Avg Density", value: Math.round(zones.reduce((a, z) => a + z.building_density, 0) / (zones.length || 1)) + "%", color: "#f97316" },
                    { label: "Avg Green", value: Math.round(zones.reduce((a, z) => a + z.vegetation_cover, 0) / (zones.length || 1)) + "%", color: "#22c55e" },
                  ].map(({ label, value, color }) => (
                    <div key={label} className="bg-white/5 border border-white/10 rounded-xl p-2.5">
                      <p className="text-[10px] text-slate-400 uppercase tracking-wider font-medium">{label}</p>
                      <p className="text-base font-bold font-mono mt-0.5" style={{ color }}>{value}</p>
                    </div>
                  ))}
                </div>

                {/* Heat Zones list */}
                <div className="space-y-2 pt-1">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">🔥 Heat Zones Breakdown</p>
                  {zones.map(z => {
                    const isSel = selectedZone?.id === z.id;
                    const isSim = simResult?.zone_id === z.id;
                    const lst = isSim ? simResult.simulated_lst : z.current_lst;
                    const color = lst >= 46 ? "#ef4444" : lst >= 44 ? "#f97316" : lst >= 42 ? "#eab308" : lst >= 38 ? "#86efac" : "#38bdf8";
                    return (
                      <div
                        key={z.id}
                        onClick={() => { onZoneSelect(z); setActiveTab("sim"); }}
                        className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                          isSel ? "bg-sky-500/10 border-sky-500/30" : "bg-white/5 border-white/5"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">{z.name}</p>
                            <p className="text-[10px] text-slate-400">{z.building_density.toFixed(0)}% density · {z.vegetation_cover.toFixed(0)}% green</p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-bold font-mono" style={{ color }}>{lst.toFixed(1)}°C</p>
                          {isSim && simResult.delta_t < 0 && (
                            <p className="text-[10px] text-emerald-400">↓{Math.abs(simResult.delta_t).toFixed(1)}°</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </>
    );
  }

  // ── Desktop Side Panel Render ────────────────────────────────────────────────
  return (
    <div className="h-full overflow-y-auto p-5">
      <div className="mb-5">
        <h2 className="text-[15px] font-bold text-white">Options</h2>
        <p className="text-xs text-slate-400 mt-0.5">Adjust Variables</p>
      </div>

      {/* Zone tabs */}
      <div className="flex flex-wrap gap-1.5 mb-5">
        {zones.map(z => (
          <button
            key={z.id}
            onClick={() => onZoneSelect(z)}
            className="px-3 py-1 rounded-full text-xs font-semibold border transition-all"
            style={{
              background: selectedZone?.id === z.id ? "rgba(56,189,248,0.15)" : "rgba(255,255,255,0.04)",
              borderColor: selectedZone?.id === z.id ? "rgba(56,189,248,0.4)" : "rgba(255,255,255,0.08)",
              color: selectedZone?.id === z.id ? "#38bdf8" : "#64748b",
            }}
          >
            {z.name}
          </button>
        ))}
      </div>

      {/* Selected zone info */}
      {selectedZone && (
        <div className="mb-5 p-3 rounded-xl border border-white/5" style={{ background: "rgba(255,255,255,0.03)" }}>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-bold text-white">{selectedZone.name}</p>
              <p className="text-xs text-slate-500 mt-0.5">{selectedZone.building_density.toFixed(0)}% built-up area</p>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold font-mono" style={{
                color: selectedZone.current_lst >= 46 ? "#ef4444" : selectedZone.current_lst >= 44 ? "#f97316" : "#eab308"
              }}>
                {selectedZone.current_lst.toFixed(1)}°C
              </p>
              <p className="text-xs text-slate-500">Current LST</p>
            </div>
          </div>
          {previewDrop < 0 && (
            <div className="mt-2 pt-2 border-t border-white/5 flex items-center gap-1.5">
              <span className="text-xs text-slate-500">Projected drop:</span>
              <span className="text-sm font-bold font-mono text-emerald-400">{previewDrop.toFixed(1)}°C</span>
            </div>
          )}
        </div>
      )}

      <div className="space-y-6">
        <MockupSlider id="veg-d"   label="Greening Cover"     icon="🌿" value={veg}   onChange={setVeg}   color="#22c55e" />
        <MockupSlider id="alb-d"   label="Cool Roofs (Albedo)"icon="🏠" value={alb}   onChange={setAlb}   color="#e0e0e0" suffix="%" />
        <MockupSlider id="water-d" label="Water Bodies"        icon="💧" value={water} onChange={setWater} color="#60a5fa" />
      </div>

      <button
        onClick={handleSimulate}
        disabled={isLoading || !selectedZone}
        className="w-full mt-6 py-3.5 rounded-xl font-bold text-[15px] flex items-center justify-center gap-2 transition-all duration-200"
        style={{
          background: isLoading ? "rgba(0,212,106,0.2)" : "#00d46a",
          color: "#000",
          boxShadow: isLoading ? "none" : "0 0 24px rgba(0,212,106,0.4)",
        }}
      >
        {isLoading ? (
          <>
            <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeOpacity="0.3"/>
              <path d="M12 3a9 9 0 019 9" strokeLinecap="round"/>
            </svg>
            Simulating…
          </>
        ) : "Run AI Simulation"}
      </button>

      {/* LST Legend */}
      <div className="mt-6 pt-5 border-t border-white/5">
        <p className="text-[11px] uppercase tracking-widest text-slate-600 mb-3">Heat Scale</p>
        <div className="flex rounded-lg overflow-hidden h-3">
          {["#38bdf8","#22c55e","#eab308","#f97316","#ef4444","#fff"].map((c,i) => (
            <div key={i} className="flex-1" style={{ background: c }} />
          ))}
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-[10px] text-slate-500">Cool</span>
          <span className="text-[10px] text-slate-500">Critical</span>
        </div>
      </div>
    </div>
  );
}
