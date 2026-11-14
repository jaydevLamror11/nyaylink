'use client';

import { useEffect, type RefObject } from 'react';
import { usePathname } from 'next/navigation';
import { useReducedMotion } from 'motion/react';

/**
 * Route-scoped opt-in for the later landing implementation. This module is intentionally
 * absent from the UI motion barrel, so importing UI primitives cannot pull GSAP or Lenis in.
 * Existing navigation, anchors, keyboard scrolling and application routes remain native.
 */
export function useLandingMotion<T extends HTMLElement>(root: RefObject<T | null>): void {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  useEffect(() => {
    if (pathname !== '/' || reduced !== false || !root.current) return;
    const hints = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    if (!window.matchMedia('(min-width: 1024px) and (pointer: fine)').matches || hints.connection?.saveData || navigator.hardwareConcurrency <= 4 || (hints.deviceMemory !== undefined && hints.deviceMemory <= 4)) return;
    const element = root.current;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    const mount = async () => {
      const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
        import('lenis'),
      ]);
      if (cancelled || window.location.pathname !== '/' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.registerPlugin(ScrollTrigger);
      const media = gsap.matchMedia();
      media.add({
        full: '(prefers-reduced-motion: no-preference)',
        desktop: '(min-width: 1024px) and (pointer: fine)',
      }, (context) => {
        if (!context.conditions?.full) return;
        // Smoothing is an enhancement for a fine desktop pointer, never a touch-scroll replacement.
        const lenis = context.conditions.desktop ? new Lenis({
          autoRaf: false,
          anchors: false,
          smoothWheel: true,
          syncTouch: false,
          allowNestedScroll: true,
        }) : null;
        const update = () => ScrollTrigger.update();
        const tick = (seconds: number) => lenis?.raf(seconds * 1000);
        if (lenis) {
          lenis.on('scroll', update);
          gsap.ticker.add(tick);
        }
        // Later pages opt in with an attribute; no source content or route is rewritten here.
        const animations = gsap.context(() => {
          for (const target of element.querySelectorAll<HTMLElement>('[data-landing-reveal]')) {
            gsap.fromTo(target, { opacity: 0.5, y: 12 }, {
              opacity: 1,
              y: 0,
              duration: 0.4,
              ease: 'power3.out',
              clearProps: 'opacity,transform',
              scrollTrigger: { trigger: target, start: 'top 92%', once: true },
            });
          }
        }, element);
        return () => {
          animations.revert();
          if (lenis) {
            gsap.ticker.remove(tick);
            lenis.off('scroll', update);
            lenis.destroy();
          }
        };
      });
      dispose = () => media.revert();
    };
    // A failed decorative enhancement leaves the complete native page in place.
    void mount().catch(() => undefined);
    return () => { cancelled = true; dispose?.(); };
  }, [pathname, reduced, root]);
}
