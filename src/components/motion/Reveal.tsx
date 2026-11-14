'use client';

import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { fadeUpStart, motionTiming, standardEase } from '@/lib/motion/presets';
import styles from './reduced.module.css';

/** Readable before animation enhances it; native flow and focus order never change. */
export function Reveal({ children, delay = 0, className = '' }: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      data-reveal
      className={`${styles.reveal} ${className}`}
      initial={reduced ? false : fadeUpStart}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-24px' }}
      transition={{ duration: reduced ? 0 : motionTiming.reveal, delay: reduced ? 0 : Math.min(0.36, Math.max(0, delay)), ease: standardEase }}
      style={reduced ? { opacity: 1, transform: 'none' } : undefined}
    >
      {children}
    </motion.div>
  );
}
