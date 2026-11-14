'use client';

import Image from 'next/image';
import { useEffect, useRef, type ReactNode } from 'react';
import { ASPECTS, SCENE_VARIANTS, overlayMarkup, type MosaicScene, type MosaicVariant } from './art';
import { staticReason } from './policy';
import type { MosaicEngine } from './engine';
import './mosaic.css';

export interface MosaicProps {
  variant?: MosaicVariant;
  /** Stable paths canvas that morphs with the landing journey tabs, without restarting its engine. */
  scene?: MosaicScene;
  className?: string;
  /** Opt in only for the first above-the-fold landing image; other artwork stays lazy. */
  priority?: boolean;
  /** Offline colour field plus quiet SVG motion, without importing an animation renderer. */
  ambient?: boolean;
  /** Optional server-rendered vector first frame, used by the landing paths scene. */
  staticFrame?: ReactNode;
  /** Optional externally supplied volume, 0..1. The artwork never requests microphone access. */
  volume?: number;
  /** Optional word resolution; landing keeps the path artwork continuous. */
  wordReveal?: boolean;
  /** Inspection mode cannot override reduced-motion, Save-Data or low-resource safeguards. */
  renderer?: 'auto' | 'canvas' | 'static';
}

interface Connection extends EventTarget { saveData?: boolean }
type CapableNavigator = Navigator & { deviceMemory?: number; connection?: Connection };

