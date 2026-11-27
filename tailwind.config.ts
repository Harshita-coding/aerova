import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        aerova: {
          bg: "#0B1512", // Deep forest night background
          surface: "#11221D", // Dark emerald slate surface
          card: "#162C26", // Refined card container
          cardHover: "#1C3730",
          border: "#204239",
          borderMuted: "#18322B",
          emerald: "#10B981", // Primary accent
          emeraldLight: "#34D399",
          emeraldDark: "#065F46",
          teal: "#14B8A6",
          tealLight: "#2DD4BF",
          forest: "#064E3B",
          gold: "#F59E0B",
          amber: "#D97706",
          rose: "#F43F5E",
          crimson: "#BE123C",
          purple: "#A855F7",
          cream: "#F8FAF8", // Warm off-white
          muted: "#94A3B8",
          charcoal: "#0F172A",
        },
      },
      fontFamily: {
        sans: ["system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
      },
      boxShadow: {
        'glow-emerald': '0 0 25px -5px rgba(16, 185, 129, 0.25)',
        'glow-amber': '0 0 25px -5px rgba(245, 158, 11, 0.25)',
        'glow-rose': '0 0 25px -5px rgba(244, 63, 94, 0.3)',
      }
    },
  },
  plugins: [],
};
export default config;
