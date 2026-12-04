import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    path.resolve(__dirname, 'index.html'),
    path.resolve(__dirname, 'src/**/*.{js,ts,jsx,tsx}'),
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./client/index.html",
    "./client/src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#E23744',
          hover: '#C81E2E',
          dark: '#A51422',
          soft: '#FFF1F2',
          tint: '#FFE1E4',
        },
        rausch: '#E23744',
        'rausch-dark': '#C81E2E',
        canvas: '#FFFFFF',
        offwhite: '#F7F7F7',
        'offwhite-hover': '#EBEBEB',
        ink: {
          DEFAULT: '#222222',
          secondary: '#6A6A6A',
          muted: '#8C8C8C',
        },
        line: {
          DEFAULT: '#EBEBEB',
          strong: '#DDDDDD',
        },
        primary: {
          DEFAULT: '#E23744',
          hover: '#C81E2E',
          dark: '#A51422',
          soft: '#FFF1F2',
        },
        accent: {
          DEFAULT: '#E23744',
          hover: '#C81E2E',
          dark: '#A51422',
          light: '#FFF1F2',
        },
        fresh: {
          DEFAULT: '#16A34A',
          dark: '#15803D',
          soft: '#ECFDF3',
        },
        background: '#FFFFFF',
        surface: '#F7F7F7',
        'text-primary': '#222222',
        'text-secondary': '#6A6A6A',
        'text-muted': '#8C8C8C',
      },
      fontFamily: {
        sans: ['Figtree', '-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', '"Helvetica Neue"', 'Arial', 'sans-serif'],
        display: ['Figtree', '-apple-system', 'BlinkMacSystemFont', '"SF Pro Display"', '"Helvetica Neue"', 'Arial', 'sans-serif'],
        cursive: ['Figtree', 'sans-serif'],
      },
      boxShadow: {
        subtle: '0 1px 2px rgba(0, 0, 0, 0.08)',
        card: '0 2px 8px rgba(0, 0, 0, 0.08)',
        'card-hover': '0 6px 16px rgba(0, 0, 0, 0.12)',
        float: '0 6px 20px rgba(0, 0, 0, 0.2)',
        search: '0 3px 12px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.08)',
        'search-active': '0 6px 20px rgba(0, 0, 0, 0.2)',
        menu: '0 2px 16px rgba(0, 0, 0, 0.12)',
      },
      transitionTimingFunction: {
        airy: 'cubic-bezier(0.2, 0, 0, 1)',
      },
    },
  },
  plugins: [],
};
