import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1a1d3a",
        sun: "#ffc21a",
        paper: "#f4f5f9",
      },
    },
  },
  plugins: [],
};
export default config;
