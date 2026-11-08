import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: '#0B0F17',
        ink: '#F3EDE2',
        muted: '#A39B8C',
        gold: '#C9A46A',
        hairline: 'rgba(243, 237, 226, 0.12)',
      },
      fontFamily: {
        display: ['var(--font-instrument-serif)', 'Instrument Serif', 'Georgia', 'serif'],
        sans: ['var(--font-geist-sans)', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
