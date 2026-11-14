'use client';
import { useRef, type ReactNode } from 'react';
import { useLandingMotion } from '@/lib/motion/use-landing-motion';
/** The landing-only scroll enhancement never runs on application routes. */
export function LandingExperience({children}:{children:ReactNode}) {
  const root=useRef<HTMLDivElement>(null);
  useLandingMotion(root);
  return <div ref={root}>{children}</div>;
}
