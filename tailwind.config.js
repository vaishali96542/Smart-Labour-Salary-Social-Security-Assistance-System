/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Dark / blue industrial palette
        industrial: {
          50:  '#e8edf5',
          100: '#c5d0e6',
          200: '#9fb1d5',
          300: '#7892c4',
          400: '#5a7ab8',
          500: '#3d62ac',
          600: '#35579a',
          700: '#2b4a83',
          800: '#223d6d',
          900: '#162a4d',
          950: '#0d1a30',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
