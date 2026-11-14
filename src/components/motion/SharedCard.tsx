'use client';

import type { ReactNode } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { sharedElement } from '@/lib/motion/presets';
import styles from './reduced.module.css';

/** Opt-in shared presentation group. It owns no route, navigation or data behaviour. */
export function SharedLayout({ children, id }: { children: ReactNode; id?: string }) {
  return <LayoutGroup id={id}>{children}</LayoutGroup>;
}

export function SharedCard({ layoutId, children, className = '' }: {
  layoutId: string;
  children: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      layout={reduced ? false : 'position'}
      layoutId={reduced ? undefined : layoutId}
      transition={reduced ? { duration: 0 } : sharedElement}
      className={`${styles.reveal} ${className}`}
    >
      {children}
    </motion.div>
  );
}
