/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        poppins: ["Poppins", "sans-serif"],
        josefin: ["Josefin Sans", "sans-serif"],
      },
      // CRM (admin) dark theme — the public site keeps its own orange/white look
      colors: {
        void: "#000000",
        carbon: "#050607",
        bone: "#e8eaee",
        ash: "#b3b3b3",
        steel: "#808080",
        graphite: "#333333",
        lavender: "#9984d8",
        mint: "#3fcb7f",
      },
    },
  },
  plugins: [],
}
