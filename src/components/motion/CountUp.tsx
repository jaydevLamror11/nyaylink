'use client';

import { useEffect, useMemo, useRef } from 'react';
import { animate, useInView, useReducedMotion } from 'motion/react';
import { motionTiming, standardEase } from '@/lib/motion/presets';

/** The final number is server-rendered and announced; only its decorative visual copy counts. */
export function CountUp({ value, locale = 'en-IN', className = '' }: {
  value: number;
  locale?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-16px' });
  const reduced = useReducedMotion();
  const format = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }), [locale]);
  const finalValue = Number.isFinite(value) ? value : 0;
  const label = format.format(finalValue);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (!inView || reduced) {
      element.textContent = label;
      return;
    }
    const controls = animate(0, finalValue, {
      duration: motionTiming.count,
      ease: standardEase,
      onUpdate: (current) => { element.textContent = format.format(Math.round(current)); },
      onComplete: () => { element.textContent = label; },
    });
    return () => { controls.stop(); element.textContent = label; };
  }, [finalValue, format, inView, label, reduced]);
  return <span className={className}><span className="sr-only">{label}</span><span aria-hidden="true" ref={ref}>{label}</span></span>;
}
