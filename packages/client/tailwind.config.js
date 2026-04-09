/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Outfit", "system-ui", "sans-serif"],
        cinzel: ["Cinzel Decorative", "serif"],
        bebas: ["Bebas Neue", "sans-serif"],
      },
      colors: {
        felt: {
          900: "#1a3a2a",
          800: "#1e4433",
          700: "#225040",
        },
      },
    },
  },
  plugins: [],
};
