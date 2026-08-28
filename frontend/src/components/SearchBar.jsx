import React, { useState, useEffect, useRef, useMemo } from "react";

// ── Country code map for flags ────────────────────────────────────────────────
const COUNTRY_CODES = {
  "India":"in","UK":"gb","USA":"us","UAE":"ae","Japan":"jp","China":"cn",
  "France":"fr","Germany":"de","Italy":"it","Spain":"es","Russia":"ru",
  "Brazil":"br","Mexico":"mx","Australia":"au","Singapore":"sg","Thailand":"th",
  "Indonesia":"id","Pakistan":"pk","Bangladesh":"bd","Saudi Arabia":"sa",
  "Iran":"ir","Turkey":"tr","Egypt":"eg","Nigeria":"ng","Kenya":"ke",
  "South Africa":"za",
};

function FlagImg({ country, size = 20 }) {
  const code = COUNTRY_CODES[country];
  if (!code) return <span style={{ fontSize: 16 }}>🌍</span>;
  return (
    <img
      src={`https://flagcdn.com/20x15/${code}.png`}
      srcSet={`https://flagcdn.com/40x30/${code}.png 2x`}
      width={size}
      height={Math.round(size * 0.75)}
      alt={country}
      style={{ borderRadius: 3, objectFit:"cover", flexShrink:0, border:"1px solid rgba(255,255,255,0.1)" }}
      onError={e => { e.target.style.display = "none"; }}
    />
  );
}

// ── Cities database ───────────────────────────────────────────────────────────
const CITIES_DB = [
  { name:"Hyderabad",     country:"India",        lat:17.3850, lng:78.4867 },
  { name:"Mumbai",        country:"India",        lat:19.0760, lng:72.8777 },
  { name:"Delhi",         country:"India",        lat:28.7041, lng:77.1025 },
  { name:"Bangalore",     country:"India",        lat:12.9716, lng:77.5946 },
  { name:"Chennai",       country:"India",        lat:13.0827, lng:80.2707 },
  { name:"Kolkata",       country:"India",        lat:22.5726, lng:88.3639 },
  { name:"Pune",          country:"India",        lat:18.5204, lng:73.8567 },
  { name:"Ahmedabad",     country:"India",        lat:23.0225, lng:72.5714 },
  { name:"Jaipur",        country:"India",        lat:26.9124, lng:75.7873 },
  { name:"Surat",         country:"India",        lat:21.1702, lng:72.8311 },
  { name:"Lucknow",       country:"India",        lat:26.8467, lng:80.9462 },
  { name:"Nagpur",        country:"India",        lat:21.1458, lng:79.0882 },
  { name:"Indore",        country:"India",        lat:22.7196, lng:75.8577 },
  { name:"Gachibowli",    country:"India",        lat:17.4401, lng:78.3489 },
  { name:"Madhapur",      country:"India",        lat:17.4504, lng:78.3908 },
  { name:"Bandra",        country:"India",        lat:19.0544, lng:72.8402 },
  { name:"Koramangala",   country:"India",        lat:12.9352, lng:77.6245 },
  { name:"Connaught Place",country:"India",       lat:28.6315, lng:77.2167 },
  { name:"Dubai",         country:"UAE",          lat:25.2048, lng:55.2708 },
  { name:"Abu Dhabi",     country:"UAE",          lat:24.4539, lng:54.3773 },
  { name:"Singapore",     country:"Singapore",    lat:1.3521,  lng:103.8198 },
  { name:"Tokyo",         country:"Japan",        lat:35.6762, lng:139.6503 },
  { name:"Osaka",         country:"Japan",        lat:34.6937, lng:135.5023 },
  { name:"Shanghai",      country:"China",        lat:31.2304, lng:121.4737 },
  { name:"Beijing",       country:"China",        lat:39.9042, lng:116.4074 },
  { name:"Bangkok",       country:"Thailand",     lat:13.7563, lng:100.5018 },
  { name:"Jakarta",       country:"Indonesia",    lat:-6.2088, lng:106.8456 },
  { name:"Karachi",       country:"Pakistan",     lat:24.8607, lng:67.0011  },
  { name:"Dhaka",         country:"Bangladesh",   lat:23.8103, lng:90.4125  },
  { name:"Riyadh",        country:"Saudi Arabia", lat:24.7136, lng:46.6753  },
  { name:"Tehran",        country:"Iran",         lat:35.6892, lng:51.3890  },
  { name:"Istanbul",      country:"Turkey",       lat:41.0082, lng:28.9784  },
  { name:"Cairo",         country:"Egypt",        lat:30.0444, lng:31.2357  },
  { name:"Lagos",         country:"Nigeria",      lat:6.5244,  lng:3.3792   },
  { name:"Nairobi",       country:"Kenya",        lat:-1.2921, lng:36.8219  },
  { name:"Johannesburg",  country:"South Africa", lat:-26.2041,lng:28.0473  },
  { name:"London",        country:"UK",           lat:51.5074, lng:-0.1278  },
  { name:"Paris",         country:"France",       lat:48.8566, lng:2.3522   },
  { name:"Berlin",        country:"Germany",      lat:52.5200, lng:13.4050  },
  { name:"Madrid",        country:"Spain",        lat:40.4168, lng:-3.7038  },
  { name:"Rome",          country:"Italy",        lat:41.9028, lng:12.4964  },
  { name:"Moscow",        country:"Russia",       lat:55.7558, lng:37.6173  },
  { name:"New York",      country:"USA",          lat:40.7128, lng:-74.0060 },
  { name:"Los Angeles",   country:"USA",          lat:34.0522, lng:-118.2437},
  { name:"Chicago",       country:"USA",          lat:41.8781, lng:-87.6298 },
  { name:"Houston",       country:"USA",          lat:29.7604, lng:-95.3698 },
  { name:"Phoenix",       country:"USA",          lat:33.4484, lng:-112.0740},
  { name:"São Paulo",     country:"Brazil",       lat:-23.5505,lng:-46.6333 },
  { name:"Mexico City",   country:"Mexico",       lat:19.4326, lng:-99.1332 },
  { name:"Sydney",        country:"Australia",    lat:-33.8688,lng:151.2093 },
  { name:"Melbourne",     country:"Australia",    lat:-37.8136,lng:144.9631 },
];

