'use client';

import type { ReactNode } from 'react';
import { Reveal } from './Reveal';
import { staggerDelay } from '@/lib/motion/presets';

/** Grouping is deliberately unopinionated about a list's native semantics. */
export function Stagger({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={className}>{children}</div>;
}

/** The index-based delay has a 360ms ceiling even for a long group. */
export function StaggerItem({ index = 0, children, className = '' }: {
  index?: number;
  children: ReactNode;
  className?: string;
}) {
  return <Reveal className={className} delay={staggerDelay(index)}>{children}</Reveal>;
}
