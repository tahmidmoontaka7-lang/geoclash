import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      keyframes: {
        "count-pop": {
          "0%": { transform: "scale(1.9)", opacity: "0" },
          "30%": { opacity: "1" },
          "100%": { transform: "scale(0.9)", opacity: "0" },
        },
        "toast-in": {
          "0%": { transform: "translateY(-8px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        "modal-in": {
          "0%": { transform: "translateY(16px) scale(0.97)", opacity: "0" },
          "100%": { transform: "translateY(0) scale(1)", opacity: "1" },
        },
      },
      animation: {
        "count-pop": "count-pop 1s ease-out forwards",
        "toast-in": "toast-in 0.25s ease-out",
        "modal-in": "modal-in 0.35s ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