/** Original tile artwork with a stable, pre-rendered first frame and deferred progressive enhancement. */
export function Mosaic({ variant = 'paths', scene = 0, className = '', priority = false, ambient = true, staticFrame, volume = 0, wordReveal = true, renderer = 'static' }: MosaicProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<MosaicEngine | null>(null);
  const volumeRef = useRef(volume);
  const sceneRef = useRef(scene);

  useEffect(() => {
    sceneRef.current = scene;
    engineRef.current?.setScene(scene);
  }, [scene]);

  useEffect(() => {
    volumeRef.current = volume;
    engineRef.current?.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    const navigatorWithHints = navigator as CapableNavigator;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const connection = navigatorWithHints.connection;
    let disposed = false;
    let inView = false;
    let loading = false;
    let scheduled = false;
    let cancelDeferred = () => {};
    let observer: IntersectionObserver | null = null;

    const reason = () => staticReason({
      reducedMotion: motion.matches,
      hardwareConcurrency: navigator.hardwareConcurrency,
      deviceMemory: navigatorWithHints.deviceMemory,
      saveData: connection?.saveData,
    }) || (renderer === 'static' && !ambient ? 'requested-static' : null);

    const park = (why: string) => {
      cancelDeferred();
      scheduled = false;
      engineRef.current?.destroy();
      engineRef.current = null;
      host.dataset.mosaicRenderer = 'static';
      host.dataset.mosaicReason = why;
      host.dataset.mosaicActive = 'false';
      host.dataset.mosaicEnhanced = 'false';
    };

    const reconcile = () => {
      if (disposed) return;
      const why = reason();
      if (why) { park(why); return; }
      const active = inView && !document.hidden;
      host.dataset.mosaicActive = String(active);
      host.dataset.mosaicReason = active ? 'capable-device' : document.hidden ? 'hidden-tab' : 'off-screen';
      if (renderer === 'static' && ambient) {
        host.dataset.mosaicRenderer = 'static';
        host.dataset.mosaicReason = active ? 'offline-artwork' : document.hidden ? 'hidden-tab' : 'off-screen';
        return;
      }
      if (engineRef.current) {
        engineRef.current.setActive(active);
        return;
      }
      if (!active || scheduled || loading) return;
      scheduled = true;
      const begin = () => {
        scheduled = false;
        if (disposed || reason() || !inView || document.hidden) return;
        loading = true;
        // No animation code is fetched until capability policy AND visibility permit it.
        void import('./engine').then(async ({ createMosaicEngine }) => {
          if (disposed || reason()) return;
          // Handheld GPU/context startup can block the main thread even when drawing is cheap.
          // Keep desktop auto on WebGL; narrow/coarse-pointer auto uses the existing 2D renderer.
          // The static policy above always wins before either renderer is initialised.
          const handheld = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;
          const effectiveRenderer = renderer === 'auto' && handheld ? 'canvas' : renderer;
          const engine = await createMosaicEngine(canvas, host, { variant, renderer: effectiveRenderer, scene: sceneRef.current, wordReveal });
          if (disposed || reason()) { engine?.destroy(); return; }
          if (!engine) { park('renderer-unavailable'); return; }
          engineRef.current = engine;
          engine.setVolume(volumeRef.current);
          engine.setScene(sceneRef.current);
          engine.setActive(inView && !document.hidden);
        }).catch(() => park('renderer-unavailable')).finally(() => { loading = false; });
      };
      // Two paint opportunities, then idle scheduling: main content always wins first paint.
      const first = requestAnimationFrame(() => {
        const second = requestAnimationFrame(() => {
          if ('requestIdleCallback' in window) {
            const idle = window.requestIdleCallback(begin, { timeout: 1800 });
            cancelDeferred = () => window.cancelIdleCallback(idle);
          } else {
            const timer = setTimeout(begin, 180);
            cancelDeferred = () => clearTimeout(timer);
          }
        });
        cancelDeferred = () => cancelAnimationFrame(second);
      });
      cancelDeferred = () => cancelAnimationFrame(first);
    };

    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; reconcile(); }, { threshold: .01 });
      observer.observe(host);
    } else {
      // Without an observer keep a static frame rather than an animation that cannot be paused correctly.
      park('observer-unavailable');
    }
    const onVisibility = () => reconcile();
    document.addEventListener('visibilitychange', onVisibility);
    motion.addEventListener('change', reconcile);
    connection?.addEventListener('change', reconcile);
    const geometry = new ResizeObserver(() => {
      const rect = host.getBoundingClientRect();
      host.style.setProperty('--mosaic-motif-x', String(800 / Math.max(1, rect.width)));
      host.style.setProperty('--mosaic-motif-y', String((variant === 'flow' ? 640 : 480) / Math.max(1, rect.height)));
    });
    geometry.observe(host);
    const initialReason = reason();
    if (initialReason) park(initialReason);
    return () => {
      disposed = true;
      cancelDeferred();
      observer?.disconnect();
      geometry.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      motion.removeEventListener('change', reconcile);
      connection?.removeEventListener('change', reconcile);
      engineRef.current?.destroy();
      engineRef.current = null;
    };
  }, [variant, renderer, wordReveal, ambient]);

  return (
    <div ref={hostRef} className={`nyaylink-mosaic ${className}`} aria-hidden="true"
      data-mosaic-artwork={ambient ? 'true' : 'false'} data-mosaic-variant={variant} data-mosaic-scene={scene} data-mosaic-renderer="static" data-mosaic-reason="initial-frame"
      data-mosaic-active="false" data-mosaic-enhanced="false" data-mosaic-word-active="false"
      style={{ aspectRatio: ASPECTS[variant] }}>
      {ambient ? <picture>
        <source media="(max-width: 767px)" srcSet={`/mosaic/${variant === 'paths' ? SCENE_VARIANTS[scene] : variant}-mobile.webp`} />
        <Image src={`/mosaic/${variant === 'paths' ? SCENE_VARIANTS[scene] : variant}-field.webp`} alt="" fill unoptimized sizes="(max-width: 767px) 100vw, 550px"
          className="mosaic-static mosaic-offline-field" draggable={false} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} />
      </picture> : staticFrame && variant === 'paths' && scene === 0 ? staticFrame : <Image src={`/mosaic/${variant === 'paths' ? SCENE_VARIANTS[scene] : variant}.png`} alt="" fill sizes="(max-width: 768px) 100vw, 60vw"
        className="mosaic-static" draggable={false}
        loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} />}
      <canvas ref={canvasRef} className="mosaic-canvas mosaic-webgl" />
      <canvas className="mosaic-canvas mosaic-fallback" />
      <div className="mosaic-overlay">
        {variant === 'paths' ? ([0, 1, 2] as const).map((value) => (
          <div key={value} className={`mosaic-scene mosaic-scene-${value}`} dangerouslySetInnerHTML={{ __html: overlayMarkup(variant, true, value) }} />
        )) : <div dangerouslySetInnerHTML={{ __html: overlayMarkup(variant, true) }} />}
      </div>
    </div>
  );
}
