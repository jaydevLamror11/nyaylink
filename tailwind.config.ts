import type { Config } from 'tailwindcss';

/**
 * NyayLink design tokens: "chamber desk". Warm paper, ink, a bronze seal and hairline ledger rules.
 *
 * The raw values live as RGB channels in `src/app/globals.css`, so colours support opacity modifiers
 * (`bg-bronze/10`) and can be re-themed in one place. Use these names in components, not hex values.
 */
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
        parchment: channel('parchment'), // explicit parchment #F4EFE5
        sunk: channel('sunk'), // inset fields, alternate bands
        'sunk-deep': channel('sunk-deep'), // pressed / hover on sunk
        raised: channel('raised'), // cards, sheets, dialogs
        // Text
        ink: channel('ink'), // primary text
        'ink-soft': channel('ink-soft'), // long-form reading text
        muted: channel('muted'), // secondary text (AA on paper and raised)
        // Core Palette
        forest: channel('forest'), // #203C34 primary buttons, headings, brand artwork
        'forest-deep': channel('forest-deep'), // #182E28
        'forest-hover': channel('forest-hover'), // #2A4E44
        brass: channel('brass'), // #B49A70 muted brass decorative accents
        'brass-deep': channel('brass-deep'), // #91764E
        'brass-light': channel('brass-light'), // #E1D6C3
        sage: channel('sage'), // #E4ECE6 pale sage selections and pills
        'sage-deep': channel('sage-deep'), // #D2DED6
        // Legacy Accent mapping to Forest / Brass
        bronze: channel('bronze'), // fills, borders, icons (Forest)
        'bronze-deep': channel('bronze-deep'), // accent text and hover fills
        'on-accent': channel('on-accent'), // text on forest / danger fills
        // Status
        danger: channel('danger'),
        'danger-deep': channel('danger-deep'), // danger text (AA on paper and tints)
        success: channel('success'),
        warning: channel('warning'),
        // The one dark moment: hero photograph, its overlays and dark surfaces
        night: channel('night'),
        'night-deep': channel('night-deep'),
        gold: channel('gold'),
        'gold-soft': channel('gold-soft'),
        'gold-bright': channel('gold-bright'),
        cream: channel('cream'),
        stone: channel('stone'),
        // Hairlines (ink at fixed strengths) and form-control borders (3:1 against paper)
        'line-soft': 'rgb(var(--c-ink) / 0.08)',
        line: 'rgb(var(--c-ink) / 0.14)',
        'line-strong': 'rgb(var(--c-ink) / 0.24)',
        field: 'rgb(var(--c-ink) / 0.5)',
      },
      fontFamily: {
        display: ['var(--font-display)'],
        serif: ['var(--font-display)'],
        sans: ['var(--font-body)'],
        mono: ['var(--font-mono)'],
      },
      // Type scale. Sizes below 15px are for captions and metadata only.
      fontSize: {
        display: ['clamp(2.75rem, 6.4vw, 5rem)', { lineHeight: '1.02', letterSpacing: '-0.02em' }],
        h1: ['clamp(2rem, 4vw, 2.875rem)', { lineHeight: '1.1', letterSpacing: '-0.015em' }],
        h2: ['clamp(1.625rem, 3vw, 2.25rem)', { lineHeight: '1.15', letterSpacing: '-0.01em' }],
        h3: ['1.375rem', { lineHeight: '1.25' }],
        lead: ['1.125rem', { lineHeight: '1.65' }],
        body: ['1rem', { lineHeight: '1.65' }],
        small: ['0.9375rem', { lineHeight: '1.55' }],
        caption: ['0.8125rem', { lineHeight: '1.5' }],
        eyebrow: ['0.75rem', { lineHeight: '1.3', letterSpacing: '0.16em' }],
      },
      // Radius scale: controls, panels (rows, notices), sheets (dialogs, bottom sheets).
      borderRadius: {
        control: '0.5rem',
        panel: '0.75rem',
        sheet: '1.25rem',
      },
      boxShadow: {
        paper: '0 1px 0 rgb(var(--c-ink) / 0.04), 0 1px 3px rgb(60 40 10 / 0.07)',
        lift: '0 12px 36px -8px rgb(60 40 10 / 0.2)',
        sheet: '0 24px 70px -12px rgb(60 40 10 / 0.3)',
        bar: '0 -4px 20px rgb(60 40 10 / 0.08)',
      },
      spacing: {
        gutter: 'clamp(1.25rem, 4vw, 2rem)',
        section: 'clamp(4rem, 9vw, 7.5rem)',
        'section-sm': 'clamp(2.5rem, 6vw, 4.5rem)',
      },
      maxWidth: {
        page: '72rem',
        wide: '80rem',
        prose: '42rem',
      },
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
