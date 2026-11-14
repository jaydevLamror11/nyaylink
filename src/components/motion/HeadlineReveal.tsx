'use client';

import { motion, useReducedMotion } from 'motion/react';
import { headlineStart, motionTiming, standardEase } from '@/lib/motion/presets';
import styles from './reduced.module.css';

/** Lines, not letters: Indic conjuncts remain intact and the heading is read once. */
export function HeadlineReveal({ lines, as: Tag = 'h2', className = '' }: {
  lines: string[];
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <Tag className={className}>
      <span className="sr-only">{lines.join(' ')}</span>
      {lines.map((line, index) => (
        <motion.span
          key={`${index}:${line}`}
          aria-hidden="true"
          data-reveal
          className={`block ${styles.reveal}`}
          initial={reduced ? false : headlineStart}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-24px' }}
          transition={{ duration: reduced ? 0 : motionTiming.headline, delay: reduced ? 0 : Math.min(index * motionTiming.headlineStagger, 0.32), ease: standardEase }}
          style={reduced ? { opacity: 1, transform: 'none' } : undefined}
        >
          {line}
        </motion.span>
      ))}
    </Tag>
  );
}
