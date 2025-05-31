// tailwind.config.js
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",         // ✅ 이거 필수
    "./components/**/*.{js,ts,jsx,tsx}",  // ✅ 이거 필수
    "./pages/**/*.{js,ts,jsx,tsx}",       // (선택)
  ],
  theme: {
    extend: {},
  },
  plugins: [require("@tailwindcss/typography")],
}
