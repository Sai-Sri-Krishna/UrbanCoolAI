import React, { useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, ReferenceLine,
} from "recharts";

// ── Utility: LST to color ────────────────────────────────────────────────────
function lstColor(lst) {
  if (lst >= 46) return "#ef4444";
  if (lst >= 44) return "#f97316";
  if (lst >= 42) return "#eab308";
  if (lst >= 38) return "#86efac";
  return "#38bdf8";
}

// ── Stat card ────────────────────────────────────────────────────────────────
function StatCard({ icon, label, value, sub, color, animated }) {
  return (
    <div className={`glass-card p-3 flex items-center gap-3 ${animated ? "animate-fade-in" : ""}`}>
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
        style={{ background: `${color}18` }}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs text-slate-500 mb-0.5">{label}</p>
        <p className="text-base font-bold font-mono" style={{ color }}>
          {value}
        </p>
        {sub && <p className="text-xs text-slate-500 truncate">{sub}</p>}
      </div>
    </div>
  );
}

// ── Custom tooltip for chart ─────────────────────────────────────────────────
function CustomChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const { zone, base, simulated } = payload[0]?.payload ?? {};
  return (
    <div className="glass-card-bright p-2.5 text-xs">
      <p className="font-bold text-white mb-1">{zone}</p>
      <p className="text-slate-400">Baseline: <span className="text-orange-400 font-mono">{base}°C</span></p>
      {simulated !== undefined && (
        <p className="text-slate-400">Simulated: <span className="text-green-400 font-mono">{simulated}°C</span></p>
      )}
    </div>
  );
}

