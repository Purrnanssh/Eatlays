import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    path.resolve(__dirname, 'client/index.html'),
    path.resolve(__dirname, 'client/src/**/*.{js,ts,jsx,tsx}'),
    "./client/index.html",
    "./client/src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'electric-lime': '#8FFF00',
        'neon-highlight': '#A3FF12',
        'lime-hover': '#70D900',
        'neo-lime': '#8FFF00',
        'bright-lime': '#A3FF12',
        'deep-lime': '#70D900',
        'soft-lime': '#A3FF12',
        'main-bg': '#050705',
        'secondary-bg': '#090C09',
        'dark-section': '#070A07',
        'forest-black': '#050705',
        'ink-black': '#090C09',
        'surface-dark': '#101710',
        'surface-elevated': '#151F15',
        'surface-secondary': '#1B271B',
        'border-dark': '#263323',
        'border-subtle': '#1B261B',
        'border-lime': 'rgba(143, 255, 0, 0.35)',
        'primary-white': '#F5F7F2',
        'secondary-text': '#B1B9AF',
        'muted-text': '#929B90',
        success: '#8FFF00',
        warning: '#FFB547',
        error: '#FF5555',
        info: '#67A6C8',
        primary: {
          DEFAULT: '#8FFF00',
          hover: '#A3FF12',
          dark: '#70D900',
          soft: '#A3FF12'
        },
        accent: {
          DEFAULT: '#8FFF00',
          hover: '#A3FF12',
          dark: '#70D900',
          light: '#A3FF12'
        },
        background: '#050705',
        surface: '#101710',
        'brand-dark': '#050705',
        'text-primary': '#F5F7F2',
        'text-secondary': '#B1B9AF',
        'text-muted': '#929B90',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Manrope', 'Inter', 'sans-serif'],
      },
      boxShadow: {
        'lime-sm': '0 2px 8px rgba(143, 255, 0, 0.15)',
        'lime-glow': '0 0 18px rgba(143, 255, 0, 0.16)',
        'lime-glow-lg': '0 0 28px rgba(143, 255, 0, 0.32)',
        'dark-card': '0 8px 30px rgba(0, 0, 0, 0.75)',
        'dark-elevated': '0 12px 40px rgba(0, 0, 0, 0.85)',
      }
    },
  },
  plugins: [],
}
