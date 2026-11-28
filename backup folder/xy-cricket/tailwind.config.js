/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f5fa',
          100: '#e1ecf5',
          200: '#c3d9eb',
          300: '#95bfe0',
          400: '#60a0d1',
          500: '#3c84c1',
          600: '#2a6ba5',
          700: '#235686',
          800: '#20496f',
          900: '#0a192f',
          950: '#070f1d'
        },
        cricket: {
          navy: '#0a192f',
          navyDark: '#070f1d',
          navyLight: '#13233c',
          panel: '#0e1e38',
          cyan: '#0284c7',
          cyanLight: '#38bdf8',
          live: '#10b981',
          wicket: '#e11d48',
          boundary: '#f59e0b',
          six: '#059669',
          surface: '#ffffff',
          bgLight: '#f8fafc',
          cardBorder: '#e2e8f0'
        }
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
        display: ['Inter', 'sans-serif']
      }
    },
  },
  plugins: [],
}
