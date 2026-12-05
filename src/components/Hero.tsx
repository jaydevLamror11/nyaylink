'use client';

import React from 'react';
import Image from 'next/image';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { useT } from '@/lib/i18n/locale';
import { useSession } from '@/lib/auth/use-session';
import { RotatingBadge } from './RotatingBadge';
import { VerticalScrollIndicator } from './VerticalScrollIndicator';
import { AICard } from './AICard';
import { AdvocatePanel, ConsultationRequestsPanel, ServiceSearchPanel } from './HeroServicePanels';
import styles from './Hero.module.css';

// 20px-wide JPEG of the photo (about 600 bytes), shown blurred until the real image arrives.
const COURT_BLUR =
  'data:image/jpeg;base64,/9j/2wBDABALDA4MChAODQ4SERATGCgaGBYWGDEjJR0oOjM9PDkzODdASFxOQERXRTc4UG1RV19iZ2hnPk1xeXBkeFxlZ2P/2wBDARESEhgVGC8aGi9jQjhCY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2P/wAARCAALABQDASIAAhEBAxEB/8QAGAAAAwEBAAAAAAAAAAAAAAAAAAMEBQb/xAAeEAEAAgICAwEAAAAAAAAAAAABAAIDERMxBSEiMv/EABUBAQEAAAAAAAAAAAAAAAAAAAEC/8QAGREAAgMBAAAAAAAAAAAAAAAAAAEREkEC/9oADAMBAAIRAxEAPwDicWHkNialz48tio0/duzcyq2QdMZzZNV+311B2wea6huXBxZGlrGyEmVsqqsJSklwf//Z';

