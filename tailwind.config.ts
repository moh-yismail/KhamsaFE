import { type Config } from 'tailwindcss';

export default {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx}',
    './src/components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        cream: '#FFFDF5',
        ink: '#1A1A1A',
        gold: '#D4A853',
        'gold-deep': '#B89434',
        'cream-soft': '#F5F0E8',
        'cream-deep': '#E8E4DC',
        'ink-muted': '#737373',
        'cream/60': '#9FA5A0',
        'gold/15': '#D4A85320',
        'gold-deep/10': '#B8943415',
        'ink/60': '#4A4A4A',
      },
    },
  },
  plugins: [],
} satisfies Config;