import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        sbx: {
          bg: "#f3f2ef",
          panel: "#fdfcfa",
          panel2: "#f4f2ed",
          border: "#e2dfd8",
          accent: "#6172FF",
          accent2: "#4b5bea",
          ink: "#101010",
          good: "#15935f",
          warn: "#b7791f",
          bad: "#dc2626",
          text: "#17171a",
          muted: "#66656b",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        mono: [
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