// ── Hotspot grid ─────────────────────────────────────────────────────────────
function HotspotGrid({ zones, selected, onSelect, simulationResult }) {
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-3">
        🔥 Active Hotspots
      </h3>
      <div className="grid grid-cols-2 gap-2">
        {zones.map((z) => {
          const isSimulated = simulationResult?.zone_id === z.id;
          const lst = isSimulated ? simulationResult.simulated_lst : z.current_lst;
          const drop = isSimulated ? simulationResult.delta_t : 0;
          const color = lstColor(lst);
          return (
            <div
              key={z.id}
              className={`hotspot-item ${selected?.id === z.id ? "active" : ""}`}
              onClick={() => onSelect(z)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && onSelect(z)}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-slate-300 truncate pr-1">{z.name}</span>
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0 animate-pulse-slow"
                  style={{ background: color, boxShadow: `0 0 8px ${color}` }}
                />
              </div>
              <div className="font-bold font-mono text-base" style={{ color }}>
                {lst.toFixed(1)}°C
              </div>
              {isSimulated && drop < 0 && (
                <div className="text-xs text-green-400 font-semibold mt-0.5 animate-fade-in">
                  ↓ {Math.abs(drop).toFixed(1)}°C cooled
                </div>
              )}
              {!isSimulated && (
                <div className="text-xs text-slate-500 mt-0.5">
                  {z.building_density}% built-up
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Scenario comparison table ────────────────────────────────────────────────
function ScenarioTable({ zones, simulationResult }) {
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-3">
        📊 Scenario Comparison
      </h3>
      <div className="overflow-x-auto rounded-xl border border-white/5">
        <table className="scenario-table w-full">
          <thead>
            <tr>
              <th className="text-left rounded-tl-xl">Zone</th>
              <th className="text-right">Baseline</th>
              <th className="text-right">Current</th>
              <th className="text-right rounded-tr-xl">Δ Temp</th>
            </tr>
          </thead>
          <tbody>
            {zones.map((z) => {
              const isSimulated = simulationResult?.zone_id === z.id;
              const current = isSimulated ? simulationResult.simulated_lst : z.current_lst;
              const delta = current - z.base_lst;
              return (
                <tr key={z.id} className={isSimulated ? "bg-sky-500/5" : ""}>
                  <td className="font-medium text-slate-200">
                    <span
                      className="inline-block w-2 h-2 rounded-full mr-2"
                      style={{ background: lstColor(current) }}
                    />
                    {z.name}
                    {isSimulated && (
                      <span className="ml-1.5 text-sky-400 text-xs">✦ simulated</span>
                    )}
                  </td>
                  <td className="text-right text-slate-400 font-mono">{z.base_lst.toFixed(1)}°C</td>
                  <td className="text-right font-mono font-semibold" style={{ color: lstColor(current) }}>
                    {current.toFixed(1)}°C
                  </td>
                  <td
                    className="text-right font-mono font-bold"
                    style={{ color: delta < 0 ? "#22c55e" : delta === 0 ? "#94a3b8" : "#ef4444" }}
                  >
                    {delta === 0 ? "—" : `${delta > 0 ? "+" : ""}${delta.toFixed(1)}°C`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── LST Bar Chart ─────────────────────────────────────────────────────────────
function LSTChart({ zones, simulationResult }) {
  const data = zones.map((z) => ({
    zone: z.name.substring(0, 6),
    base: z.base_lst,
    simulated: simulationResult?.zone_id === z.id ? simulationResult.simulated_lst : z.current_lst,
  }));

  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-3">
        📈 LST Chart
      </h3>
      <div className="glass-card p-3">
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={data} barGap={4} margin={{ top: 4, right: 4, bottom: 0, left: -10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="zone" tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis domain={[35, 50]} tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip content={<CustomChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
            <ReferenceLine y={44} stroke="rgba(239,68,68,0.3)" strokeDasharray="4 3" label={{ value: "44°C", fill: "#ef4444", fontSize: 9 }} />
            <Bar dataKey="base" name="Baseline" radius={[4, 4, 0, 0]} fill="#f97316" opacity={0.4} barSize={14} />
            <Bar dataKey="simulated" name="Simulated" radius={[4, 4, 0, 0]} barSize={14}>
              {data.map((entry, index) => (
                <Cell key={index} fill={lstColor(entry.simulated)} opacity={0.85} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// ── Main component ───────────────────────────────────────────────────────────
export default function ResultsPanel({ zones, selectedZone, onZoneSelect, simulationResult }) {
  const simZone = simulationResult
    ? zones.find((z) => z.id === simulationResult.zone_id)
    : null;

  const totalCooling = useMemo(() => {
    if (!simulationResult) return null;
    const { breakdown } = simulationResult;
    return {
      veg: Math.abs(breakdown.vegetation_cooling),
      alb: Math.abs(breakdown.albedo_cooling),
      water: Math.abs(breakdown.water_cooling),
      total: Math.abs(simulationResult.delta_t),
    };
  }, [simulationResult]);

  return (
    <div className="flex flex-col gap-5 p-4 md:p-5 h-full overflow-y-auto">
      {/* Simulation result banner */}
      {simulationResult && (
        <div className="glass-card-bright p-4 border border-green-500/20 animate-fade-in">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-green-400 text-lg">✅</span>
            <span className="font-bold text-sm text-white">Simulation Complete — {simZone?.name}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <StatCard icon="🌡️" label="Simulated LST" value={`${simulationResult.simulated_lst}°C`} color={lstColor(simulationResult.simulated_lst)} animated />
            <StatCard icon="❄️" label="Temperature Drop" value={`${Math.abs(simulationResult.delta_t).toFixed(1)}°C`} sub="cooler than baseline" color="#22c55e" animated />
          </div>
          {totalCooling && (
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              {[
                { icon: "🌿", val: totalCooling.veg, label: "Greening" },
                { icon: "🏠", val: totalCooling.alb, label: "Cool Roof" },
                { icon: "💧", val: totalCooling.water, label: "Water" },
              ].map(({ icon, val, label }) => (
                <div key={label} className="bg-white/5 rounded-xl p-2">
                  <div className="text-base">{icon}</div>
                  <div className="font-bold font-mono text-sm text-green-400">-{val.toFixed(1)}°</div>
                  <div className="text-xs text-slate-500">{label}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Stats row */}
      {selectedZone && !simulationResult && (
        <div className="grid grid-cols-2 gap-2">
          <StatCard icon="🌡️" label="Current LST" value={`${selectedZone.current_lst}°C`} color={lstColor(selectedZone.current_lst)} />
          <StatCard icon="🏗️" label="Building Density" value={`${selectedZone.building_density}%`} color="#f97316" />
          <StatCard icon="🌿" label="Vegetation Cover" value={`${selectedZone.vegetation_cover}%`} color="#22c55e" />
          <StatCard icon="💧" label="Water Bodies" value={`${selectedZone.water_body_area}%`} color="#818cf8" />
        </div>
      )}

      {/* Hotspot grid */}
      <HotspotGrid
        zones={zones}
        selected={selectedZone}
        onSelect={onZoneSelect}
        simulationResult={simulationResult}
      />

      {/* Chart */}
      <LSTChart zones={zones} simulationResult={simulationResult} />

      {/* Scenario table */}
      <ScenarioTable zones={zones} simulationResult={simulationResult} />

      {/* Footer */}
      <div className="text-center text-xs text-slate-600 pb-2">
        Physics model: ΔT = -(0.08×ΔVeg) -(0.05×ΔAlbedo) -(0.03×ΔWater)
        <br />Calibrated from MODIS + IIT Hyderabad 2023 dataset
      </div>
    </div>
  );
}
