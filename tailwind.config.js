// tailwind.config.js
const { fontFamily } = require('tailwindcss/defaultTheme');

module.exports = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx}",
    "./src/components/**/*.{js,ts,jsx,tsx}",
    "./src/lib/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        // 기본 sans-serif 폰트를 Inter로 설정 (layout.tsx에서 정의한 CSS 변수 사용)
        sans: ['var(--font-inter)', ...fontFamily.sans],
      },
      colors: {
        // 블루밍빗의 색상 팔레트에 맞춰 수정하세요.
        // 예시:
        primary: {
          // DEFAULT: '#007AFF', // 예시: iOS 블루
          // hover: '#0056b3',
          DEFAULT: '#1D4ED8', // 예시: Tailwind blue-700
          hover: '#1E40AF',   // 예시: Tailwind blue-800
          foreground: '#FFFFFF', // primary 색상 위의 텍스트 색상
        },
        secondary: {
          DEFAULT: '#6C757D', // 예시: 부트스트랩 secondary
          hover: '#5A6268',
          foreground: '#FFFFFF',
        },
        // 기타 필요한 색상들 (예: 하이라이트, 경고, 성공 등)
        // highlight: '#FFD700',
        // muted: {
        //   DEFAULT: '#6B7280', // text-gray-500
        //   foreground: '#F3F4F6' // bg-gray-100 (muted 배경 위의 텍스트)
        // }
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};