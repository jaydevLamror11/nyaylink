/**
 * NyayLink Design Tokens
 * 1:1 match with /public/reference.png
 */

export const colors = {
  bg: '#0A0E16',
  ink: '#F3EDE2',
  gold: '#C9A46A',
  goldLight: '#E9CFA0',
  goldLogo: '#D9B77E',
  hairline: 'rgba(201, 164, 106, 0.15)',
  headlineGradient: {
    start: '#FFF6E4',
    middle: '#F3DDB0',
    end: '#D9B477',
  },
} as const;

export const typography = {
  display: {
    fontFamily: 'var(--font-playfair)',
    fontWeight: '500',
    letterSpacing: '-0.01em',
    lineHeight: '0.95',
  },
  body: {
    fontFamily: 'var(--font-geist)',
  },
} as const;
