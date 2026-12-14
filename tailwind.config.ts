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
          bg: "#f5f7fb",
          panel: "#ffffff",
          panel2: "#eef2f9",
          border: "#d7deec",
          accent: "#2f6fed",
          accent2: "#1d4ed8",
          good: "#15935f",
          warn: "#b7791f",
          bad: "#dc2626",
          text: "#141c33",
          muted: "#5a6b8c",
        },
      },
      fontFamily: {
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
