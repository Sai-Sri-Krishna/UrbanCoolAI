import React, { useState, useRef, useCallback } from "react";

const MOCK_RESPONSES = [
  {
    q: ["cool roof","roof","albedo","white","paint"],
    a: "The Hyderabad Cool Roofs Initiative mandates SRI >= 78 for all new commercial buildings. A 10% increase in cool roof coverage reduces LST by **0.5-2.1 degrees C**. TSUDA offers a **40% capital subsidy** for retrofits in Gachibowli and Madhapur. Best materials: white elastomeric coatings (albedo ~0.85) and TPO membranes.",
  },
  {
    q: ["vegetation","tree","plant","ndvi","green","garden"],
    a: "A **10% increase in vegetation cover** (NDVI +0.05) reduces LST by **0.8-1.5 degrees C** in Hyderabad. Native species: Pongamia, Neem, Rain Tree. Target for Gachibowli: NDVI from 0.12 to **0.30 by 2026** via mandatory IT park licensing requirements.",
  },
  {
    q: ["water","lake","cheruvu","durgam","yousufguda","restoration"],
    a: "Restoring Hyderabad's **Cheruvus (lakes)** reduces surrounding LST by **~0.9 degrees C per 10 hectares**. Durgam Cheruvu near Gachibowli is a critical heat sink. Physics model: 0.03 degrees C cooling per 1% water area increase via evaporative cooling.",
  },
  {
    q: ["gachibowli"],
    a: "**Gachibowli** is Hyderabad's #1 heat zone. Peak LST: **46.2 degrees C** in May. Current albedo: 0.15 (target 0.65 by 2026). Vegetation cover: 12% (target 30%). Durgam Cheruvu buffer zone restoration is the most impactful single intervention available.",
  },
  {
    q: ["madhapur","hitec","hitech"],
    a: "**Madhapur (HITEC City)** peaks at **45.8 degrees C** LST. 82% building density. Yousufguda lake restoration (10 ha) cools the area by ~0.9 degrees C through evaporative cooling. Rooftop gardens mandatory for flat roofs >200 sq.m.",
  },
  {
    q: ["cheapest","cheap","cost","budget","affordable"],
    a: "The **cheapest option** is tree planting (Pongamia seedlings ~Rs 50-200 each). For buildings, white elastomeric coating costs ~Rs 35-80/sqft but delivers **15-40% cooling energy savings**. TSUDA's 40% subsidy further reduces cool roof costs. Combined ROI under 3 years.",
  },
  {
    q: ["policy","target","government","tsuda","ghmc"],
    a: "**TSUDA 2024 Policy**: SRI >= 78 mandatory for new commercial buildings >500 sqm. 30% rooftop retrofit target in Gachibowli + Madhapur by **2026**. Green Mission: 30% canopy in IT corridors. Monitoring via Landsat-8 and Sentinel-3 quarterly.",
  },
  {
    q: ["formula","model","physics","coefficient","calculate","how"],
    a: "**Physics Model**: DeltaT = -(0.08 x DeltaVeg%) -(0.05 x DeltaAlbedo%) -(0.03 x DeltaWater%). Calibrated from MODIS satellite data + IIT Hyderabad study (Urban Climate Journal, Vol. 48, 2023). Example: +20% veg (-1.6 C) + 30% cool roofs (-1.5 C) + 10% water (-0.3 C) = **-3.4 C total**.",
  },
];

const DEMO_QUERIES = [
  "What is the Hyderabad Cool Roof policy target?",
  "Suggest cooling for Gachibowli",
  "What is the cheapest cooling option?",
  "Explain how the physics model works",
  "Tell me about lake restoration impact",
];

function findResponse(query) {
  const q = query.toLowerCase();
  for (const { q: kws, a } of MOCK_RESPONSES) {
    if (kws.some(k => q.includes(k))) return a;
  }
  return "UrbanCool AI recommends combining **cool roofs** (target albedo 0.65), **urban greening** (NDVI 0.30), and **lake restoration** for maximum impact. The physics model estimates up to **5-6 degrees C LST reduction** with full intervention across Gachibowli and Madhapur.";
}

