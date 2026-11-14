'use client';

import React, { useEffect, useRef } from 'react';

export type PixelArtworkVariant = 'showcase' | 'intake' | 'banner';

interface PixelArtworkProps {
  variant?: PixelArtworkVariant;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Rich palette of ceramic mosaic tesserae matching the approved mockups.
 * Tones range from deep forest shadow to luminous sage, subtle warm brass, and pure ivory.
 */
const PALETTE = [
  '#06120C', // 0: Deepest shadow obsidian-green
  '#0A1A12', // 1: Very deep forest
  '#0E2218', // 2: Deep bottle green
  '#142B20', // 3: Dark pine
  '#1B3628', // 4: Rich forest green #203C34 neighbor
  '#224232', // 5: Core forest green
  '#2A4F3D', // 6: Deep moss green
  '#345D48', // 7: Mid forest green
  '#3F6C55', // 8: Muted green
  '#4C7C63', // 9: Lush sage-green
  '#5C8E74', // 10: Medium sage
  '#6DA186', // 11: Soft celadon sage
  '#80B59A', // 12: Light sage
  '#96C7AE', // 13: Pale seafoam highlight
  '#B2DCC7', // 14: Luminous sage speckle
  '#826B42', // 15: Deep antique brass
  '#9E8454', // 16: Muted brass accent
  '#B89E6E', // 17: Warm golden brass
  '#D4BC8C', // 18: Brass highlight
  '#EBE4D5', // 19: Soft ivory cream
  '#F6F2E8', // 20: Luminous ivory
  '#FFFDF9', // 21: Pure crisp white facet
];

// Quick pseudo-random hash for deterministic spatial tile variation
function tileHash(c: number, r: number): number {
  let h = (c * 374761393 + r * 668265263) ^ 0x5bf03635;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) & 0xffff) / 65535;
}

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
    // Tile size: 8-9px for high-density, closely packed ceramic mosaic
    const tileSize = variant === 'banner' ? 9 : 8.5;

    // Interactive pointer state inspired by Sarvam.ai
    const pointer = {
      x: 0,
      y: 0,
      targetStrength: 0,
      strength: 0, // lerped 0..1
      smoothX: 0,
      smoothY: 0,
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.targetStrength = 1;
    };

    const handlePointerLeave = () => {
      pointer.targetStrength = 0;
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

      // Default pointer to center before user interaction
      if (pointer.smoothX === 0 && pointer.smoothY === 0) {
        pointer.x = width * 0.5;
        pointer.y = height * 0.5;
        pointer.smoothX = width * 0.5;
        pointer.smoothY = height * 0.5;
      }
    };

    resize();
    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (prefersReducedMotion) renderFrame(0);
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

    const startTime = performance.now();

    const renderFrame = (timestamp: number) => {
      if (width <= 0 || height <= 0) return;

      // Smooth pointer lerp: gentle entry, localized response, smooth return on exit
      if (!prefersReducedMotion) {
        pointer.strength += (pointer.targetStrength - pointer.strength) * 0.075;
        pointer.smoothX += (pointer.x - pointer.smoothX) * 0.12;
        pointer.smoothY += (pointer.y - pointer.smoothY) * 0.12;
      } else {
        pointer.strength = 0;
      }

      // Base canvas underlay: rich deep forest
      ctx.fillStyle = variant === 'banner' ? '#0F241C' : '#0B1C15';
      ctx.fillRect(0, 0, width, height);

      const elapsed = (timestamp - startTime) * 0.00028; // slow, coordinated movement
      const cols = Math.ceil(width / tileSize);
      const rows = Math.ceil(height / tileSize);

      // 1. Draw closely packed square ceramic tiles with subtle boundaries, gentle depth, and outer parchment dispersal
      const minDim = Math.min(cols, rows);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * tileSize;
          const y = r * tileSize;
          const nx = c / cols;
          const ny = r / rows;
          const noise = tileHash(c, r);

          // Subtle outer tile dispersal into the surrounding parchment
          const edgeDistX = Math.min(c, cols - 1 - c);
          const edgeDistY = Math.min(r, rows - 1 - r);
          const minEdge = Math.min(edgeDistX, edgeDistY);
          if (minEdge < 2 && noise > (minEdge + 0.3) / 2.3) {
            continue; // Gentle dithered dispersal on outermost borders
          }

          let flowVal = 0;
          let isBrassPunctuation = false;

          if (variant === 'showcase') {
            // Sinuous diagonal route: a question from lower-left becoming organised paths to upper and mid right
            const wave1 = Math.sin(nx * 3.8 - ny * 3.2 + elapsed * 0.75);
            const wave2 = Math.cos(nx * 2.4 + ny * 2.8 - elapsed * 0.45);
            const mainRoute = Math.sin((nx * 1.4 + ny * 0.8) * 4.0 - elapsed * 0.6);
            const combined = (wave1 * 0.45 + wave2 * 0.35 + mainRoute * 0.5) * 0.5 + 0.5;

            // Sparse brass punctuation milestones along the path routes
            const pathCenterDist = Math.abs(combined - 0.52);
            if (pathCenterDist < 0.045 && noise > 0.92) {
              isBrassPunctuation = true;
            }
            flowVal = combined;
          } else if (variant === 'intake') {
            // Concentric vortex and vertical conduit framing central folded document
            const cx = nx - 0.5;
            const cy = ny - 0.46;
            const dist = Math.sqrt(cx * cx * 1.3 + cy * cy * 0.9);
            const angle = Math.atan2(cy, cx);

            const spiral = Math.sin(dist * 7.2 - angle * 1.8 + elapsed * 0.65);
            const conduit = Math.cos((nx + ny * 1.1) * 3.6 - elapsed * 0.5);
            const combined = (spiral * 0.55 + conduit * 0.45) * 0.5 + 0.5;

            if (Math.abs(combined - 0.5) < 0.05 && noise > 0.91) {
              isBrassPunctuation = true;
            }
            flowVal = combined;
          } else {
            // Banner variant: Horizontal progressive waves flowing left to right
            const wave1 = Math.sin(nx * 4.4 - ny * 2.2 + elapsed * 0.7);
            const wave2 = Math.cos(nx * 2.8 + ny * 3.4 - elapsed * 0.45);
            const combined = (wave1 * 0.5 + wave2 * 0.5) * 0.5 + 0.5;

            if (Math.abs(combined - 0.54) < 0.045 && noise > 0.93) {
              isBrassPunctuation = true;
            }
            flowVal = combined;
          }

          // Compute color index with organic micro-dither variation between neighboring tiles
          let palIdx = 0;
          if (isBrassPunctuation) {
            // Sparse brass square punctuation (milestones along the legal path)
            palIdx = 16 + Math.floor(noise * 2.9);
          } else {
            // Green/sage palette indices: 0 to 14 with continuous organic dithering
            const jittered = flowVal + (noise - 0.5) * 0.22;
            const clamped = Math.max(0, Math.min(1, jittered));
            palIdx = Math.floor(clamped * 14.9);
          }

          // Localized Sarvam-inspired pointer reaction:
          // A ~78px radius zone around pointer gently illuminates nearby tiles with luminous sage tones
          if (pointer.strength > 0.01) {
            const tileCenterX = x + tileSize * 0.5;
            const tileCenterY = y + tileSize * 0.5;
            const dx = tileCenterX - pointer.smoothX;
            const dy = tileCenterY - pointer.smoothY;
            const distSq = dx * dx + dy * dy;
            const hoverRadius = 78;
            if (distSq < hoverRadius * hoverRadius) {
              const d = Math.sqrt(distSq);
              const factor = (1 - d / hoverRadius) * pointer.strength;
              if (isBrassPunctuation) {
                palIdx = Math.min(18, palIdx + 1);
              } else {
                // Sage tones shift smoothly towards celadon & seafoam highlights
                const shift = Math.floor(factor * 3.2);
                palIdx = Math.min(14, palIdx + shift);
              }
            }
          }

          // Banner left-edge dissolve: natural dithered pixel dispersal into white/card background
          if (variant === 'banner') {
            const leftFade = Math.min(1, Math.max(0, (nx - 0.03) / 0.34));
            if (leftFade < 0.92 && noise > leftFade * 1.1) {
              continue; // Dithered dispersal into the background
            }
            ctx.globalAlpha = Math.min(1, leftFade * 1.25);
          } else {
            ctx.globalAlpha = 1;
          }

          // Closely packed tile: flush fill with subtle 0.15px boundary (no black wire-grid)
          ctx.fillStyle = PALETTE[palIdx];
          ctx.fillRect(x, y, tileSize - 0.15, tileSize - 0.15);
        }
      }

      ctx.globalAlpha = 1;

      // 2. Draw fine curved trails with traveling ivory dots
      renderDottedPaths(ctx, width, height, elapsed, variant, pointer.strength);

      // Subtle parallax & rotation on folded geometric paper forms
      const parallaxX = (pointer.smoothX - width * 0.5) * 0.02 * pointer.strength;
      const parallaxY = (pointer.smoothY - height * 0.5) * 0.02 * pointer.strength;
      const tilt = ((pointer.smoothX / (width || 1)) - 0.5) * 0.035 * pointer.strength; // ~1-2 degrees

      // 3. Draw small folded-paper forms and document-like geometric shapes along the paths
      if (variant === 'showcase') {
        // Landscape showcase: Organising a question into case paths
        const float1 = Math.sin(elapsed * 1.4) * 2;
        const float2 = Math.cos(elapsed * 1.2) * 2;
        const float3 = Math.sin(elapsed * 1.6 + 1) * 2;

        // Origin ivory tile cluster on lower left (where the question originates)
        drawOriginCluster(ctx, width * 0.04, height * 0.72);

        // Path 1 destination (upper right): Folded legal document brief with visible dog-ear facet
        drawFoldedDocument(
          ctx,
          width * 0.70 + parallaxX * 1.2,
          height * 0.22 + float1 + parallaxY * 1.2,
          32,
          42,
          -0.12 + Math.sin(elapsed * 0.9) * 0.04 + tilt
        );

        // Path 2 destination (middle right): Crisp faceted folded paper folio
        drawFoldedPaperNode(
          ctx,
          width * 0.88 + parallaxX * 0.9,
          height * 0.65 + float2 + parallaxY * 0.9,
          26,
          0.35 + Math.cos(elapsed * 0.8) * 0.03 + tilt * 0.8
        );

        // Path 3 destination (lower center-right): Compact folded case docket with dog-ear corner
        drawFoldedDocument(
          ctx,
          width * 0.64 + parallaxX,
          height * 0.78 + float3 + parallaxY,
          26,
          34,
          0.18 + Math.sin(elapsed * 1.1) * 0.04 + tilt * 0.9,
          5
        );
      } else if (variant === 'intake') {
        // Square consultation card: Central prominent folded dossier with facet shading & waypoint nodes
        const bob = Math.sin(elapsed * 1.3) * 2.5;

        // Central folded document dossier with dog-ear corner and visible rule facets
        drawFoldedDocument(
          ctx,
          width * 0.5 + parallaxX * 0.7,
          height * 0.44 + bob + parallaxY * 0.7,
          40,
          54,
          tilt * 0.5,
          9
        );

        // Waypoint faceted paper markers along the perimeter arches
        drawFoldedPaperNode(ctx, width * 0.22, height * 0.22, 14, -0.2);
        drawFoldedPaperNode(ctx, width * 0.78, height * 0.22, 14, 0.2);
        drawFoldedPaperNode(ctx, width * 0.16, height * 0.78, 14, 0.4);
        drawFoldedPaperNode(ctx, width * 0.84, height * 0.84, 14, -0.4);
      } else if (variant === 'banner') {
        // Panoramic dashboard banner: Branching stems leading to folded document folios
        const b1 = Math.sin(elapsed * 1.1) * 1.5;
        const b2 = Math.cos(elapsed * 1.3) * 1.5;

        drawFoldedPaperNode(ctx, width * 0.62 + parallaxX * 0.8, height * 0.65 + b1 + parallaxY * 0.8, 16, tilt * 0.6);
        drawFoldedDocument(ctx, width * 0.74 + parallaxX * 0.8, height * 0.32 + b2 + parallaxY * 0.8, 20, 26, 0.15 + tilt * 0.6, 5);
        drawFoldedDocument(ctx, width * 0.88 + parallaxX * 0.8, height * 0.22 - b1 + parallaxY * 0.8, 24, 32, -0.1 + tilt * 0.6, 6);
        drawFoldedPaperNode(ctx, width * 0.68 + parallaxX * 0.8, height * 0.75 + b2 + parallaxY * 0.8, 14, tilt * 0.6);
      }
    };

    const loop = (timestamp: number) => {
      if (isVisible && isDocumentVisible) {
        renderFrame(timestamp);
      }
      animId = requestAnimationFrame(loop);
    };

    if (prefersReducedMotion) {
      renderFrame(0);
    } else {
      animId = requestAnimationFrame(loop);
    }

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
      className={`relative overflow-hidden pointer-events-auto cursor-default select-none ${className}`}
      style={style}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
};

