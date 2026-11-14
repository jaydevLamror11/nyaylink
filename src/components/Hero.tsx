'use client';

import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useT } from '@/lib/i18n/locale';
import { VerticalScrollIndicator } from './VerticalScrollIndicator';
import { AICard } from './AICard';

export const Hero: React.FC = () => {
  const t = useT();
  const shouldReduceMotion = useReducedMotion();

  return (
    <section
      id="home"
      aria-label="NyayLink"
      className="relative w-full h-[100svh] min-h-[700px] overflow-hidden bg-paper"
    >
      {/* =========================================================================
          EYEBROW (center ~16.5% from top)
          ========================================================================= */}
      <motion.div
        initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
        className="absolute left-0 right-0 z-20 flex items-center justify-center gap-4 select-none px-4 pointer-events-none"
        style={{ top: '13.6vh' }}
      >
        <span className="w-[48px] sm:w-[72px] h-[1px] bg-bronze shrink-0" aria-hidden="true" />
        <h2
          data-nl="eyebrow"
          className="text-[12px] sm:text-[14px] uppercase tracking-[0.45em] text-bronze text-center font-normal"
        >
          {t('India’s Legal Access Platform')}
        </h2>
        <span className="w-[48px] sm:w-[72px] h-[1px] bg-bronze shrink-0" aria-hidden="true" />
      </motion.div>

      {/* =========================================================================
          HEADLINE
          Line 1: "Justice," + gap (~10.4vw) + "Made"
          Line 2: "Accessible."
          ========================================================================= */}
      <div className="absolute inset-x-0 z-20 w-full flex flex-col items-center select-none pointer-events-none px-6">
        <h1 className="w-full text-center font-display font-medium text-[clamp(48px,8.6vw,144px)] leading-[0.95] tracking-[-0.01em]">
          <motion.div
            initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="headline-display flex items-baseline justify-center flex-wrap sm:flex-nowrap gap-x-[0.3em] sm:gap-x-0"
            style={{ marginTop: '22.6vh' }}
          >
            <span data-nl="line1-word1">{t("Justice,")}</span>
            <span
              data-nl="line1-gap"
              className="hidden sm:inline-block w-[clamp(42px,10.9vw,198px)] shrink-0"
              aria-hidden="true"
            />
            <span data-nl="line1-word2">{t("Made")}</span>
          </motion.div>

          <motion.div
            initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.36, ease: [0.16, 1, 0.3, 1] }}
            className="headline-display text-center mt-[1.2vh]"
          >
            <span data-nl="line2">{t("Accessible.")}</span>
          </motion.div>
        </h1>
      </div>

      {/* =========================================================================
          VERTICAL SCROLL INDICATOR (right edge, LEGAL at ~31% vh)
          ========================================================================= */}
      <VerticalScrollIndicator />

      {/* =========================================================================
          AI CARD (left ~4.19vw, top ~69vh, width ~32.7vw, height ~19vh)
          ========================================================================= */}
      <motion.div
        initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.48, ease: [0.16, 1, 0.3, 1] }}
        className="ai-card-container absolute z-30 inset-x-0 mx-auto lg:right-auto lg:mx-0 w-[92vw] lg:w-[32.7vw] bottom-[17vh] sm:bottom-[12vh] lg:bottom-auto h-[176px] lg:h-[19vh] min-h-[168px] max-h-[236px]"
      >
        <AICard />
      </motion.div>

      <style jsx global>{`
        @media (min-width: 1024px) {
          .ai-card-container {
            left: 4.19vw !important;
            top: 69vh !important;
            bottom: auto !important;
            transform: none !important;
            width: 32.7vw !important;
            height: 19vh !important;
          }
        }
      `}</style>

    </section>
  );
};
