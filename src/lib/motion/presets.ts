import type { Transition, Variants } from 'motion/react';

/** Presentation-only timing vocabulary; durations are seconds, distances CSS pixels. */
export const standardEase = [0.22, 1, 0.36, 1] as const;
export const motionTiming = {
  fast: 0.12,
  standard: 0.2,
  reveal: 0.4,
  stagger: 0.06,
  maxStagger: 0.36,
  headline: 0.48,
  headlineStagger: 0.08,
  count: 0.65,
  draw: 0.6,
  magneticReturn: 0.16,
  shared: 0.28,
} as const;

export const fadeUpStart = { opacity: 0.5, y: 12 };
export const headlineStart = { opacity: 0.5, y: 16 };
export const drawPathStart = { pathLength: 0, opacity: 0.5 };

export const fadeUp: Variants = {
  rest: fadeUpStart,
  visible: { opacity: 1, y: 0, transition: { duration: motionTiming.reveal, ease: standardEase } },
};

export const headlineLine: Variants = {
  rest: headlineStart,
  visible: { opacity: 1, y: 0, transition: { duration: motionTiming.headline, ease: standardEase } },
};

export const drawPath: Variants = {
  rest: drawPathStart,
  visible: { pathLength: 1, opacity: 1, transition: { duration: motionTiming.draw, ease: standardEase } },
};

export const sharedElement: Transition = { duration: motionTiming.shared, ease: standardEase };

export const staggerDelay = (index: number) =>
  Math.min(Math.max(0, index) * motionTiming.stagger, motionTiming.maxStagger);