const FEATURED = ["Mumbai", "London", "New York", "Dubai", "Tokyo", "Sydney", "Paris"];

function searchCities(q) {
  const ql = q.toLowerCase().trim();
  return CITIES_DB.map(c => {
    const nl = c.name.toLowerCase();
    const cl = c.country.toLowerCase();
    if (nl.startsWith(ql))  return { c, s: 3 };
    if (nl.includes(ql))    return { c, s: 2 };
    if (cl.includes(ql))    return { c, s: 1 };
    return null;
  }).filter(Boolean).sort((a,b) => b.s - a.s).slice(0,8).map(x => x.c);
}

export default function SearchBar({ onCitySelect, isAnalysed, cityName, onSearchStateChange }) {
  const [query, setQuery]           = useState("");
  const [focused, setFocused]       = useState(false);
  const [apiSuggestions, setApiSuggestions] = useState([]);
  const [isSearchingApi, setIsSearchingApi] = useState(false);
  const [screenWidth, setScreenWidth]       = useState(typeof window !== "undefined" ? window.innerWidth : 1024);
  const inputRef = useRef(null);

  useEffect(() => {
    const handleResize = () => setScreenWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const isMobile = screenWidth < 768;

  // Local database suggestions
  const localSuggestions = useMemo(() => {
    if (!focused) return [];
    if (!query.trim()) return CITIES_DB.filter(c => FEATURED.includes(c.name));
    return searchCities(query);
  }, [query, focused]);

  // Live OpenStreetMap Nominatim geocoding search for ANY location worldwide
  useEffect(() => {
    if (!query.trim() || query.length < 2) {
      setApiSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingApi(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1`
        );
        if (res.ok) {
          const data = await res.json();
          const items = data.map(item => {
            const country = item.address?.country || item.address?.state || "Location";
            const nameParts = item.display_name.split(",");
            const name = nameParts[0]?.trim() || item.display_name;
            return {
              name: name,
              fullName: item.display_name,
              country: country,
              lat: parseFloat(item.lat),
              lng: parseFloat(item.lon),
              isApi: true,
            };
          });
          setApiSuggestions(items);
        }
      } catch (_) {
        // Fallback silently if offline
      } finally {
        setIsSearchingApi(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  // Combine local and API suggestions, removing duplicates
  const allSuggestions = useMemo(() => {
    if (!query.trim()) return localSuggestions;
    const combined = [...localSuggestions];
    apiSuggestions.forEach(apiItem => {
      const exists = combined.some(
        c => c.name.toLowerCase() === apiItem.name.toLowerCase()
      );
      if (!exists) combined.push(apiItem);
    });
    return combined.slice(0, 8);
  }, [query, localSuggestions, apiSuggestions]);

  // Notify parent of searching state
  const notifyState = (active) => { onSearchStateChange?.(active); };

  const handleSelect = (city) => {
    const formattedName = city.fullName || `${city.name}, ${city.country}`;
    setQuery(city.name);
    setFocused(false);
    inputRef.current?.blur();
    onCitySelect({
      lat: city.lat,
      lng: city.lng,
      name: formattedName,
      country: city.country,
    });
  };

  // Execute direct search for ANY location entered by user
  const handleDirectSearch = async () => {
    if (!query.trim()) return;

    // Check if matching suggestion exists in combined list
    if (allSuggestions.length > 0) {
      handleSelect(allSuggestions[0]);
      return;
    }

    // Otherwise perform live geocode fetch on demand
    setIsSearchingApi(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1&addressdetails=1`
      );
      if (res.ok) {
        const data = await res.json();
        if (data && data[0]) {
          const item = data[0];
          const country = item.address?.country || "Location";
          const cityObj = {
            name: query.trim(),
            fullName: item.display_name,
            country: country,
            lat: parseFloat(item.lat),
            lng: parseFloat(item.lon),
          };
          handleSelect(cityObj);
          return;
        }
      }
    } catch (_) {} finally {
      setIsSearchingApi(false);
    }

    // Basic fallback coordinate if geocoding yields no results
    const hash = query.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const mockLat = ((hash % 120) - 60);
    const mockLng = (((hash * 3) % 360) - 180);
    handleSelect({
      lat: mockLat,
      lng: mockLng,
      name: `${query.trim()}, Global`,
      country: "Global",
    });
  };

  const handleKey = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleDirectSearch();
    }
    if (e.key === "Escape") { setFocused(false); inputRef.current?.blur(); }
  };

  // Show selected city's flag in the bar
  const selectedCity = isAnalysed && cityName
    ? CITIES_DB.find(c => cityName.startsWith(c.name))
    : null;

  return (
    <div style={{
      position:"absolute",
      top: isMobile ? 12 : 16,
      left: isMobile ? 12 : "50%",
      right: isMobile ? 12 : "auto",
      transform: isMobile ? "none" : "translateX(-50%)",
      width: isMobile ? "auto" : 520,
      zIndex: 900,
    }}>
      {/* Input bar */}
      <div style={{
        display:"flex", alignItems:"center", gap:8,
        background: focused ? "rgba(10,13,22,0.98)" : "rgba(10,13,22,0.92)",
        backdropFilter:"blur(22px)",
        borderRadius: allSuggestions.length > 0 && focused ? "14px 14px 0 0" : 14,
        border:`1px solid ${focused ? "rgba(56,189,248,0.4)" : "rgba(255,255,255,0.09)"}`,
        padding: isMobile ? "8px 10px" : "9px 14px",
        boxShadow: focused
          ? "0 0 0 3px rgba(56,189,248,0.1),0 8px 36px rgba(0,0,0,0.55)"
          : "0 4px 28px rgba(0,0,0,0.45)",
        transition:"all 0.2s",
      }}>
        {/* App Logo — hidden in default view (shown in main card), visible when a location is active */}
        {(isAnalysed || cityName) && (
          <img
            src="/logo.jpg"
            alt="UrbanCool Logo"
            style={{
              width: isMobile ? 24 : 28,
              height: isMobile ? 24 : 28,
              borderRadius: "50%",
              objectFit: "cover",
              border: "1px solid rgba(56,189,248,0.4)",
              flexShrink: 0,
            }}
          />
        )}

        {/* Search icon or selected flag */}
        {selectedCity && !focused ? (
          <FlagImg country={selectedCity.country} size={isMobile ? 18 : 20} />
        ) : (
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
            stroke={focused ? "#38bdf8" : "#64748b"} strokeWidth="2"
            style={{ flexShrink:0, transition:"stroke 0.2s" }}>
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
        )}

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onFocus={() => { setFocused(true); notifyState(true); }}
          onBlur={() => { setTimeout(() => setFocused(false), 220); notifyState(false); }}
          onKeyDown={handleKey}
          placeholder={isMobile ? "Search city or location..." : "Search ANY city, landmark, or location worldwide..."}
          autoComplete="off"
          style={{
            flex:1, background:"none", border:"none", outline:"none",
            color:"#e2e8f0", fontSize: isMobile ? 13 : 14,
            fontFamily:"Inter,sans-serif", caretColor:"#38bdf8",
            minWidth: 0,
          }}
        />

        {/* Loading spinner when geocoding live */}
        {isSearchingApi && (
          <div style={{
            width: 14, height: 14, border: "2px solid rgba(56,189,248,0.2)",
            borderTopColor: "#38bdf8", borderRadius: "50%",
            animation: "spin 0.8s linear infinite", flexShrink: 0,
          }} />
        )}

        {/* Live badge */}
        {isAnalysed && !focused && !isSearchingApi && (
          <span style={{
            fontSize:9, padding:"2px 6px", borderRadius:99, flexShrink:0,
            background:"rgba(0,212,106,0.1)", color:"#00d46a",
            border:"1px solid rgba(0,212,106,0.2)", fontWeight:600,
            fontFamily:"Inter,sans-serif",
          }}>● Live</span>
        )}

        {/* Clear */}
        {query.length > 0 && (
          <button
            onMouseDown={e => { e.preventDefault(); setQuery(""); }}
            style={{ background:"none",border:"none",cursor:"pointer",color:"#475569",padding:2,flexShrink:0 }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        )}

        {/* Search submit button */}
        <button
          onClick={handleDirectSearch}
          style={{
            background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
            border: "none",
            borderRadius: 7,
            color: "#fff",
            padding: isMobile ? "4px 9px" : "5px 12px",
            fontSize: isMobile ? 11 : 12,
            fontWeight: 600,
            cursor: "pointer",
            fontFamily: "Inter,sans-serif",
            flexShrink: 0,
            boxShadow: "0 2px 8px rgba(2,132,199,0.3)",
            display: "flex",
            alignItems: "center",
            gap: 4,
          }}
        >
          <span>Search</span>
        </button>
      </div>

      {/* Dropdown */}
      {focused && allSuggestions.length > 0 && (
        <div style={{
          background:"rgba(8,11,20,0.99)", backdropFilter:"blur(20px)",
          border:"1px solid rgba(56,189,248,0.15)", borderTop:"1px solid rgba(255,255,255,0.04)",
          borderRadius:"0 0 14px 14px",
          boxShadow:"0 16px 48px rgba(0,0,0,0.65)",
          overflow:"hidden", maxHeight: isMobile ? 260 : 360, overflowY:"auto",
        }}>
          {!query.trim() ? (
            <p style={{
              fontSize:10, color:"#334155", padding:"9px 14px 4px", margin:0,
              fontFamily:"Inter,sans-serif", textTransform:"uppercase", letterSpacing:"0.08em",
            }}>Popular cities</p>
          ) : (
            <p style={{
              fontSize:10, color:"#334155", padding:"9px 14px 4px", margin:0,
              fontFamily:"Inter,sans-serif", textTransform:"uppercase", letterSpacing:"0.08em",
            }}>Search Results</p>
          )}
          {allSuggestions.map((city, i) => (
            <div
              key={`${city.name}-${city.lat}-${city.lng}-${i}`}
              onMouseDown={() => handleSelect(city)}
              style={{
                padding:"9px 14px",
                borderBottom: i < allSuggestions.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none",
                cursor:"pointer", display:"flex", alignItems:"center", gap:10,
                transition:"background 0.1s",
              }}
              onMouseEnter={e => e.currentTarget.style.background = "rgba(56,189,248,0.06)"}
              onMouseLeave={e => e.currentTarget.style.background = "transparent"}
            >
              {/* Country flag */}
              <FlagImg country={city.country} size={22} />

              <div style={{ flex:1, minWidth:0 }}>
                <p style={{
                  margin:0, fontSize:13, fontWeight:600, color:"#e2e8f0",
                  fontFamily:"Inter,sans-serif", whiteSpace:"nowrap",
                  overflow:"hidden", textOverflow:"ellipsis",
                }}>{city.name}</p>
                <p style={{
                  margin:0, fontSize:11, color:"#475569", fontFamily:"Inter,sans-serif",
                  whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis",
                }}>
                  {city.fullName || city.country}
                </p>
              </div>

              {/* Coordinates */}
              <span style={{ fontSize:10, color:"#334155", flexShrink:0, fontFamily:"JetBrains Mono,monospace" }}>
                {city.lat.toFixed(1)}°{city.lat >= 0?"N":"S"} {Math.abs(city.lng).toFixed(1)}°{city.lng >= 0?"E":"W"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


