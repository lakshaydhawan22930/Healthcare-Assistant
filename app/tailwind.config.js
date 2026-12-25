/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#0D6E6E",
          dark: "#0A5757",
          light: "#E6F2F2",
        },
        danger: "#C0392B",
        card: "#F4F6F6",
      },
    },
  },
  plugins: [],
};
