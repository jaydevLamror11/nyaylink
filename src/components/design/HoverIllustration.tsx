'use client';

import { motion, useReducedMotion } from 'motion/react';

/** Original duotone miniatures: one brief interaction, no looping ambient animation. */
export function HoverIllustration({ variant = 'folder', className = '' }: { variant?: 'folder' | 'document' | 'path'; className?: string }) {
  const reduced = useReducedMotion();
  return <motion.svg aria-hidden viewBox="0 0 120 92" className={`h-24 w-32 shrink-0 overflow-visible text-forest ${className}`} initial="rest" animate="rest" whileHover={reduced === false ? 'active' : undefined} whileTap={reduced === false ? 'active' : undefined}>
    {variant === 'folder' ? <>
      <path d="M15 30V20a6 6 0 0 1 6-6h29l8 10h36a6 6 0 0 1 6 6v43H15Z" fill="currentColor" opacity=".15" />
      <motion.g variants={{ rest: { y: 0, rotate: 0 }, active: { y: -5, rotate: -3 } }} transition={{ duration: .45 }} style={{ transformOrigin: '60px 55px' }}><path d="M31 23h52v51H31Z" fill="rgb(var(--c-raised))" stroke="rgb(var(--c-bronze))" strokeWidth="1.5" /><path d="M40 35h33M40 43h27M40 51h30" fill="none" stroke="rgb(var(--c-bronze))" strokeWidth="1.5" /></motion.g>
      <path d="m13 38 12 40h73l13-40Z" fill="currentColor" /><path d="M40 53h38M40 61h25" stroke="rgb(var(--c-raised))" strokeWidth="1.5" fill="none" />
    </> : variant === 'document' ? <>
      <motion.g variants={{ rest: { rotate: 0, y: 0 }, active: { rotate: 4, y: -3 } }} transition={{ duration: .45 }} style={{ transformOrigin: '60px 48px' }}><path d="M30 12h42l19 19v49H30Z" fill="rgb(var(--c-raised))" stroke="currentColor" strokeWidth="1.5" /><path d="M72 12v19h19" fill="rgb(var(--c-sage))" stroke="currentColor" strokeWidth="1.5" /><path d="M42 43h36M42 52h36M42 61h22" stroke="currentColor" strokeWidth="1.5" fill="none" /></motion.g>
      <motion.path d="m73 70 6 6 13-15" fill="none" stroke="rgb(var(--c-bronze))" strokeWidth="2" strokeLinecap="round" variants={{ rest: { pathLength: 1 }, active: { pathLength: [0, 1] } }} transition={{ duration: .5 }} />
    </> : <>
      <path d="M13 71C39 71 42 20 66 20s22 44 42 44" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <motion.path d="M13 71C42 71 43 45 64 45s28 27 44 19" fill="none" stroke="rgb(var(--c-bronze))" strokeWidth="1.5" strokeDasharray="2 5" variants={{ rest: { pathLength: 1 }, active: { pathLength: [0, 1] } }} transition={{ duration: .55 }} />
      {[[13, 71], [66, 20], [64, 45], [108, 64]].map(([cx, cy], index) => <motion.rect key={index} x={cx - 4} y={cy - 4} width="8" height="8" rx="1" fill={index % 2 ? 'rgb(var(--c-bronze))' : 'currentColor'} variants={{ rest: { rotate: 0 }, active: { rotate: 90 } }} transition={{ duration: .5 }} style={{ transformOrigin: `${cx}px ${cy}px` }} />)}
    </>}
  </motion.svg>;
}
