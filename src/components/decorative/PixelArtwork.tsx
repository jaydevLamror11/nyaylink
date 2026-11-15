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
    // High-density, closely packed ceramic mosaic tiles: 7.5px (8px on banner)
    const tileSize = variant === 'banner' ? 8.5 : 7.5;

    // Interactive pointer state governed by Recording E:
    // Moving texture with local radial circular distortion around moving pointer (~75-85px radius)
    const pointer = {
      x: 0,
      y: 0,
      targetStrength: 0,
      strength: 0, // lerped 0..1
      smoothX: 0,
      smoothY: 0,
      prevX: 0,
      prevY: 0,
      velocity: 0,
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
        pointer.prevX = pointer.smoothX;
        pointer.prevY = pointer.smoothY;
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
        pointer.strength += (pointer.targetStrength - pointer.strength) * 0.085;
        const nextX = pointer.smoothX + (pointer.x - pointer.smoothX) * 0.14;
        const nextY = pointer.smoothY + (pointer.y - pointer.smoothY) * 0.14;
        const dx = nextX - pointer.prevX;
        const dy = nextY - pointer.prevY;
        pointer.velocity = Math.sqrt(dx * dx + dy * dy);
        pointer.prevX = pointer.smoothX;
        pointer.prevY = pointer.smoothY;
        pointer.smoothX = nextX;
        pointer.smoothY = nextY;
      } else {
        pointer.strength = 0;
        pointer.velocity = 0;
      }

      // Base canvas underlay: rich deep forest
      ctx.fillStyle = variant === 'banner' ? '#0F241C' : '#0B1C15';
      ctx.fillRect(0, 0, width, height);

      const elapsed = (timestamp - startTime) * 0.00028; // slow, coordinated movement
      const cols = Math.ceil(width / tileSize);
      const rows = Math.ceil(height / tileSize);
      const hoverRadius = 80; // ~75-85px circular disturbance matching Recording E

      // =========================================================================
      // LAYER 1: Background Ceramic Square Tiles
      // Intentionally square tiles with subtle boundaries and varied forest/sage colours.
      // Avoids dominant black grid lines and mudded smoothing.
      // =========================================================================
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * tileSize;
          const y = r * tileSize;
          const nx = c / cols;
          const ny = r / rows;
          const noise = tileHash(c, r);

          // Outer boundary tile dispersal into surrounding card
          const edgeDistX = Math.min(c, cols - 1 - c);
          const edgeDistY = Math.min(r, rows - 1 - r);
          const minEdge = Math.min(edgeDistX, edgeDistY);
          if (minEdge < 2 && noise > (minEdge + 0.3) / 2.3) {
            continue;
          }

          let flowVal = 0;
          let isBrassPunctuation = false;

          if (variant === 'showcase') {
            // Sinuous river paths: question from lower-left flowing toward top and mid right
            const wave1 = Math.sin(nx * 3.8 - ny * 3.2 + elapsed * 0.75);
            const wave2 = Math.cos(nx * 2.4 + ny * 2.8 - elapsed * 0.45);
            const mainRoute = Math.sin((nx * 1.4 + ny * 0.8) * 4.0 - elapsed * 0.6);
            const combined = (wave1 * 0.45 + wave2 * 0.35 + mainRoute * 0.5) * 0.5 + 0.5;

            // Sparse brass milestone punctuation squares
            if (Math.abs(combined - 0.52) < 0.045 && noise > 0.92) {
              isBrassPunctuation = true;
            }
            flowVal = combined;
          } else if (variant === 'intake') {
            // Concentric vortex framing central spindle crystal
            const cx = nx - 0.5;
            const cy = ny - 0.44;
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
            // Panoramic banner: Horizontal progressive waves flowing left to right
            const wave1 = Math.sin(nx * 4.4 - ny * 2.2 + elapsed * 0.7);
            const wave2 = Math.cos(nx * 2.8 + ny * 3.4 - elapsed * 0.45);
            const combined = (wave1 * 0.5 + wave2 * 0.5) * 0.5 + 0.5;

            if (Math.abs(combined - 0.54) < 0.045 && noise > 0.93) {
              isBrassPunctuation = true;
            }
            flowVal = combined;
          }

          let palIdx = 0;
          if (isBrassPunctuation) {
            palIdx = 16 + Math.floor(noise * 2.9);
          } else {
            // Green/sage palette with organic micro-dither variation between neighbors
            const jittered = flowVal + (noise - 0.5) * 0.22;
            const clamped = Math.max(0, Math.min(1, jittered));
            palIdx = Math.floor(clamped * 14.9);
          }

          let drawX = x;
          let drawY = y;

          // Recording E: Local radial circular distortion around moving pointer
          if (pointer.strength > 0.01) {
            const tileCenterX = x + tileSize * 0.5;
            const tileCenterY = y + tileSize * 0.5;
            const pdx = tileCenterX - pointer.smoothX;
            const pdy = tileCenterY - pointer.smoothY;
            const distSq = pdx * pdx + pdy * pdy;

            if (distSq < hoverRadius * hoverRadius) {
              const dist = Math.sqrt(distSq);
              const u = dist / hoverRadius; // 0 at pointer center, 1 at edge
              // Smooth bell wave: zero at center, peak at u=0.45, zero at boundary
              const wave = Math.sin(u * Math.PI) * (1 - u);
              const displacement = wave * 6.5 * pointer.strength;
              const nxVec = dist > 0.001 ? pdx / dist : 0;
              const nyVec = dist > 0.001 ? pdy / dist : 0;

              drawX += nxVec * displacement;
              drawY += nyVec * displacement;

              // Luminous tone excitation within active zone
              const shift = Math.floor((1 - u) * 3.5 * pointer.strength);
              if (isBrassPunctuation) {
                palIdx = Math.min(18, palIdx + 1);
              } else {
                palIdx = Math.min(14, palIdx + shift);
              }
            }
          }

          // Banner left-edge dissolve: natural dithered pixel dispersal into white card surface
          if (variant === 'banner') {
            const leftFade = Math.min(1, Math.max(0, (nx - 0.02) / 0.32));
            if (leftFade < 0.94 && noise > leftFade * 1.1) {
              continue;
            }
            ctx.globalAlpha = Math.min(1, leftFade * 1.25);
          } else {
            ctx.globalAlpha = 1;
          }

          // Crisp ceramic tile fill with subtle 0.2px boundary (no black wire-grid)
          ctx.fillStyle = PALETTE[palIdx];
          ctx.fillRect(drawX, drawY, tileSize - 0.2, tileSize - 0.2);
        }
      }

      ctx.globalAlpha = 1;

      // =========================================================================
      // LAYER 2: Fine, Clearly Resolved Paths & Traveling Ivory Dots
      // =========================================================================
      renderDottedPaths(ctx, width, height, elapsed, variant, pointer.smoothX, pointer.smoothY, pointer.strength);

      // Subtle sub-pixel parallax for foreground geometry (preserving razor-sharp silhouette)
      const parallaxX = (pointer.smoothX - width * 0.5) * 0.015 * pointer.strength;
      const parallaxY = (pointer.smoothY - height * 0.5) * 0.015 * pointer.strength;

      // =========================================================================
      // LAYER 3: Crisp Foreground Folded Geometry with Clean Silhouettes & Facets
      // Rendered at full canvas resolution with clean vector paths (no chunky pixelation)
      // =========================================================================
      if (variant === 'showcase') {
        // Landscape showcase: 3 crisp origami pinwheel stars matching Mockup 1
        drawOriginCluster(ctx, width * 0.04, height * 0.72);
        drawOrigamiPinwheel(ctx, width * 0.70 + parallaxX, height * 0.20 + parallaxY, 24);
        drawOrigamiPinwheel(ctx, width * 0.89 + parallaxX, height * 0.66 + parallaxY, 22);
        drawOrigamiPinwheel(ctx, width * 0.66 + parallaxX, height * 0.78 + parallaxY, 20);
      } else if (variant === 'intake') {
        // Square consultation card: Central 3D faceted vertical spindle crystal with needle finials matching Mockup 2
        drawFacetedSpindle(ctx, width * 0.5 + parallaxX, height * 0.44 + parallaxY, 32, 50);
        drawIvoryAnchorNode(ctx, width * 0.22, height * 0.22);
        drawIvoryAnchorNode(ctx, width * 0.78, height * 0.22);
        drawIvoryAnchorNode(ctx, width * 0.16, height * 0.78);
        drawIvoryAnchorNode(ctx, width * 0.84, height * 0.84);
      } else if (variant === 'banner') {
        // Panoramic dashboard banner: 45°-tilted faceted diamond nodes matching Mockup 3
        drawFacetedDiamondNode(ctx, width * 0.62 + parallaxX, height * 0.65 + parallaxY, 16);
        drawFacetedDiamondNode(ctx, width * 0.74 + parallaxX, height * 0.32 + parallaxY, 20);
        drawFacetedDiamondNode(ctx, width * 0.88 + parallaxX, height * 0.22 + parallaxY, 24);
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
 * Draws fine, clearly resolved curved paths with traveling ivory shimmer dots
 */
function renderDottedPaths(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  variant: PixelArtworkVariant,
  pointerX: number,
  pointerY: number,
  pointerStrength: number = 0
) {
  ctx.save();

  const drawDotsAlongBezier = (
    p0: [number, number],
    p1: [number, number],
    p2: [number, number],
    p3: [number, number],
    count: number,
    dotSize: number = 2.2
  ) => {
    for (let i = 0; i <= count; i++) {
      const u = i / count;
      const u2 = u * u;
      const u3 = u2 * u;
      const v = 1 - u;
      const v2 = v * v;
      const v3 = v2 * v;

      let x = v3 * p0[0] + 3 * v2 * u * p1[0] + 3 * v * u2 * p2[0] + u3 * p3[0];
      let y = v3 * p0[1] + 3 * v2 * u * p1[1] + 3 * v * u2 * p2[1] + u3 * p3[1];

      // Local radial displacement on path dots when pointer is near
      if (pointerStrength > 0.01) {
        const pdx = x - pointerX;
        const pdy = y - pointerY;
        const dSq = pdx * pdx + pdy * pdy;
        if (dSq < 80 * 80) {
          const d = Math.sqrt(dSq);
          const ratio = d / 80;
          const wave = Math.sin(ratio * Math.PI) * (1 - ratio);
          const disp = wave * 5.0 * pointerStrength;
          const nx = d > 0.001 ? pdx / d : 0;
          const ny = d > 0.001 ? pdy / d : 0;
          x += nx * disp;
          y += ny * disp;
        }
      }

      // Fine traveling shimmer along the paths
      const speed = 2.2 + pointerStrength * 0.8;
      const shimmer = Math.sin(u * 12 - t * speed) * 0.28 + 0.72 + pointerStrength * 0.12;
      ctx.fillStyle = i % 5 === 0 ? '#EBE4D5' : '#FFFDF9';
      ctx.globalAlpha = Math.max(0.4, Math.min(1, shimmer));
      ctx.fillRect(Math.round(x) - dotSize / 2, Math.round(y) - dotSize / 2, dotSize, dotSize);
    }
  };

  if (variant === 'showcase') {
    // 3 distinct branching curved paths matching Mockup 1
    const origin: [number, number] = [w * 0.04, h * 0.72];

    // Branch 1: Curves upward toward top pinwheel star
    drawDotsAlongBezier(
      origin,
      [w * 0.20, h * 0.68],
      [w * 0.32, h * 0.22],
      [w * 0.68, h * 0.20],
      46,
      2.2
    );

    // Branch 2: Sweeps across toward middle-right pinwheel star
    drawDotsAlongBezier(
      origin,
      [w * 0.30, h * 0.74],
      [w * 0.55, h * 0.68],
      [w * 0.88, h * 0.66],
      42,
      2.2
    );

    // Branch 3: Curves toward lower-center pinwheel star
    drawDotsAlongBezier(
      origin,
      [w * 0.22, h * 0.82],
      [w * 0.42, h * 0.84],
      [w * 0.65, h * 0.78],
      34,
      2.2
    );
  } else if (variant === 'intake') {
    // Sinuous arches framing the central spindle matching Mockup 2
    drawDotsAlongBezier(
      [w * 0.22, h * 0.22],
      [w * 0.35, h * 0.14],
      [w * 0.46, h * 0.28],
      [w * 0.5, h * 0.44],
      26,
      2.2
    );
    drawDotsAlongBezier(
      [w * 0.78, h * 0.22],
      [w * 0.65, h * 0.14],
      [w * 0.54, h * 0.28],
      [w * 0.5, h * 0.44],
      26,
      2.2
    );
    drawDotsAlongBezier(
      [w * 0.16, h * 0.78],
      [w * 0.28, h * 0.88],
      [w * 0.44, h * 0.66],
      [w * 0.5, h * 0.44],
      28,
      2.2
    );
    drawDotsAlongBezier(
      [w * 0.84, h * 0.84],
      [w * 0.72, h * 0.88],
      [w * 0.56, h * 0.66],
      [w * 0.5, h * 0.44],
      28,
      2.2
    );
  } else if (variant === 'banner') {
    // Branching circuit stems leading to ivory diamond nodes matching Mockup 3
    drawDotsAlongBezier(
      [w * 0.36, h * 0.86],
      [w * 0.48, h * 0.74],
      [w * 0.54, h * 0.68],
      [w * 0.62, h * 0.65],
      24,
      2.2
    );
    drawDotsAlongBezier(
      [w * 0.62, h * 0.65],
      [w * 0.66, h * 0.48],
      [w * 0.70, h * 0.38],
      [w * 0.74, h * 0.32],
      22,
      2.2
    );
    drawDotsAlongBezier(
      [w * 0.74, h * 0.32],
      [w * 0.79, h * 0.27],
      [w * 0.84, h * 0.23],
      [w * 0.88, h * 0.22],
      18,
      2.2
    );
    drawDotsAlongBezier(
      [w * 0.62, h * 0.65],
      [w * 0.64, h * 0.70],
      [w * 0.66, h * 0.73],
      [w * 0.68, h * 0.75],
      16,
      2.2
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
 * Draws a crisp ivory origami 4-pointed pinwheel star matching Mockup 1
 * Razor-sharp facets, visible crease lines, and central brass punctuation.
 */
function drawOrigamiPinwheel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number
) {
  ctx.save();
  ctx.translate(cx, cy);

  // 4 blades of the origami pinwheel
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);

    // Lit half blade (pure crisp white #FFFDF9)
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(radius * 0.35, -radius * 0.35);
    ctx.lineTo(0, -radius);
    ctx.closePath();
    ctx.fillStyle = '#FFFDF9';
    ctx.fill();
    ctx.strokeStyle = 'rgba(70, 55, 35, 0.25)';
    ctx.lineWidth = 0.5;
    ctx.stroke();

    // Shaded half blade (soft ivory shadow #DDD4C0)
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius);
    ctx.lineTo(-radius * 0.22, -radius * 0.42);
    ctx.closePath();
    ctx.fillStyle = '#DDD4C0';
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // Center brass accent milestone
  ctx.fillStyle = '#B49A70';
  ctx.fillRect(-2, -2, 4, 4);

  ctx.restore();
}

/**
 * Draws a faceted ivory vertical spindle crystal with needle finials matching Mockup 2
 * Clean silhouette, razor-sharp creases, 4 distinct lit/shaded facets.
 */
function drawFacetedSpindle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number
) {
  ctx.save();
  ctx.translate(cx, cy);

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

  // Facet 2: Top Right (Pure crisp white)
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

  // Center creases
  ctx.strokeStyle = 'rgba(70, 55, 35, 0.3)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(0, -hh);
  ctx.lineTo(0, hh);
  ctx.moveTo(-hw, 0);
  ctx.lineTo(hw, 0);
  ctx.stroke();

  // Needle finials (crisp vertical poles extending straight up and down)
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 1.8;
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
 * Draws a 45°-tilted faceted diamond node for the dashboard banner matching Mockup 3
 */
function drawFacetedDiamondNode(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);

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
