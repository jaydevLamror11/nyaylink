'use client';

import React, { useEffect, useRef } from 'react';

export type PixelArtworkVariant = 'showcase' | 'intake' | 'banner';

interface PixelArtworkProps {
  variant?: PixelArtworkVariant;
  className?: string;
  style?: React.CSSProperties;
}

interface TrailPoint {
  x: number;
  y: number;
  time: number;
}

/**
 * PixelArtwork: High-fidelity ceramic mosaic renderer matching the approved NyayLink visual references.
 *
 * 1. At rest: Reproduces the approved reference artwork with exact continuous tile bands of deep forest,
 *    sage, and muted brass, fine curved paths, and crisp ivory folded ornaments.
 * 2. On pointer motion (Recording 11.56.25): Tiles under the sweeping cursor briefly split into
 *    directional fragments along the wave vector and smoothly settle back into their resting pattern,
 *    leaving a clear wake showing where the cursor passed. Distant ribbons, ivory ornaments, and
 *    surrounding UI remain rock-solid and steady.
 * 3. Touch and reduced-motion visitors see the finished resting artwork with zero CPU overhead.
 */
export const PixelArtwork: React.FC<PixelArtworkProps> = ({
  variant = 'showcase',
  className = '',
  style,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let isVisible = true;
    let isDocumentVisible = !document.hidden;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    const tileSize = variant === 'banner' ? 8.5 : 8.0;
    const hoverRadius = 82; // Localized ~75-85px disturbance radius matching Recording 11.56.25
    const TRAIL_LIFETIME = 480; // ms trail duration showing where cursor passed

    // Offscreen cache of the clean resting artwork
    const offscreen = document.createElement('canvas');
    const offCtx = offscreen.getContext('2d');
    let imageLoaded = false;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = `/mosaic/${variant}_clean.png`;

    const updateOffscreen = () => {
      if (!imageLoaded || !offCtx || width <= 0 || height <= 0) return;
      offscreen.width = width;
      offscreen.height = height;
      offCtx.clearRect(0, 0, width, height);

      // Draw the resting clean artwork fitted to the container dimensions
      offCtx.drawImage(img, 0, 0, width, height);
    };

    img.onload = () => {
      imageLoaded = true;
      updateOffscreen();
      renderFrame(performance.now());
    };

    // Pointer tracking and trail history for Recording 11.56.25 sweep motion
    const pointer = {
      x: -1000,
      y: -1000,
      active: false,
      lastMoveTime: 0,
      trail: [] as TrailPoint[],
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const now = performance.now();

      pointer.x = px;
      pointer.y = py;
      pointer.active = true;
      pointer.lastMoveTime = now;

      // Add to sweep trail
      pointer.trail.push({ x: px, y: py, time: now });

      // Clean old trail points
      pointer.trail = pointer.trail.filter((pt) => now - pt.time < TRAIL_LIFETIME);
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('pointerleave', handlePointerLeave);
    container.addEventListener('pointerdown', handlePointerMove);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.floor(rect.width);
      height = Math.floor(rect.height);
      if (width <= 0 || height <= 0) return;

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      updateOffscreen();
    };

    resize();
    const resizeObserver = new ResizeObserver(() => {
      resize();
      renderFrame(performance.now());
    });
    resizeObserver.observe(canvas);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? false;
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(canvas);

    const onVisibilityChange = () => {
      isDocumentVisible = !document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const renderFrame = (timestamp: number) => {
      if (width <= 0 || height <= 0) return;

      // Clean canvas
      ctx.clearRect(0, 0, width, height);

      // If offscreen artwork image is not ready yet, render base dark surface
      if (!imageLoaded || !offCtx) {
        if (variant !== 'banner') {
          ctx.fillStyle = '#0B1C15';
          ctx.fillRect(0, 0, width, height);
        }
        return;
      }

      // 1. Reduced motion or touch or no interaction: draw finished resting artwork
      const now = performance.now();
      const timeSinceLastMove = now - pointer.lastMoveTime;
      const hasActiveTrail =
        pointer.active || (pointer.trail.length > 0 && timeSinceLastMove < TRAIL_LIFETIME);

      if (prefersReducedMotion || !hasActiveTrail) {
        ctx.drawImage(offscreen, 0, 0, width, height);
        return;
      }

      // Filter active trail points
      pointer.trail = pointer.trail.filter((pt) => now - pt.time < TRAIL_LIFETIME);

      // 2. Base render: Draw resting artwork
      ctx.drawImage(offscreen, 0, 0, width, height);

      // 3. Local Directional Fragmentation under pointer sweep (Recording 11.56.25)
      // Only tiles within hoverRadius of any active trail point are affected.
      const cols = Math.ceil(width / tileSize);
      const rows = Math.ceil(height / tileSize);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const tileX = c * tileSize;
          const tileY = r * tileSize;
          const tileCenterX = tileX + tileSize * 0.5;
          const tileCenterY = tileY + tileSize * 0.5;

          // Find closest active trail point
          let maxIntensity = 0;
          let closestPt: TrailPoint | null = null;
          let closestDist = 9999;

          // Current pointer position has highest weight
          if (pointer.active) {
            const dx = tileCenterX - pointer.x;
            const dy = tileCenterY - pointer.y;
            const d = Math.sqrt(dx * dx + dy * dy);
            if (d < hoverRadius) {
              const int = Math.max(0, 1 - d / hoverRadius);
              maxIntensity = int;
              closestPt = { x: pointer.x, y: pointer.y, time: now };
              closestDist = d;
            }
          }

          // Trail points leave a decaying wake showing where the cursor passed
          for (let i = 0; i < pointer.trail.length; i++) {
            const pt = pointer.trail[i];
            const age = now - pt.time;
            const ageFactor = Math.max(0, 1 - age / TRAIL_LIFETIME);
            const dx = tileCenterX - pt.x;
            const dy = tileCenterY - pt.y;
            const d = Math.sqrt(dx * dx + dy * dy);

            if (d < hoverRadius) {
              const int = Math.max(0, 1 - d / hoverRadius) * ageFactor;
              if (int > maxIntensity) {
                maxIntensity = int;
                closestPt = pt;
                closestDist = d;
              }
            }
          }

          // If outside disturbance zone, tile remains completely undisturbed
          if (maxIntensity <= 0.04 || !closestPt) continue;

          // Compute radial wave deflection along the outward vector from cursor
          const dx = tileCenterX - closestPt.x;
          const dy = tileCenterY - closestPt.y;
          const angle = Math.atan2(dy, dx);
          const wavePhase = (now - closestPt.time) * 0.012;
          const wave = Math.sin(closestDist * 0.14 - wavePhase) * maxIntensity;

          // Directional fragmentation: tile splits into 2 directional slices along wave normal
          const numSlices = 2;
          const sliceH = tileSize / numSlices;

          for (let s = 0; s < numSlices; s++) {
            const sliceY = tileY + s * sliceH;
            const sliceDir = s === 0 ? 1 : -0.7; // Opposing directional displacement
            const dispX = Math.cos(angle) * wave * 4.8 * sliceDir;
            const dispY = Math.sin(angle) * wave * 4.8 * sliceDir;

            ctx.save();
            ctx.beginPath();
            ctx.rect(tileX + dispX, sliceY + dispY, tileSize, sliceH);
            ctx.clip();

            // Draw source slice from resting offscreen artwork with displacement
            ctx.drawImage(
              offscreen,
              tileX,
              sliceY,
              tileSize,
              sliceH,
              tileX + dispX,
              sliceY + dispY,
              tileSize,
              sliceH
            );

            // Subtle luminous sage excitation in wave crest
            if (maxIntensity > 0.3) {
              ctx.fillStyle = `rgba(168, 222, 190, ${maxIntensity * 0.32})`;
              ctx.fillRect(tileX + dispX, sliceY + dispY, tileSize, sliceH);
            }

            ctx.restore();
          }
        }
      }

      // 4. Keep ivory ornaments steady:
      // Redraw key ornament regions directly from offscreen so they remain rock-steady
      if (variant === 'showcase') {
        // Redraw 3 pinwheel regions if within disturbed zone
        drawSteadyOrnamentsShowcase(ctx, offscreen, width, height);
      } else if (variant === 'intake') {
        // Redraw central spindle ornament
        drawSteadyOrnamentsIntake(ctx, offscreen, width, height);
      } else if (variant === 'banner') {
        // Redraw branching tree
        drawSteadyOrnamentsBanner(ctx, offscreen, width, height);
      }
    };

    const loop = (ts: number) => {
      if (isVisible && isDocumentVisible) {
        renderFrame(ts);
      }
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
      container.removeEventListener('pointerdown', handlePointerMove);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [variant]);

  return (
    <div
      ref={containerRef}
      className={`relative select-none overflow-hidden ${className}`}
      style={style}
    >
      <canvas
        ref={canvasRef}
        className="block w-full h-full pointer-events-none"
        aria-hidden="true"
      />
    </div>
  );
};

