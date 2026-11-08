'use client';

import React from 'react';
import Image from 'next/image';
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';
import { HeroCanvas } from './HeroCanvas';
import { HeroAsk } from './HeroAsk';
import { TrustStrip } from './TrustStrip';

export const Hero: React.FC = () => {
  const shouldReduceMotion = useReducedMotion();
  const { scrollY } = useScroll();

  // Scroll parallax:
  // Background moves at 0.85x
  // Dome cutout moves at 0.92x
  // Headline moves at 1.0x (subtly separates from dome on scroll)
  const bgParallaxY = useTransform(scrollY, [0, 800], [0, shouldReduceMotion ? 0 : -120]);
  const domeParallaxY = useTransform(scrollY, [0, 800], [0, shouldReduceMotion ? 0 : -64]);

  return (
    <main
      id="main-content"
      className="relative w-full h-[100svh] min-h-[720px] overflow-hidden bg-[#0B0F17] flex flex-col justify-between"
    >
      {/* =========================================================================
          BACKGROUND & CINEMATIC FLOODLIT BUILDING LAYERS (z-0 to z-5)
          ========================================================================= */}
      <motion.div
        initial={shouldReduceMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 1.04 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
        style={{ y: bgParallaxY }}
        className="absolute inset-0 w-full h-full pointer-events-none select-none z-0"
      >
        {/* Optional WebGL Shader Canvas (falls back gracefully on mobile / reduced-motion) */}
        <HeroCanvas />

        {/* Soft halo / bloom around the whole silhouette sitting directly behind the sharp building layer:
            Duplicate of the building image with blur(40px) brightness(1.4) sepia(0.4) saturate(1.6), opacity 0.35, mix-blend: screen */}
        <div className="absolute inset-0 w-full h-full" aria-hidden="true">
          <Image
            src="/hero/court-bg.jpg"
            alt=""
            fill
            sizes="100vw"
            className="w-full h-full object-cover object-center filter blur-[40px] brightness-[1.4] sepia-[0.4] saturate-[1.6] opacity-35 mix-blend-screen"
          />
        </div>

        {/* 1. Base image with CSS filter: brightness(1.18) contrast(1.06) saturate(1.15) */}
        <div className="absolute inset-0 w-full h-full">
          <Image
            src="/hero/court-bg.jpg"
            alt="Supreme Court of India illuminated at dusk"
            fill
            priority
            sizes="100vw"
            className="w-full h-full object-cover object-center filter brightness-[1.18] contrast-[1.06] saturate-[1.15]"
          />
        </div>

        {/* Building Glow: Facade floodlight (radial-gradient 60% 35% at 50% 72% lighting up colonnade and windows, 8s pulse) */}
        <div className="absolute inset-0 facade-floodlight" aria-hidden="true" />

        {/* Building Glow: Dome and tower glow (radial-gradient 30% 30% at 50% 45%) */}
        <div className="absolute inset-0 dome-tower-glow" aria-hidden="true" />

        {/* 2. Teal-orange split tone (multiply layer, opacity 0.55, transparent 35%-85% over the building) */}
        <div className="absolute inset-0 teal-orange-grade" aria-hidden="true" />

        {/* 3. Vignette (weaker, transparent 55%, dark corners only) */}
        <div className="absolute inset-0 vignette-overlay" aria-hidden="true" />

        {/* 4. Local soft scrim behind the "Ask a legal question" block only */}
        <div className="absolute inset-0 heroask-scrim" aria-hidden="true" />

        {/* 5. Live Film Grain (SVG feTurbulence noise at 6% opacity) */}
        <div className="absolute inset-0 film-grain" aria-hidden="true" />

        {/* 6. Bottom fade into page background #0B0F17 starting at 88% height */}
        <div className="absolute inset-x-0 bottom-0 h-[12%] bottom-fade" aria-hidden="true" />
      </motion.div>

      {/* =========================================================================
          HEADLINE & EYEBROW LAYER (z-10)
          The headline sits BETWEEN the background and the dome cutout
          ========================================================================= */}
      <div className="relative z-10 w-full flex-1 flex flex-col items-center justify-start pt-[135px] sm:pt-[150px] px-6 md:px-12 pointer-events-none">
        {/* 3. Eyebrow: centered, ~150px from top, 64px gold hairlines on both sides */}
        <motion.div
          initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center justify-center gap-4 select-none mb-3 sm:mb-4"
        >
          <span className="w-[40px] sm:w-[64px] h-[1px] bg-[#C9A46A] shrink-0" aria-hidden="true" />
          <h2 className="eyebrow-text text-[11px] sm:text-[12px] uppercase tracking-[0.35em] text-[#A39B8C] text-center font-normal">
            India’s Legal Access Platform
          </h2>
          <span className="w-[40px] sm:w-[64px] h-[1px] bg-[#C9A46A] shrink-0" aria-hidden="true" />
        </motion.div>

        {/* 4. Headline: Two lines: "Justice Made" / "Accessible." (NO comma after Justice) */}
        <h1 className="w-full max-w-[1440px] mx-auto text-left sm:text-center font-display text-[clamp(58px,9.5vw,168px)] leading-[0.92] tracking-[-0.02em] select-none">
          {/* Line 1: Justice Made */}
          <motion.div
            initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="headline-gold-gradient flex items-baseline justify-start sm:justify-center flex-wrap sm:flex-nowrap gap-x-3 sm:gap-x-0"
          >
            <span>Justice</span>
            {/* Desktop wide letter gap to frame the Supreme Court dome */}
            <span
              className="hidden sm:inline-block w-[clamp(150px,22vw,360px)] shrink-0"
              aria-hidden="true"
            />
            <span>Made</span>
          </motion.div>

          {/* Line 2: Accessible. (NO comma after Justice, solid ivory / warm gold gradient) */}
          <motion.div
            initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.36, ease: [0.16, 1, 0.3, 1] }}
            className="headline-gold-gradient text-left sm:text-center mt-1 sm:mt-2"
          >
            Accessible.
          </motion.div>
        </h1>
      </div>

      {/* =========================================================================
          DEPTH EFFECT: DOME CUTOUT (z-20)
          Placed ABOVE the headline so the dome appears to rise through "Justice Made"
          Disabled on mobile (<640px)
          Filter matches base image exactly: brightness(1.18) contrast(1.06) saturate(1.15)
          ========================================================================= */}
      <motion.div
        initial={shouldReduceMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 1.04 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
        style={{ y: domeParallaxY }}
        className="absolute inset-0 w-full h-full pointer-events-none select-none z-20 hidden sm:block"
        aria-hidden="true"
      >
        <Image
          src="/hero/dome-cutout.png"
          alt=""
          fill
          priority
          unoptimized
          sizes="100vw"
          className="w-full h-full object-cover object-center filter brightness-[1.18] contrast-[1.06] saturate-[1.15]"
        />
      </motion.div>

      {/* =========================================================================
          FOREGROUND UI: HERO ASK & TRUST STRIP (z-30)
          ========================================================================= */}
      <div className="absolute inset-x-0 bottom-0 top-0 z-30 pointer-events-none w-full max-w-[1280px] mx-auto px-6 md:px-10">
        {/* 5. HeroAsk: bottom-left, aligned to container edge, 520px wide, 120px above bottom */}
        <motion.div
          initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.48, ease: [0.16, 1, 0.3, 1] }}
          className="absolute bottom-[90px] sm:bottom-[120px] left-6 sm:left-1/2 sm:-translate-x-1/2 lg:translate-x-0 lg:left-10 w-[calc(100%-48px)] sm:w-[90%] lg:w-[520px] max-w-[520px]"
        >
          <HeroAsk />
        </motion.div>

        {/* 6. TrustStrip: bottom, centered, 40px above bottom edge */}
        <motion.div
          initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.60, ease: [0.16, 1, 0.3, 1] }}
          className="absolute bottom-[40px] left-0 right-0 flex justify-center pointer-events-auto"
        >
          <TrustStrip />
        </motion.div>
      </div>
    </main>
  );
};
