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
        dark: {
          50: '#F3F4F6',
          800: '#1F2937',
          900: '#111827',
          950: '#030712'
        },
        brand: {
          deep: '#0F172A',
          blue: '#1E293B',
          teal: '#0D9488',
          accent: '#10B981'
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
