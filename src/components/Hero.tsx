'use client';

import React from 'react';
import Image from 'next/image';
import { motion, useReducedMotion } from 'framer-motion';
import { RotatingBadge } from './RotatingBadge';
import { VerticalScrollIndicator } from './VerticalScrollIndicator';
import { AICard } from './AICard';
import { BottomTagline } from './BottomTagline';

export const Hero: React.FC = () => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <main
      id="main-content"
      className="relative w-full h-[100svh] min-h-[700px] overflow-hidden bg-[#0A0E16]"
    >
      {/* =========================================================================
          BACKGROUND IMAGE & MINIMAL OVERLAYS
          ========================================================================= */}
      <motion.div
        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-0 w-full h-full pointer-events-none select-none z-0"
      >
        {/* Full-bleed court photo with exact grading */}
        <div className="absolute inset-0 w-full h-full">
          <Image
            src="/hero/court-bg.jpg"
            alt="Supreme Court of India illuminated at dusk"
            fill
            priority
            sizes="100vw"
            className="w-full h-full object-cover object-[52%_24%] filter brightness-[1.05] contrast-[1.05] saturate-[1.08]"
          />
        </div>

        {/* 1. Top darkening for navbar: linear-gradient(to bottom, rgba(8,12,20,0.75) 0%, rgba(8,12,20,0) 22%) */}
        <div
          className="absolute inset-x-0 top-0 h-[22vh] pointer-events-none"
          style={{
            background:
              'linear-gradient(to bottom, rgba(8, 12, 20, 0.75) 0%, rgba(8, 12, 20, 0) 100%)',
          }}
          aria-hidden="true"
        />

        {/* 2. Bottom fade: linear-gradient(to top, rgba(8,12,20,0.85) 0%, rgba(8,12,20,0) 14%) */}
        <div
          className="absolute inset-x-0 bottom-0 h-[14vh] pointer-events-none"
          style={{
            background:
              'linear-gradient(to top, rgba(8, 12, 20, 0.85) 0%, rgba(8, 12, 20, 0) 100%)',
          }}
          aria-hidden="true"
        />

        {/* 3. Sun glint: small bright warm lens glint at right edge of dome's drum (~61% left, ~38% top) */}
        <div
          className="absolute pointer-events-none select-none"
          style={{
            left: '61%',
            top: '38%',
            transform: 'translate(-50%, -50%)',
            mixBlendMode: 'screen',
          }}
          aria-hidden="true"
        >
          {/* Radial-gradient core rgba(255,235,190,1) fading to transparent over ~70px */}
          <div
            className="w-[72px] h-[72px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 235, 190, 1) 0%, rgba(255, 200, 110, 0.6) 24%, transparent 70%)',
            }}
          />
          {/* Faint horizontal streak 160px wide at 30% opacity */}
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[160px] h-[3px] rounded-full opacity-30"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255, 235, 190, 1) 50%, transparent 100%)',
            }}
          />
        </div>
      </motion.div>

      {/* =========================================================================
          EYEBROW (centered at ~16.5% from top)
          ========================================================================= */}
      <motion.div
        initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
        className="absolute left-0 right-0 z-20 flex items-center justify-center gap-4 select-none px-4 pointer-events-none"
        style={{ top: '16.5vh' }}
      >
        <span className="w-[48px] sm:w-[72px] h-[1px] bg-[#C9A46A] shrink-0" aria-hidden="true" />
        <h2 className="text-[12px] sm:text-[14px] uppercase tracking-[0.45em] text-[#C9A46A] text-center font-normal">
          India’s Legal Access Platform
        </h2>
        <span className="w-[48px] sm:w-[72px] h-[1px] bg-[#C9A46A] shrink-0" aria-hidden="true" />
      </motion.div>

      {/* =========================================================================
          HEADLINE (in front of the building, no layering behind)
          Exact text: "Justice,     Made" / "Accessible." (WITH comma)
          Font: Playfair Display 500, ~8.6vw, line-height 0.95, letter-spacing -0.01em
          Line 1 baseline ~35% vh, Line 2 baseline ~50% vh
          ========================================================================= */}
      <div className="absolute inset-x-0 z-20 w-full flex flex-col items-center select-none pointer-events-none px-6">
        <h1 className="w-full text-center font-playfair font-medium text-[clamp(48px,8.6vw,144px)] leading-[0.95] tracking-[-0.01em]">
          {/* Line 1: Justice,     Made */}
          <motion.div
            initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="headline-gradient flex items-baseline justify-center flex-wrap sm:flex-nowrap gap-x-2 sm:gap-x-0"
            style={{ marginTop: '22.8vh' }}
          >
            <span>Justice,</span>
            {/* Desktop wide gap (~13vw) framing the dome */}
            <span
              className="hidden sm:inline-block w-[clamp(100px,13vw,220px)] shrink-0"
              aria-hidden="true"
            />
            <span>Made</span>
          </motion.div>

          {/* Line 2: Accessible. (overlapping dome's drum, baseline ~50% vh) */}
          <motion.div
            initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.36, ease: [0.16, 1, 0.3, 1] }}
            className="headline-gradient text-center mt-[1.6vh]"
          >
            Accessible.
          </motion.div>
        </h1>
      </div>

      {/* =========================================================================
          ROTATING BADGE (top-right, center ~88.8% left, ~22.5% top, diameter ~7.54vw)
          ========================================================================= */}
      <motion.div
        initial={shouldReduceMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.9, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
      >
        <RotatingBadge />
      </motion.div>

      {/* =========================================================================
          VERTICAL SCROLL INDICATOR (right edge, ~96% left)
          ========================================================================= */}
      <VerticalScrollIndicator />

      {/* =========================================================================
          AI CARD (bottom-left, left ~4.19vw, top ~65.9vh, width ~33.7vw, height ~23.0vh)
          ========================================================================= */}
      <motion.div
        initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.48, ease: [0.16, 1, 0.3, 1] }}
        className="ai-card-container absolute z-30 left-1/2 -translate-x-1/2 lg:translate-x-0 w-[92vw] lg:w-[33.7vw] bottom-[11vh] lg:bottom-auto"
      >
        <AICard />
      </motion.div>

      <style jsx global>{`
        @media (min-width: 1024px) {
          .ai-card-container {
            left: 4.19vw !important;
            top: 65.9vh !important;
            bottom: auto !important;
            transform: none !important;
            width: 33.7vw !important;
          }
        }
      `}</style>

      {/* =========================================================================
          BOTTOM TAGLINE (centered at ~94% vh)
          ========================================================================= */}
      <BottomTagline />
    </main>
  );
};
