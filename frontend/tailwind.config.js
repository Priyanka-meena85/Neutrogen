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
        // Brand palette: 1) Forest green (primary)  2) Ivory cream (secondary)  3) Premium gold (highlight)
        leaf: {
          DEFAULT: '#2A8F65',
          light: '#E6F1EC',
        },
        harvest: {
          DEFAULT: '#D4AF37',
          // Darkened from #B8891F (2.87:1 on harvest-light) to clear WCAG AA 4.5:1 for small text.
          dark: '#7C5A08',
          light: '#FBF4DC',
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
