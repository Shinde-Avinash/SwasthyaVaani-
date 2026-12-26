/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        sandstone: {
          ivory: "#FAF6EE",
          cream: "#FFFDF9",
          ochre: "#E8DCC8",
          warm: "#F3EAD8",
        },
        saffron: "#C85A17",
        brass: "#B88A2E",
        kumkum: "#7A1F1F",
        ink: "#231C16",
        tulsi: "#1E6B45",
        haldi: "#B86E00",
        sindoor: "#A62626",
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', '"Rozha One"', "serif"],
        sans: [
          '"Plus Jakarta Sans"',
          '"Noto Sans Devanagari"',
          '"Noto Sans Tamil"',
          '"Noto Sans Telugu"',
          '"Noto Sans Kannada"',
          '"Noto Sans Bengali"',
          '"Noto Sans Gujarati"',
          "sans-serif",
        ],
      },
      boxShadow: {
        temple: "0 8px 28px -6px rgba(184, 138, 46, 0.16), 0 2px 8px -2px rgba(122, 31, 31, 0.06)",
      },
    },
  },
  plugins: [],
};
