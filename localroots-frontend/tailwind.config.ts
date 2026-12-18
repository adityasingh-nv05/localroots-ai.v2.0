import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // brand: earthy green (roots) + warm saffron accent
        brand: { 50: '#f0f8f1', 100: '#dbeedd', 200: '#b9ddbe', 300: '#8cc596', 400: '#5aa56b', 500: '#388a4d', 600: '#2a6e3d', 700: '#235833', 800: '#1f462b', 900: '#1a3a25' },
        saffron: { 50: '#fff8eb', 100: '#ffeccc', 200: '#ffd68f', 400: '#f9a825', 500: '#ef8f0b', 600: '#d06f06', 700: '#a65109' },
        ink: { 900: '#1c2420', 700: '#3b4741', 500: '#66736c', 300: '#aab5af', 100: '#e8eeea', 50: '#f5f8f6' },
      },
      boxShadow: { card: '0 1px 2px rgba(28,36,32,.06), 0 4px 14px rgba(28,36,32,.06)' },
    },
  },
  plugins: [],
};
export default config;