/**
 * Draws dotted paths through the pixel space
 */
function renderDottedPaths(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  variant: PixelArtworkVariant,
  pointerStrength: number = 0
) {
  ctx.save();

  const drawDotsAlongBezier = (
    p0: [number, number],
    p1: [number, number],
    p2: [number, number],
    p3: [number, number],
    count: number,
    dotSize: number = 2.4
  ) => {
    for (let i = 0; i <= count; i++) {
      const u = i / count;
      const u2 = u * u;
      const u3 = u2 * u;
      const v = 1 - u;
      const v2 = v * v;
      const v3 = v2 * v;

      const x = v3 * p0[0] + 3 * v2 * u * p1[0] + 3 * v * u2 * p2[0] + u3 * p3[0];
      const y = v3 * p0[1] + 3 * v2 * u * p1[1] + 3 * v * u2 * p2[1] + u3 * p3[1];

      // Subtle traveling shimmer, slightly boosted when pointer interacts
      const speed = 2.4 + pointerStrength * 0.8;
      const shimmer = Math.sin(u * 12 - t * speed) * 0.25 + 0.75 + pointerStrength * 0.12;
      ctx.fillStyle = i % 5 === 0 ? '#EBE4D5' : '#FFFDF9';
      ctx.globalAlpha = Math.max(0.45, Math.min(1, shimmer));
      ctx.fillRect(Math.round(x) - dotSize / 2, Math.round(y) - dotSize / 2, dotSize, dotSize);
    }
  };

  if (variant === 'showcase') {
    // 3 distinct branching curved paths matching Mockup 1
    const origin: [number, number] = [w * 0.04, h * 0.72];

    // Branch 1: Curves gracefully upward toward top star
    drawDotsAlongBezier(
      origin,
      [w * 0.20, h * 0.68],
      [w * 0.32, h * 0.22],
      [w * 0.68, h * 0.20],
      46,
      2.5
    );

    // Branch 2: Sweeps across toward middle-right star
    drawDotsAlongBezier(
      origin,
      [w * 0.30, h * 0.74],
      [w * 0.55, h * 0.68],
      [w * 0.89, h * 0.66],
      42,
      2.5
    );

    // Branch 3: Curves toward lower-center star
    drawDotsAlongBezier(
      origin,
      [w * 0.22, h * 0.82],
      [w * 0.42, h * 0.84],
      [w * 0.66, h * 0.78],
      34,
      2.5
    );
  } else if (variant === 'intake') {
    // Sinuous arches framing the central spindle matching Mockup 2
    drawDotsAlongBezier(
      [w * 0.22, h * 0.22],
      [w * 0.35, h * 0.14],
      [w * 0.46, h * 0.28],
      [w * 0.5, h * 0.44],
      26,
      2.4
    );
    drawDotsAlongBezier(
      [w * 0.78, h * 0.22],
      [w * 0.65, h * 0.14],
      [w * 0.54, h * 0.28],
      [w * 0.5, h * 0.44],
      26,
      2.4
    );
    drawDotsAlongBezier(
      [w * 0.16, h * 0.78],
      [w * 0.28, h * 0.88],
      [w * 0.44, h * 0.66],
      [w * 0.5, h * 0.44],
      28,
      2.4
    );
    drawDotsAlongBezier(
      [w * 0.84, h * 0.84],
      [w * 0.72, h * 0.88],
      [w * 0.56, h * 0.66],
      [w * 0.5, h * 0.44],
      28,
      2.4
    );
  } else if (variant === 'banner') {
    // Branching circuit stems leading to ivory diamond nodes matching Mockup 3
    drawDotsAlongBezier(
      [w * 0.36, h * 0.86],
      [w * 0.48, h * 0.74],
      [w * 0.54, h * 0.68],
      [w * 0.62, h * 0.65],
      24,
      2.4
    );
    drawDotsAlongBezier(
      [w * 0.62, h * 0.65],
      [w * 0.66, h * 0.48],
      [w * 0.70, h * 0.38],
      [w * 0.74, h * 0.32],
      22,
      2.4
    );
    drawDotsAlongBezier(
      [w * 0.74, h * 0.32],
      [w * 0.79, h * 0.27],
      [w * 0.84, h * 0.23],
      [w * 0.88, h * 0.22],
      18,
      2.4
    );
    drawDotsAlongBezier(
      [w * 0.62, h * 0.65],
      [w * 0.64, h * 0.70],
      [w * 0.66, h * 0.73],
      [w * 0.68, h * 0.75],
      16,
      2.4
    );
  }

  ctx.restore();
}