function EqBars({ active }) {
  const heights = [0.3, 0.7, 1.0, 0.6, 0.85, 0.45, 0.9, 0.55];
  return (
    <div style={{ display:"flex", alignItems:"flex-end", gap:2, height:18 }}>
      {heights.map((h, i) => (
        <div
          key={i}
          className="eq-bar"
          style={{
            height: `${h * 100}%`,
            animationName: active ? "eqBar" : "none",
            animationDuration: "0.8s",
            animationDelay: `${i * 0.1}s`,
            animationTimingFunction: "ease-in-out",
            animationIterationCount: "infinite",
            animationDirection: "alternate",
            background: active
              ? `linear-gradient(to top, #ef4444, #f97316)`
              : "rgba(255,255,255,0.15)",
          }}
        />
      ))}
    </div>
  );
}

function RagText({ text }) {
  return (
    <span>
      {text.split(/(\*\*[^*]+\*\*)/).map((p, i) =>
        p.startsWith("**") ? (
          <strong key={i} style={{ color:"#fff", fontWeight:600 }}>{p.slice(2,-2)}</strong>
        ) : <span key={i}>{p}</span>
      )}
    </span>
  );
}

export default function VoiceAssistant({ selectedZone, isMobile: isMobileProp, drawerOpen }) {
  const [listening, setListening]   = useState(false);
  const [transcript, setTranscript] = useState("");
  const [response, setResponse]     = useState(null);
  const [panelOpen, setPanelOpen]   = useState(false);
  const [thinking, setThinking]     = useState(false);
  const [demoIdx, setDemoIdx]       = useState(0);
  const recognitionRef              = useRef(null);
  const hasSpeech = typeof window !== "undefined" &&
    ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

  const processQuery = useCallback((query) => {
    setTranscript(query);
    setThinking(true);
    setResponse(null);
    setPanelOpen(true);
    setTimeout(() => {
      setResponse(findResponse(query));
      setThinking(false);
    }, 1000 + Math.random() * 700);
  }, []);

  const startListening = useCallback(() => {
    if (hasSpeech) {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      const rec = new SR();
      rec.lang = "en-IN";
      rec.continuous = false;
      rec.interimResults = true;
      recognitionRef.current = rec;
      rec.onstart = () => setListening(true);
      rec.onresult = e => {
        const text = Array.from(e.results).map(r => r[0].transcript).join("");
        setTranscript(text);
        if (e.results[e.results.length-1].isFinal) {
          setListening(false);
          processQuery(text);
        }
      };
      rec.onerror = () => setListening(false);
      rec.onend   = () => setListening(false);
      rec.start();
    } else {
      // Demo mode — type out a query character by character
      setListening(true);
      const query = DEMO_QUERIES[demoIdx % DEMO_QUERIES.length];
      setDemoIdx(i => i + 1);
      let i = 0;
      const iv = setInterval(() => {
        setTranscript(query.slice(0, ++i));
        if (i >= query.length) {
          clearInterval(iv);
          setTimeout(() => { setListening(false); processQuery(query); }, 250);
        }
      }, 28);
    }
  }, [hasSpeech, demoIdx, processQuery]);

  const stopListening = () => { recognitionRef.current?.stop(); setListening(false); };
  const handleMic = () => listening ? stopListening() : startListening();

  const isMobile = isMobileProp ?? (typeof window !== "undefined" && window.innerWidth < 1024);

  return (
    <>
      {/* ── Floating mic button ── */}
      <button
        id="voice-mic-btn"
        className={`voice-btn ${listening ? "listening" : ""}`}
        onClick={handleMic}
        aria-label={listening ? "Stop" : "Ask AI"}
        style={{
          bottom: isMobile ? (drawerOpen ? 460 : 72) : 24,
          right: isMobile ? 14 : 20,
          transition: "bottom 0.3s cubic-bezier(0.2,0,0,1), transform 0.2s, box-shadow 0.2s",
        }}
      >
        {listening ? (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="#fff">
            <rect x="6" y="4" width="3" height="16" rx="1.5"/>
            <rect x="15" y="4" width="3" height="16" rx="1.5"/>
          </svg>
        ) : (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
            <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
            <line x1="12" y1="19" x2="12" y2="23"/>
            <line x1="8" y1="23" x2="16" y2="23"/>
          </svg>
        )}
      </button>

      {/* ── Live transcript bubble ── */}
      {listening && transcript && (
        <div
          className="animate-fade-in"
          style={{
            position:"fixed",
            bottom: isMobile ? (drawerOpen ? 520 : 138) : 90,
            right: 14, left: isMobile ? 14 : "auto",
            width: isMobile ? "auto" : 300,
            background:"rgba(14,14,22,0.92)", backdropFilter:"blur(14px)",
            borderRadius:14, border:"1px solid rgba(56,189,248,0.25)",
            padding:"10px 14px", zIndex:700,
          }}
        >
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
            <EqBars active={true} />
            <span style={{ fontSize:11, color:"#38bdf8", fontWeight:600, marginLeft:4 }}>Listening…</span>
          </div>
          <p style={{ fontSize:13, color:"#e2e8f0", margin:0, lineHeight:1.5 }}>{transcript}</p>
        </div>
      )}

      {/* ── RAG response panel ── */}
      {panelOpen && (
        <>
          <div className="drawer-overlay animate-fade-in" onClick={() => setPanelOpen(false)} />
          <div className="voice-drawer animate-slide-up">
            <div style={{ width:36, height:4, background:"rgba(255,255,255,0.15)", borderRadius:2, margin:"12px auto 0" }} />
            <div style={{ padding:"16px 18px 28px" }}>
              {/* Header */}
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16 }}>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <div style={{
                    width:36, height:36, borderRadius:10,
                    background:"linear-gradient(135deg, #0ea5e9, #818cf8)",
                    display:"flex", alignItems:"center", justifyContent:"center", fontSize:16,
                  }}>🤖</div>
                  <div>
                    <p style={{ fontWeight:700, fontSize:14, color:"#fff", margin:0 }}>UrbanCool AI</p>
                    <p style={{ fontSize:11, color:"#475569", margin:0 }}>RAG · Urban Planning Assistant</p>
                  </div>
                </div>
                <button
                  onClick={() => setPanelOpen(false)}
                  style={{ background:"rgba(255,255,255,0.05)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:8, padding:"6px 8px", cursor:"pointer", color:"#64748b" }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>

              {/* User bubble */}
              {transcript && (
                <div style={{ display:"flex", justifyContent:"flex-end", marginBottom:10 }}>
                  <div style={{
                    background:"rgba(56,189,248,0.1)", border:"1px solid rgba(56,189,248,0.15)",
                    borderRadius:"14px 14px 4px 14px", padding:"8px 12px", maxWidth:"85%",
                  }}>
                    <p style={{ fontSize:13, color:"#e2e8f0", margin:0 }}>{transcript}</p>
                  </div>
                </div>
              )}

              {/* Zone badge */}
              {selectedZone && (
                <div style={{ display:"flex", justifyContent:"flex-end", marginBottom:10 }}>
                  <span style={{
                    fontSize:11, padding:"2px 10px", borderRadius:99,
                    background:"rgba(56,189,248,0.08)", color:"#38bdf8",
                    border:"1px solid rgba(56,189,248,0.18)",
                  }}>📍 {selectedZone.name}</span>
                </div>
              )}

              {/* AI bubble */}
              <div style={{ display:"flex", alignItems:"flex-start", gap:10 }}>
                <div style={{
                  width:30, height:30, borderRadius:"50%",
                  background:"linear-gradient(135deg, #0ea5e9, #818cf8)",
                  display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, fontSize:13,
                }}>🤖</div>
                <div style={{
                  background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.07)",
                  borderRadius:"4px 14px 14px 14px", padding:"10px 14px", flex:1,
                }}>
                  {thinking ? (
                    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                      <EqBars active={true} />
                      <span style={{ fontSize:12, color:"#475569" }}>Searching knowledge base…</span>
                    </div>
                  ) : (
                    <p className="animate-fade-in" style={{ fontSize:13, color:"#94a3b8", margin:0, lineHeight:1.65 }}>
                      <RagText text={response ?? ""} />
                    </p>
                  )}
                </div>
              </div>

              {/* Quick prompts */}
              {!thinking && response && (
                <div style={{ marginTop:16 }}>
                  <p style={{ fontSize:11, color:"#334155", marginBottom:8 }}>Try asking:</p>
                  <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                    {DEMO_QUERIES.slice(0,3).map(q => (
                      <button
                        key={q}
                        onClick={() => processQuery(q)}
                        style={{
                          fontSize:11, padding:"4px 10px", borderRadius:99, cursor:"pointer",
                          background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.08)",
                          color:"#64748b", fontFamily:"Inter,sans-serif",
                          transition:"all 0.15s",
                        }}
                      >{q}</button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
