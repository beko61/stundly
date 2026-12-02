import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        workly: {
          bg:       "#1b2127",
          surface:  "#232a31",
          surface2: "#2c343c",
          border:   "#3a434c",
          accent:   "#8fb4da",
          accent2:  "#a5c3e3",
          green:    "#8cc0a0",
          red:      "#e0958d",
          yellow:   "#ddbb6a",
          blue:     "#84bcc2",
          orange:   "#dda377",
          text:     "#e6e8e6",
          muted:    "#9da8b1",
        },
      },
      fontFamily: {
        sans:  ["var(--font-sans)", "sans-serif"],
        mono:  ["var(--font-sans)", "sans-serif"],
      },
      borderRadius: {
        workly: "10px",
      },
    },
  },
  plugins: [],
};

export default config;