/**
 * Draws the origin cluster of ivory tiles on the lower-left edge
 */
function drawOriginCluster(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(cx - 3, cy - 3, 6, 6);
  ctx.fillStyle = '#EBE4D5';
  ctx.fillRect(cx + 3, cy - 3, 5, 5);
  ctx.fillRect(cx - 3, cy + 3, 5, 5);
  ctx.restore();
}

/**
 * Draws a small folded-paper document form with visible faceted folds and folded dog-ear corner.
 * Abstract, crisp, and legal/editorial — representing an organised case path.
 */
function drawFoldedDocument(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  angle: number,
  foldSize: number = 7
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  const hw = w / 2;
  const hh = h / 2;

  // Main page polygon with upper-right corner cut for dog-ear fold
  ctx.beginPath();
  ctx.moveTo(-hw, -hh);
  ctx.lineTo(hw - foldSize, -hh);
  ctx.lineTo(hw, -hh + foldSize);
  ctx.lineTo(hw, hh);
  ctx.lineTo(-hw, hh);
  ctx.closePath();
  ctx.fillStyle = '#FFFDF9';
  ctx.fill();

  // Subtle paper shade on bottom-left half
  ctx.beginPath();
  ctx.moveTo(-hw, -hh);
  ctx.lineTo(0, -hh);
  ctx.lineTo(-hw, hh);
  ctx.closePath();
  ctx.fillStyle = '#EBE5D5';
  ctx.fill();

  // Subtle crease border
  ctx.strokeStyle = 'rgba(90, 75, 50, 0.22)';
  ctx.lineWidth = 0.6;
  ctx.stroke();

  // Folded dog-ear flap in upper-right corner with visible facet shading
  ctx.beginPath();
  ctx.moveTo(hw - foldSize, -hh);
  ctx.lineTo(hw - foldSize, -hh + foldSize);
  ctx.lineTo(hw, -hh + foldSize);
  ctx.closePath();
  ctx.fillStyle = '#D6CBAD';
  ctx.fill();
  ctx.stroke();

  // Subtle interior embossed document lines (organising a question into a case file)
  ctx.strokeStyle = 'rgba(120, 105, 80, 0.25)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-hw + 4, -hh + 8);
  ctx.lineTo(hw - foldSize - 2, -hh + 8);
  ctx.moveTo(-hw + 4, 0);
  ctx.lineTo(hw - 4, 0);
  ctx.moveTo(-hw + 4, hh - 6);
  ctx.lineTo(hw - 6, hh - 6);
  ctx.stroke();

  // Small brass milestone punctuation square along the path
  ctx.fillStyle = '#B49A70';
  ctx.fillRect(-hw - 1.5, -3, 3, 6);

  ctx.restore();
}

