import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: "var(--color-bg-primary)",
          secondary: "var(--color-bg-secondary)",
          elevated: "var(--color-bg-elevated)",
          glass: "var(--color-bg-glass)",
        },
        brand: {
          lime: "var(--color-brand-lime)",
          "lime-dim": "var(--color-brand-lime-dim)",
          orange: "var(--color-brand-orange)",
          "orange-dim": "var(--color-brand-orange-dim)",
          cyan: "var(--color-brand-cyan)",
        },
        text: {
          primary: "var(--color-text-primary)",
          secondary: "var(--color-text-secondary)",
          muted: "var(--color-text-muted)",
          inverse: "var(--color-text-inverse)",
        },
        border: {
          subtle: "var(--color-border-subtle)",
          strong: "var(--color-border-strong)",
          glow: "var(--color-border-glow)",
        },
        status: {
          success: "var(--color-status-success)",
          warning: "var(--color-status-warning)",
          danger: "var(--color-status-danger)",
          info: "var(--color-status-info)",
        },
      },
      fontFamily: {
        sans: ["var(--font-noto-sans-tc)", "system-ui", "sans-serif"],
        display: [
          "var(--font-outfit)",
          "var(--font-noto-sans-tc)",
          "sans-serif",
        ],
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
      boxShadow: {
        "glow-lime": "0 4px 16px -4px rgba(17, 17, 17, 0.18)",
        "glow-orange": "0 6px 20px -4px rgba(255, 85, 0, 0.28)",
        card: "0 2px 12px rgba(15, 23, 42, 0.05)",
      },
      keyframes: {
        "pulse-slow": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.6" },
        },
      },
      animation: {
        "pulse-slow": "pulse-slow 3s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