export const Hero: React.FC = () => {
  const t = useT();
  const shouldReduceMotion = useReducedMotion();
  const session = useSession({ showPublicOnError: true });
  const advocate = session?.role === 'advocate';
  // Scroll parallax: the photograph drifts down at a fraction of the scroll speed, the headline lifts away.
  const { scrollY } = useScroll();
  const photoY = useTransform(scrollY, [0, 900], [0, shouldReduceMotion ? 0 : 140]);
  const headlineY = useTransform(scrollY, [0, 700], [0, shouldReduceMotion ? 0 : -70]);
  const headlineFade = useTransform(scrollY, [0, 500], [1, shouldReduceMotion ? 1 : 0.15]);

  return (
    <section
      id="home"
      data-surface="dark"
      aria-label="NyayLink"
      className={`${styles.hero} relative flex w-full flex-col overflow-hidden bg-night`}
    >
      {/* =========================================================================
          BACKGROUND IMAGE & MINIMAL OVERLAYS
          ========================================================================= */}
      <motion.div
        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        className={`${styles.backdrop} pointer-events-none absolute inset-x-0 top-0 z-0 select-none bg-night`}
        style={{ transform: 'none', filter: 'none', willChange: 'auto' }}
      >
        {/* Full-bleed court photo, no CSS filters. Served by next/image as AVIF/WebP at the visitor's width, with a tiny blurred placeholder while it loads. */}
        <motion.div className="absolute inset-0 w-full h-full" style={{ y: photoY }}>
          <div className="nl-kenburns absolute inset-0">
          <Image
            src="/hero/court-bg.jpg"
            alt={t('Supreme Court of India illuminated at dusk')}
            fill
            priority
            placeholder="blur"
            blurDataURL={COURT_BLUR}
            sizes="100vw"
            className="w-full h-full object-cover object-[52%_24%]"
          />
          </div>
        </motion.div>

        {/* 1. Top darkening for navbar: linear-gradient(to bottom, rgba(14, 12, 10,0.75) 0%, rgba(14, 12, 10,0) 22%) */}
        <div
          className="absolute inset-x-0 top-0 h-[22vh] pointer-events-none"
          style={{
            background:
              'linear-gradient(to bottom, rgba(14, 12, 10, 0.75) 0%, rgba(14, 12, 10, 0) 100%)',
          }}
          aria-hidden="true"
        />

        {/* 1b. Small screens: darken the upper half so the headline stays legible over the dome */}
        <div
          className="absolute inset-x-0 top-0 h-[58vh] pointer-events-none lg:hidden"
          style={{
            background:
              'linear-gradient(to bottom, rgba(14, 12, 10, 0.82) 0%, rgba(14, 12, 10, 0.55) 55%, rgba(14, 12, 10, 0) 100%)',
          }}
          aria-hidden="true"
        />

        {/* 2. Bottom dissolve: the photograph fades into the paper colour of the page below, so there is no seam. */}
        <div
          className="absolute inset-x-0 bottom-0 h-[34vh] pointer-events-none"
          style={{
            background:
              'linear-gradient(to top, rgb(var(--c-paper)) 0%, rgb(var(--c-paper) / 0.92) 14%, rgb(var(--c-paper) / 0.6) 40%, rgb(var(--c-paper) / 0.2) 72%, rgb(var(--c-paper) / 0) 100%)',
          }}
          aria-hidden="true"
        />

        {/* 3. Small warm sun glint at right edge of the dome's drum (~61% left, ~38% top) */}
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
          <div
            className="w-[72px] h-[72px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 235, 190, 1) 0%, rgba(255, 200, 110, 0.6) 24%, transparent 70%)',
            }}
          />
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
          EYEBROW (center ~16.5% from top)
          ========================================================================= */}
      <motion.div
        initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
        className="absolute left-0 right-0 z-20 flex items-center justify-center gap-4 select-none px-4 pointer-events-none"
        style={{ top: '13.6vh' }}
      >
        <span className="w-[48px] sm:w-[72px] h-[1px] bg-gold shrink-0" aria-hidden="true" />
        <h2
          data-nl="eyebrow"
          className="text-[12px] sm:text-[14px] uppercase tracking-[0.45em] text-gold text-center font-normal"
        >
          {t('India’s Legal Access Platform')}
        </h2>
        <span className="w-[48px] sm:w-[72px] h-[1px] bg-gold shrink-0" aria-hidden="true" />
      </motion.div>

      {/* =========================================================================
          HEADLINE
          Line 1: "Justice," + gap (~10.4vw) + "Made"
          Line 2: "Accessible."
          ========================================================================= */}
      <motion.div style={{ y: headlineY, opacity: headlineFade }} className="pointer-events-none relative z-20 flex w-full select-none flex-col items-center px-6 pt-[22.6vh]">
        <h1 className="w-full text-center font-display font-medium text-[clamp(48px,8.6vw,144px)] leading-[0.95] tracking-[-0.01em]">
          <motion.div
            initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="headline-gradient flex items-baseline justify-center flex-wrap sm:flex-nowrap gap-x-[0.3em] sm:gap-x-0"
          >
            <span data-nl="line1-word1">{t("Justice")}</span>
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
            className="headline-gradient text-center mt-[1.2vh]"
          >
            <span data-nl="line2">{t("Accessible.")}</span>
          </motion.div>
        </h1>
      </motion.div>

      {/* =========================================================================
          ROTATING BADGE (center ~88.3% left, ~19% top, diameter ~7vw)
          ========================================================================= */}
      <div
        className="absolute z-20 pointer-events-none hidden lg:block"
        style={{
          left: '88.3%',
          top: '17.9%',
          transform: 'translate(-50%, -50%)',
          width: '7vw',
          height: '7vw',
          minWidth: '92px',
          minHeight: '92px',
          maxWidth: '118px',
          maxHeight: '118px',
        }}
        aria-hidden="true"
      >
        <motion.div
          initial={shouldReduceMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="w-full h-full"
        >
          <RotatingBadge />
        </motion.div>
      </div>

      {/* =========================================================================
          VERTICAL SCROLL INDICATOR (right edge, LEGAL at ~31% vh)
          ========================================================================= */}
      <VerticalScrollIndicator />

      <motion.div
        initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.48, ease: [0.16, 1, 0.3, 1] }}
        className={`${styles.panels} ${advocate ? styles.advocatePanels : ''} relative z-30 mx-auto mt-auto grid`}
        aria-busy={session === undefined}
      >
        {session === undefined ? <span className="sr-only">{t('Loading')}</span> : (
          <>
            <AICard advocate={advocate} />
            {advocate ? <ConsultationRequestsPanel /> : (
              <>
                <AdvocatePanel />
                <ServiceSearchPanel />
              </>
            )}
          </>
        )}
      </motion.div>
    </section>
  );
};