/**
 * Draws a faceted folded-paper rhomboid node with distinct lit and shaded paper folds.
 */
function drawFoldedPaperNode(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  angle: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  const hw = size * 0.7;
  const hh = size;

  // Left facet (cream paper shadow)
  ctx.beginPath();
  ctx.moveTo(0, -hh);
  ctx.lineTo(-hw, 0);
  ctx.lineTo(0, hh);
  ctx.closePath();
  ctx.fillStyle = '#E2D9C4';
  ctx.fill();

  // Right facet (crisp lit white)
  ctx.beginPath();
  ctx.moveTo(0, -hh);
  ctx.lineTo(hw, 0);
  ctx.lineTo(0, hh);
  ctx.closePath();
  ctx.fillStyle = '#FFFDF9';
  ctx.fill();

  // Center vertical spine crease
  ctx.strokeStyle = 'rgba(80, 65, 45, 0.3)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(0, -hh);
  ctx.lineTo(0, hh);
  ctx.stroke();

  // Outer border
  ctx.beginPath();
  ctx.moveTo(0, -hh);
  ctx.lineTo(-hw, 0);
  ctx.lineTo(0, hh);
  ctx.lineTo(hw, 0);
  ctx.closePath();
  ctx.stroke();

  // Small brass punctuation square
  ctx.fillStyle = '#B89E6E';
  ctx.fillRect(-2, -2, 4, 4);

  ctx.restore();
}

