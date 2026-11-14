import type { Config } from 'tailwindcss';

/** One warm-light forest/brass system. Exact values and usage: docs/REDESIGN.md. */
const channel = (name: string) => `rgb(var(--c-${name}) / <alpha-value>)`;

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Surfaces
        paper: channel('paper'), // page background
        sunk: channel('sunk'), // inset fields, alternate bands
        'sunk-deep': channel('sunk-deep'), // pressed / hover on sunk
        raised: channel('raised'), // cards, sheets, dialogs
        // Text
        ink: channel('ink'), // primary text
        'ink-soft': channel('ink-soft'), // long-form reading text
        muted: channel('muted'), // secondary text (AA on paper and raised)
        // Accent
        bronze: channel('bronze'), // fills, borders, icons
        'bronze-deep': channel('bronze-deep'), // accent text and hover fills (AA on paper)
        'on-accent': channel('on-accent'), // text on bronze / danger fills
        // Status
        danger: channel('danger'),
        'danger-deep': channel('danger-deep'), // danger text (AA on paper and tints)
        success: channel('success'),
        warning: channel('warning'),
        forest: channel('forest'),
        'forest-hover': channel('forest-hover'),
        sage: channel('sage'),
        'sage-deep': channel('sage-deep'),
        gold: channel('gold'), // decorative only: meaningful text/icons use bronze
        'success-tint': channel('success-tint'),
        'warning-tint': channel('warning-tint'),
        'danger-tint': channel('danger-tint'),
        'line-soft': channel('line-soft'),
        line: channel('line'),
        'line-strong': channel('line-strong'),
        field: channel('field'),
      },
      fontFamily: {
        display: ['var(--font-display)'],
        serif: ['var(--font-display)'],
        sans: ['var(--font-body)'],
        mono: ['var(--font-mono)'],
      },
      fontSize: {
        display: ['clamp(3rem, 6.7vw, 6rem)', { lineHeight: '1.02', letterSpacing: '-0.04em' }],
        h1: ['clamp(2.25rem, 4vw, 3.75rem)', { lineHeight: '1.08', letterSpacing: '-0.035em' }],
        h2: ['clamp(1.875rem, 2.8vw, 2.625rem)', { lineHeight: '1.15', letterSpacing: '-0.025em' }],
        h3: ['clamp(1.5rem, 2vw, 1.625rem)', { lineHeight: '1.2', letterSpacing: '-0.02em' }],
        lead: ['clamp(1.125rem, 1.6vw, 1.25rem)', { lineHeight: '1.55', letterSpacing: '-0.015em' }],
        body: ['1rem', { lineHeight: '1.6', letterSpacing: '-0.01em' }],
        small: ['0.9375rem', { lineHeight: '1.5' }],
        caption: ['0.8125rem', { lineHeight: '1.5' }],
        eyebrow: ['0.75rem', { lineHeight: '1.4', letterSpacing: '0.16em' }],
        stat: ['clamp(2.75rem, 4vw, 3.5rem)', { lineHeight: '1', letterSpacing: '-0.035em' }],
      },
      borderRadius: { control: '0.75rem', panel: '1rem', sheet: '1.25rem', dialog: '1.5rem', tile: '0.875rem' },
      boxShadow: {
        paper: '0 2px 12px rgb(15 59 44 / .035), 0 1px 2px rgb(15 59 44 / .025)',
        lift: '0 8px 24px rgb(15 59 44 / .07)',
        sheet: '0 20px 60px rgb(15 59 44 / .12)',
        bar: '0 -4px 20px rgb(15 59 44 / .045)',
      },
      spacing: {
        gutter: 'clamp(1.25rem, 4.45vw, 4rem)',
        section: 'clamp(3rem, 7vw, 6rem)',
        'section-sm': '2rem',
      },
      maxWidth: { page: '75rem', wide: '82rem', prose: '45rem' },
      transitionDuration: {
        fast: '120ms',
        base: '200ms',
        slow: '400ms',
      },
      transitionTimingFunction: {
        standard: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};

export default config;