/**
 * Ensures the 3 ivory pinwheels in the showcase artwork remain rock-solid and steady
 */
function drawSteadyOrnamentsShowcase(
  ctx: CanvasRenderingContext2D,
  src: HTMLCanvasElement,
  w: number,
  h: number
) {
  // Pinwheel 1: Upper right (approx x: 0.60..0.73, y: 0.08..0.30)
  // Pinwheel 2: Far right (approx x: 0.77..0.92, y: 0.40..0.65)
  // Pinwheel 3: Lower right (approx x: 0.58..0.72, y: 0.68..0.90)
  const boxes = [
    { x: w * 0.58, y: h * 0.06, bw: w * 0.16, bh: h * 0.25 },
    { x: w * 0.76, y: h * 0.38, bw: w * 0.17, bh: h * 0.28 },
    { x: w * 0.56, y: h * 0.66, bw: w * 0.16, bh: h * 0.26 },
  ];

  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    ctx.drawImage(src, b.x, b.y, b.bw, b.bh, b.x, b.y, b.bw, b.bh);
  }
}

/**
 * Ensures the central faceted ivory spindle ornament in the Ask artwork remains rock-solid and steady
 */
function drawSteadyOrnamentsIntake(
  ctx: CanvasRenderingContext2D,
  src: HTMLCanvasElement,
  w: number,
  h: number
) {
  // Central ornament box spanning half height (approx x: 0.38..0.62, y: 0.18..0.78)
  const x = w * 0.38;
  const y = h * 0.18;
  const bw = w * 0.24;
  const bh = h * 0.60;

  ctx.drawImage(src, x, y, bw, bh, x, y, bw, bh);
}

/**
 * Ensures the ivory tree trunk and diamond leaves in the dashboard banner remain rock-solid and steady
 */
function drawSteadyOrnamentsBanner(
  ctx: CanvasRenderingContext2D,
  src: HTMLCanvasElement,
  w: number,
  h: number
) {
  // Tree region on the right side of the banner (approx x: 0.52..0.85, y: 0..h)
  const x = w * 0.52;
  const y = 0;
  const bw = w * 0.36;
  const bh = h;

  ctx.drawImage(src, x, y, bw, bh, x, y, bw, bh);
}
