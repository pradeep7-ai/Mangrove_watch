/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: '#F4F7F5',
        surface: '#FFFFFF',
        'border-subtle': '#E5ECE8',
        brand: {
          50: '#F0FDF4',
          100: '#DCFCE7',
          500: '#16A34A',
          600: '#115E38',
          700: '#0F5132',
          800: '#0B3D26',
          900: '#052316',
        },
        forecast: {
          blue: '#2563EB',
          light: 'rgba(37, 99, 235, 0.16)',
        },
        risk: {
          low: {
            DEFAULT: '#10B981',
            bg: '#D1FAE5',
            text: '#065F46',
            border: '#A7F3D0',
          },
          mod: {
            DEFAULT: '#F59E0B',
            bg: '#FEF3C7',
            text: '#92400E',
            border: '#FDE68A',
          },
          high: {
            DEFAULT: '#EF4444',
            bg: '#FEE2E2',
            text: '#991B1B',
            border: '#FECACA',
          },
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        'card': '0 2px 10px -2px rgba(17, 94, 56, 0.04), 0 4px 20px -2px rgba(17, 94, 56, 0.06)',
        'elevated': '0 10px 25px -5px rgba(17, 94, 56, 0.08), 0 8px 10px -6px rgba(17, 94, 56, 0.04)',
      },
    },
  },
  plugins: [],
}