/**
 * Draws a faceted ivory vertical spindle crystal with needle finials (Mockup 2)
 */
function drawFacetedSpindle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  tilt: number = 0
) {
  ctx.save();
  ctx.translate(cx, cy);
  if (tilt !== 0) ctx.rotate(tilt);

  const hw = w / 2;
  const hh = h / 2;

  // Facet 1: Top Left (Shaded ivory / sage cream)
  ctx.beginPath();
  ctx.moveTo(0, -hh);
  ctx.lineTo(-hw, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = '#D6CEC0';
  ctx.fill();

  // Facet 2: Top Right (Bright lit white)
  ctx.beginPath();
  ctx.moveTo(0, -hh);
  ctx.lineTo(hw, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = '#FFFDF9';
  ctx.fill();

  // Facet 3: Bottom Left (Reflective midtone shadow)
  ctx.beginPath();
  ctx.moveTo(-hw, 0);
  ctx.lineTo(0, hh);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = '#C2B6A2';
  ctx.fill();

  // Facet 4: Bottom Right (Luminous ivory facet)
  ctx.beginPath();
  ctx.moveTo(hw, 0);
  ctx.lineTo(0, hh);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = '#F5F0E4';
  ctx.fill();

  // Center crease
  ctx.strokeStyle = 'rgba(80, 65, 45, 0.25)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(0, -hh);
  ctx.lineTo(0, hh);
  ctx.moveTo(-hw, 0);
  ctx.lineTo(hw, 0);
  ctx.stroke();

  // Needle finials (spindle poles extending top and bottom)
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -hh - 14);
  ctx.lineTo(0, -hh);
  ctx.moveTo(0, hh);
  ctx.lineTo(0, hh + 14);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws an ivory anchor waypoint node for intake arches
 */
function drawIvoryAnchorNode(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(cx - 3, cy - 3, 6, 6);
  ctx.strokeStyle = '#B49A70';
  ctx.lineWidth = 1;
  ctx.strokeRect(cx - 4.5, cy - 4.5, 9, 9);
  ctx.restore();
}

/**
 * Draws a 45°-tilted faceted diamond node for the dashboard banner (Mockup 3)
 */
function drawFacetedDiamondNode(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  tilt: number = 0
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4 + tilt);

  const hs = size / 2;

  // Facet 1: Top triangle (lit white)
  ctx.beginPath();
  ctx.moveTo(-hs, -hs);
  ctx.lineTo(hs, -hs);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = '#FFFDF9';
  ctx.fill();

  // Facet 2: Right triangle (luminous ivory)
  ctx.beginPath();
  ctx.moveTo(hs, -hs);
  ctx.lineTo(hs, hs);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = '#F2EBDC';
  ctx.fill();

  // Facet 3: Bottom triangle (soft shadow)
  ctx.beginPath();
  ctx.moveTo(hs, hs);
  ctx.lineTo(-hs, hs);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = '#DDD2BE';
  ctx.fill();

  // Facet 4: Left triangle (deep shadow)
  ctx.beginPath();
  ctx.moveTo(-hs, hs);
  ctx.lineTo(-hs, -hs);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = '#C8BCA6';
  ctx.fill();

  // Perimeter rim
  ctx.strokeStyle = 'rgba(180, 154, 112, 0.45)';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(-hs, -hs, size, size);

  ctx.restore();
}
