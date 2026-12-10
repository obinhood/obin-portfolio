/** @type {import('tailwindcss').Config} */
// "Console" design tokens. Colours live as RGB triples in src/index.css so the
// dark / light themes swap at runtime; utilities stay alpha-aware.
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: ["class", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        bg: "rgb(var(--bg) / <alpha-value>)",
        panel: "rgb(var(--panel) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        card: "rgb(var(--card) / <alpha-value>)",
        title: "rgb(var(--title) / <alpha-value>)",
        body: "rgb(var(--body) / <alpha-value>)",
        sub: "rgb(var(--sub) / <alpha-value>)",
        stroke: "rgb(var(--stroke) / <alpha-value>)",
        link: "rgb(var(--link) / <alpha-value>)",
        hover: "rgb(var(--hover) / <alpha-value>)",
        amber: "rgb(var(--amber) / <alpha-value>)",
      },
      fontFamily: {
        sans: ['"Chakra Petch"', "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "Menlo", "monospace"],
      },
      transitionTimingFunction: {
        expo: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
    },
  },
  plugins: [],
};
