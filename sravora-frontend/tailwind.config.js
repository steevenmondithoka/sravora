export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#05070C",
        navy: "#0C1220",
        mist: "#090D16",
        electric: "#526BFF",
        cyan: { DEFAULT: "#00AFC4", 700: "#007C8C" },
      },
      fontFamily: { sans: ["Manrope", "system-ui", "sans-serif"] },
      boxShadow: {
        soft: "0 1px 2px rgba(0,0,0,.45), 0 12px 32px -12px rgba(0,0,0,.75)",
        glow: "0 0 36px -10px rgba(82,107,255,.45)",
      },
    },
  },
  plugins: [],
};
