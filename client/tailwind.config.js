/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#2563EB',
        'primary-dark': '#1D4ED8',
        secondary: '#60A5FA',
        background: '#F8FAFC',
        surface: '#FFFFFF',
        'surface-secondary': '#F1F5F9',
        'text-primary': '#0F172A',
        'text-secondary': '#64748B',
        success: '#16A34A',
        warning: '#F59E0B',
        error: '#DC2626',
        'food-accent': '#F97316'
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}

