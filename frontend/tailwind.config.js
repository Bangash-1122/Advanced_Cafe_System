/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        cafe: {
          50: '#FAF6F0',
          100: '#F4ECE1',
          200: '#E8D9C5',
          300: '#D5BE9F',
          400: '#B8976C',
          500: '#946E3F',
          600: '#75542E',
          700: '#563B20',
          800: '#382514',
          900: '#1F130A',
          950: '#120A05',
        },
        surface: {
          dark: '#0B0F19',
          card: '#111827',
          cardHover: '#1F2937',
          border: '#1F2937',
          subtle: '#374151',
        },
        brand: {
          amber: '#F59E0B',
          amberDark: '#D97706',
          emerald: '#10B981',
          emeraldDark: '#059669',
          rose: '#F43F5E',
          cyan: '#06B6D4',
        }
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.45)',
        'glow-amber': '0 0 25px -4px rgba(245, 158, 11, 0.35)',
        'glow-emerald': '0 0 25px -4px rgba(16, 185, 129, 0.35)',
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
