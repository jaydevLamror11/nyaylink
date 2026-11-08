/**
 * NyayLink Design Tokens
 * 
 * Strict palette and typography tokens for Indian legal-access institution portal.
 * Restrained, cinematic, premium.
 */

export const colors = {
  bg: '#0B0F17', // near-black navy
  ink: '#F3EDE2', // warm ivory, primary text & UI
  muted: '#A39B8C', // secondary text, borders, placeholders
  gold: '#C9A46A', // thin rules, active nav underline, button borders, focus rings
  hairline: 'rgba(243, 237, 226, 0.12)', // subtle architectural borders
  headlineGradient: {
    from: '#F6E7C8', // pale champagne
    via: '#E2BE84', // warm gold
    to: '#B98A4E', // deep antique gold
  },
  headlineShadow: '0 2px 30px rgba(201, 164, 106, 0.25)',
} as const;

export const typography = {
  display: {
    fontFamily: 'var(--font-instrument-serif)',
    fontWeight: '400',
    letterSpacing: '-0.02em',
    lineHeight: '0.95',
  },
  body: {
    fontFamily: 'var(--font-geist-sans)',
  },
  eyebrow: {
    fontFamily: 'var(--font-geist-sans)',
    fontSize: '12px',
    textTransform: 'uppercase',
    letterSpacing: '0.35em',
    color: colors.muted,
  },
} as const;
