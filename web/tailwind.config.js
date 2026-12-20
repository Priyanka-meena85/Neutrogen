/** @type {import('tailwindcss').Config} */
export default {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}', './lib/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#0B3D2E',
          dark: '#07291E',
          light: '#135943',
        },
        // Brand palette: 1) Forest green (primary)  2) Ivory cream (secondary)  3) Premium gold (highlight)
        // DEFAULT darkened from #2A8F65 to meet WCAG AA 4.5:1 as text against white/cream/leaf-light
        // and as a background behind white text — the original shade failed all three (~3.5-4.0:1).
        leaf: {
          DEFAULT: '#1F7254',
          light: '#E6F1EC',
        },
        harvest: {
          DEFAULT: '#D4AF37',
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
        heading: ['var(--font-heading)', '"Manrope"', 'system-ui', 'sans-serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 12px 32px -12px rgba(11, 61, 46, 0.12)',
        elevated: '0 24px 48px -16px rgba(11, 61, 46, 0.18)',
      },
    },
  },
  plugins: [require('@tailwindcss/typography')],
};
