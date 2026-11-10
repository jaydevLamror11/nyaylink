'use client';

import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

/**
 * Fades and lifts content in once as it scrolls into view. Content never starts fully transparent
 * (so a static capture or a slow script still shows it). Under reduced-motion a CSS rule in globals.css shows it at rest from the first paint.
 */
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      data-reveal
      className={className}
      initial={{ opacity: 0.3, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-48px' }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
