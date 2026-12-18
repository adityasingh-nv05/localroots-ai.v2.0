import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Editorial Indian heritage palette (strict hierarchy)
        // Indigo = structure, headings, dark hero/map/sidebar bands
        indigo: {
          950: '#0b0e2e',
          900: '#11143d',
          800: '#181c52',
          700: '#24296f',
          600: '#353c96',
          500: '#4b53b5',
          400: '#6f77ce',
          300: '#9da3df',
          200: '#c7cbef',
          100: '#e6e8f8',
          50: '#f3f4fc',
        },
        // Warm cream canvas
        cream: {
          50: '#fdfbf7',
          100: '#f9f5ec',
          200: '#f1eada',
          300: '#e4dac2',
          400: '#cfc1a0',
        },
        // Turmeric = the ONE action colour (buttons, stars, highlights)
        turmeric: {
          50: '#fef8e7',
          100: '#fcebc0',
          200: '#f8d784',
          300: '#f4c048',
          400: '#f0ab1d',
          500: '#e5990e',
          600: '#c27b08',
          700: '#995f08',
        },
        // Peacock teal = trust, verified tick, open now, toggles
        teal: {
          50: '#e6f5f4',
          100: '#c1e7e5',
          200: '#8dd2ce',
          400: '#26a6a0',
          500: '#0e8e88',
          600: '#0b7570',
          700: '#085b57',
        },
        // Madder red = food category, reject actions, warnings, quote bars
        madder: {
          50: '#faeaea',
          100: '#f2cbca',
          200: '#e59d9b',
          400: '#cc4c46',
          500: '#b33029',
          600: '#96231e',
          700: '#781a16',
        },
        // Rani pink = people (stories & artisans band, clothing)
        rani: {
          50: '#fce8f1',
          100: '#f7c5dc',
          300: '#e96aa4',
          500: '#d62872',
          600: '#b71e5f',
          700: '#8e1549',
        },
        // Backward-compatible semantic aliases used by existing forms/admin pages
        brand: {
          50: '#e6f5f4',
          100: '#c1e7e5',
          200: '#8dd2ce',
          300: '#4ec0ba',
          400: '#26a6a0',
          500: '#0e8e88',
          600: '#0b7570',
          700: '#085b57',
          800: '#181c52',
          900: '#11143d',
        },
        saffron: {
          50: '#fef8e7',
          100: '#fcebc0',
          200: '#f8d784',
          400: '#f0ab1d',
          500: '#e5990e',
          600: '#c27b08',
          700: '#995f08',
        },
        ink: {
          900: '#141738',
          700: '#35395c',
          500: '#5e6282',
          300: '#b2b4c9',
          100: '#e6dfd1',
          50: '#f9f5ec',
        },
      },
      fontFamily: {
        display: ['var(--font-eczar)', 'var(--font-noto-serif-kannada)', 'Georgia', 'serif'],
        poster: ['var(--font-rozha)', 'var(--font-noto-serif-kannada)', 'Georgia', 'serif'],
        sans: ['var(--font-hind)', 'var(--font-noto-sans-kannada)', 'system-ui', 'sans-serif'],
        kn: ['var(--font-noto-sans-kannada)', 'var(--font-hind)', 'sans-serif'],
        'kn-serif': ['var(--font-noto-serif-kannada)', 'var(--font-eczar)', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(17,20,61,.05), 0 6px 18px rgba(17,20,61,.06)',
        signboard: '0 2px 4px rgba(17,20,61,.06), 0 10px 24px rgba(17,20,61,.08)',
        lift: '0 12px 32px rgba(11,14,46,.18)',
        map: '0 24px 60px rgba(4,6,22,.55)',
      },
    },
  },
  plugins: [],
};

export default config;
