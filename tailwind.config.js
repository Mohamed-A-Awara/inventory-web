/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'Segoe UI', 'Tahoma', 'sans-serif'],
      },
      colors: {
        ink: {
          900: '#0b1220',
          800: '#111a2c',
          700: '#1a2438',
        },
      },
    },
  },
  plugins: [],
};
