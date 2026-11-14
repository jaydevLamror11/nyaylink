'use client';

import { motion, useReducedMotion } from 'motion/react';
import { drawPathStart, motionTiming, standardEase } from '@/lib/motion/presets';
import styles from './reduced.module.css';

/** Decorative only: callers convey the path's meaning in nearby real text. */
export function DrawPath({ d, viewBox = '0 0 240 80', className = '' }: {
  d: string;
  viewBox?: string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <svg viewBox={viewBox} className={className} fill="none" aria-hidden="true" focusable="false">
      <motion.path
        d={d}
        className={styles.draw}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduced ? false : drawPathStart}
        whileInView={{ pathLength: 1, opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: reduced ? 0 : motionTiming.draw, ease: standardEase }}
      />
    </svg>
  );
}
