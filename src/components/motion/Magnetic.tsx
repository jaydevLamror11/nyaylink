'use client';

import { cloneElement, isValidElement, useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { animate, motion, useMotionValue, useReducedMotion } from 'motion/react';
import { motionTiming, standardEase } from '@/lib/motion/presets';
import styles from './reduced.module.css';

/** Only the visual contents move: the native button/link hit area and focus outline stay fixed. */
export function Magnetic({ children, className = '' }: { children: ReactNode; className?: string }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const reduced = useReducedMotion();
  const focused = useRef(false);
  useEffect(() => {
    if (reduced) { x.stop(); y.stop(); x.set(0); y.set(0); }
  }, [reduced, x, y]);
  const reset = () => {
    const transition = { duration: reduced ? 0 : motionTiming.magneticReturn, ease: standardEase };
    animate(x, 0, transition);
    animate(y, 0, transition);
  };
  const move = (event: PointerEvent<HTMLSpanElement>) => {
    if (reduced || focused.current || event.pointerType !== 'mouse' || !window.matchMedia('(min-width: 1024px) and (pointer: fine)').matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    x.set(Math.max(-4, Math.min(4, ((event.clientX - bounds.left) / bounds.width - 0.5) * 8)));
    y.set(Math.max(-4, Math.min(4, ((event.clientY - bounds.top) / bounds.height - 0.5) * 8)));
  };
  const element = isValidElement<{ children?: ReactNode }>(children)
    ? cloneElement(children, {}, <motion.span className={`inline-flex items-center justify-center ${styles.magneticContent}`} style={{ x, y, gap: 'inherit' }}>{children.props.children}</motion.span>)
    : children;
  return (
    <span
      className={`inline-flex ${className}`}
      onPointerMove={move}
      onPointerLeave={reset}
      onFocusCapture={() => { focused.current = true; reset(); }}
      onBlurCapture={() => { focused.current = false; }}
    >
      {element}
    </span>
  );
}
