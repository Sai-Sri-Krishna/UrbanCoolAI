/** @type {import("tailwindcss").Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          900: "#090a0f",
          800: "#0d1117",
          700: "#111827",
          600: "#1a2235",
          500: "#1e3a5f",
        },
        heat: {
          red:    "#ef4444",
          orange: "#f97316",
          yellow: "#eab308",
          green:  "#22c55e",
          blue:   "#3b82f6",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      backdropBlur: {
        xs: "2px",
      },
      animation: {
        "pulse-slow":  "pulse 3s cubic-bezier(0.4,0,0.6,1) infinite",
        "slide-up":    "slideUp 0.35s ease-out",
        "fade-in":     "fadeIn 0.4s ease-out",
        "ripple":      "ripple 1.2s ease-out",
        "eq-bar":      "eqBar 0.8s ease-in-out infinite alternate",
        "spin-slow":   "spin 3s linear infinite",
      },
      keyframes: {
        slideUp: {
          "0%":   { transform: "translateY(100%)", opacity: 0 },
          "100%": { transform: "translateY(0)",    opacity: 1 },
        },
        fadeIn: {
          "0%":   { opacity: 0 },
          "100%": { opacity: 1 },
        },
        ripple: {
          "0%":   { transform: "scale(0)", opacity: 0.6 },
          "100%": { transform: "scale(4)", opacity: 0 },
        },
        eqBar: {
          "0%":   { transform: "scaleY(0.2)" },
          "100%": { transform: "scaleY(1)" },
        },
      },
    },
  },
  plugins: [],
};
