/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        dmd: {
          bg: '#0b1120',
          nav: '#0e1525',
          card: '#111a2e',
          'card-alt': '#0d1628',
          border: '#1a2540',
          'border-light': '#243352',
          text: '#e1e7ef',
          'text-mid': '#8892a4',
          'text-dim': '#4e5a6e',
          blue: '#3b9eff',
          'blue-bg': '#152847',
          'blue-border': '#1e3d6e',
          cyan: '#00d4aa',
          red: '#ff4d4d',
          'red-bg': '#2d1425',
          orange: '#ff9f43',
          green: '#2ecc71',
          'green-bg': '#122d1f',
          purple: '#a78bfa',
          amber: '#f0b429',
        },
      },
      fontFamily: {
        sans: ["'Segoe UI'", '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
