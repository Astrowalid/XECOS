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
        clinical: {
          50: "#ECFEFF",
          100: "#CFFAFE",
          200: "#A5F3FC",
          300: "#67E8F9",
          400: "#22D3EE",
          500: "#06B6D4",
          600: "#0891B2",
          700: "#0E7490",
          800: "#155E75",
          900: "#164E63",
          950: "#083344",
        },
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
        "3xl": "22px",
        "4xl": "28px",
      },
      boxShadow: {
        comfy: "0 10px 30px -5px rgba(8, 145, 178, 0.06), 0 20px 40px -10px rgba(15, 23, 42, 0.05)",
        comfyDark: "0 20px 50px rgba(0, 0, 0, 0.5)",
        card: "0 2px 12px -2px rgba(15, 23, 42, 0.06), 0 8px 24px -4px rgba(15, 23, 42, 0.04)",
        cardDark: "0 4px 20px -2px rgba(0, 0, 0, 0.4)",
        elevation: "0 12px 36px -4px rgba(8, 145, 178, 0.12), 0 4px 12px -2px rgba(15, 23, 42, 0.08)",
      },
    },
  },
  plugins: [],
};
export default config;
