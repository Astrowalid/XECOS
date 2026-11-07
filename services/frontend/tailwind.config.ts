import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        obsidian: {
          DEFAULT: "#0F172A",
          50: "#f8fafc",
          100: "#f1f5f9",
          800: "#1e293b",
          900: "#0F172A",
          950: "#0B0F19",
        },
        slateDark: "#0B0F19",
      },
      borderRadius: {
        "4xl": "28px",
      },
      boxShadow: {
        comfy: "0 20px 50px rgba(0, 0, 0, 0.04)",
        comfyDark: "0 20px 50px rgba(0, 0, 0, 0.45)",
      },
    },
  },
  plugins: [],
};
export default config;
