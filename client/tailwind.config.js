/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"DM Sans"', 'Segoe UI', 'system-ui', 'sans-serif'],
        serif: ['"Source Serif 4"', 'Georgia', 'serif'],
        display: ['"Source Serif 4"', 'Georgia', 'serif'],
      },
      colors: {
        brand: {
          50: '#eef6f2',
          100: '#e3f0e9',
          200: '#c9e2d6',
          400: '#9bcab8',
          500: '#6ea38d',
          600: '#578c77',
          700: '#3f7362',
        },
        surface: {
          DEFAULT: '#fcfdfb',
          muted: '#eef3f0',
          soft: '#e3ece7',
        },
        ink: {
          DEFAULT: '#2b3a38',
          muted: '#4d5f5c',
          heading: '#1f2d2c',
        },
        mist: {
          50: '#f3f6f3',
          100: '#eaf1ed',
          200: '#c2d1c9',
          700: '#53636c',
          800: '#303c44',
          900: '#273138',
          950: '#1c2429',
        },
      },
      boxShadow: {
        soft: '0 2px 8px rgba(52, 66, 66, 0.04)',
        card: '0 8px 24px rgba(52, 66, 66, 0.06)',
      },
      borderRadius: {
        xl: '14px',
        '2xl': '18px',
      },
    },
  },
  plugins: [],
};
