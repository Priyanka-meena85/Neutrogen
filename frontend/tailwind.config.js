/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#0B3D2E',
          dark: '#07291E',
          light: '#135943',
        },
        leaf: {
          DEFAULT: '#2E9E5B',
          light: '#E7F6ED',
        },
        harvest: {
          DEFAULT: '#FF7A1A',
          dark: '#E66509',
          light: '#FFF1E5',
        },
        cream: {
          DEFAULT: '#FFF8EC',
          warm: '#F9EEDB',
        },
        charcoal: {
          DEFAULT: '#111111',
          muted: '#4A5550',
        },
      },
      fontFamily: {
        heading: ['"Plus Jakarta Sans"', '"Manrope"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 12px 32px -12px rgba(11, 61, 46, 0.12)',
        elevated: '0 24px 48px -16px rgba(11, 61, 46, 0.18)',
      },
    },
  },
  plugins: [require('@tailwindcss/typography')],
};
