'use client';

import React, { useEffect, useRef } from 'react';

export type PixelArtworkVariant = 'showcase' | 'intake' | 'banner';

interface PixelArtworkProps {
  variant?: PixelArtworkVariant;
  className?: string;
  style?: React.CSSProperties;
}

// Palette tones matching the approved mockup pixel tapestry
const PALETTE = [
  '#0E1C17', // deepest shadow
  '#152B23', // deep forest
  '#1E3B31', // forest core #203C34
  '#294F42', // mid forest
  '#376555', // moss
  '#518472', // medium sage
  '#74A492', // pale sage
  '#A0C4B6', // highlight sage
  '#C7AD82', // muted brass accent
  '#EFE8D8', // ivory tile
];

export const PixelArtwork: React.FC<PixelArtworkProps> = ({
  variant = 'showcase',
  className = '',
  style,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let isVisible = true;
    let isDocumentVisible = !document.hidden;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Set canvas dimensions based on client rect
    let width = 0;
    let height = 0;
    const tileSize = variant === 'banner' ? 12 : 11;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.floor(rect.width);
      height = Math.floor(rect.height);
      if (width <= 0 || height <= 0) return;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (prefersReducedMotion) renderFrame(0);
    });
    resizeObserver.observe(canvas);

    // Visibility observer to pause offscreen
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
      ctx.clearRect(0, 0, width, height);

      const elapsed = (timestamp - startTime) * 0.0008; // slow graceful wave
      const cols = Math.ceil(width / tileSize);
      const rows = Math.ceil(height / tileSize);

      // Draw pixel grid
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * tileSize;
          const y = r * tileSize;
          const nx = c / cols;
          const ny = r / rows;

          let waveVal = 0;

          if (variant === 'showcase') {
            // S-curve wave sweeping from bottom-left to top-right
            const wave1 = Math.sin(nx * 4.2 - ny * 3.5 + elapsed * 0.9);
            const wave2 = Math.cos(nx * 2.8 + ny * 2.1 - elapsed * 0.6);
            const diag = (nx + ny * 0.8) * 3.5;
            waveVal = (wave1 * 0.6 + wave2 * 0.4 + Math.sin(diag - elapsed * 0.7) * 0.8) * 0.5 + 0.5;
          } else if (variant === 'intake') {
            // Radial vortex wave surrounding central jewel
            const cx = nx - 0.5;
            const cy = ny - 0.5;
            const dist = Math.sqrt(cx * cx + cy * cy);
            const angle = Math.atan2(cy, cx);
            const spiral = Math.sin(dist * 9.0 - angle * 2.0 + elapsed * 0.8);
            waveVal = spiral * 0.5 + 0.5;
          } else {
            // Banner variant: Horizontal organic wave flowing left to right
            const wave1 = Math.sin(nx * 5.0 - ny * 2.0 + elapsed * 1.0);
            const wave2 = Math.cos(nx * 3.2 + ny * 3.0 - elapsed * 0.5);
            waveVal = (wave1 * 0.6 + wave2 * 0.4) * 0.5 + 0.5;
          }

          // Quantize into palette index
          const palIdx = Math.max(
            0,
            Math.min(PALETTE.length - 1, Math.floor(waveVal * (PALETTE.length - 0.1)))
          );

          // For banner variant, fade left edge smoothly to blend into card background
          if (variant === 'banner') {
            const leftFade = Math.min(1, Math.max(0, (nx - 0.05) / 0.25));
            if (leftFade <= 0.05 && Math.random() > leftFade * 3) {
              continue; // transparent speckle at boundary
            }
            ctx.globalAlpha = leftFade;
          } else {
            ctx.globalAlpha = 1;
          }

          ctx.fillStyle = PALETTE[palIdx];
          ctx.fillRect(x, y, tileSize - 0.8, tileSize - 0.8);
        }
      }

      ctx.globalAlpha = 1;

      // Draw dotted curved paths (celestial circuit lines)
      renderDottedPaths(ctx, width, height, elapsed, variant);

      // Draw 3D Faceted Ivory Geometric Forms
      if (variant === 'showcase') {
        // 3 Pinwheel Stars
        drawOrigamiStar(ctx, width * 0.72, height * 0.28, 22, elapsed * 0.15);
        drawOrigamiStar(ctx, width * 0.86, height * 0.68, 18, -elapsed * 0.12);
        drawOrigamiStar(ctx, width * 0.64, height * 0.78, 14, elapsed * 0.18);
      } else if (variant === 'intake') {
        // Central Double-ended Faceted Spindle / Diamond Crystal
        drawFacetedSpindle(ctx, width * 0.5, height * 0.46, 26, 68);
        // Accent brass dots at path terminals
        drawBrassKnot(ctx, width * 0.25, height * 0.26);
        drawBrassKnot(ctx, width * 0.78, height * 0.26);
        drawBrassKnot(ctx, width * 0.18, height * 0.74);
        drawBrassKnot(ctx, width * 0.82, height * 0.86);
      } else if (variant === 'banner') {
        // Branching ivory diamond nodes with circuit lines
        drawIvoryDiamondNode(ctx, width * 0.58, height * 0.55, 14);
        drawIvoryDiamondNode(ctx, width * 0.74, height * 0.32, 16);
        drawIvoryDiamondNode(ctx, width * 0.88, height * 0.22, 18);
        drawIvoryDiamondNode(ctx, width * 0.68, height * 0.72, 12);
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
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [variant]);

  return (
    <div
      className={`relative overflow-hidden pointer-events-none select-none ${className}`}
      style={style}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
};

/**
 * Draws dotted bezier trails through the pixel space
 */
function renderDottedPaths(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  variant: PixelArtworkVariant
) {
  ctx.save();
  ctx.fillStyle = '#FAF6EE';

  const drawDotsAlongBezier = (
    p0: [number, number],
    p1: [number, number],
    p2: [number, number],
    p3: [number, number],
    count: number,
    dotSize: number = 2.5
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

      // Subtle traveling brightness shimmer
      const shimmer = Math.sin(u * 12 - t * 3.0) * 0.3 + 0.7;
      ctx.globalAlpha = shimmer * 0.9;
      ctx.fillRect(Math.round(x) - dotSize / 2, Math.round(y) - dotSize / 2, dotSize, dotSize);
    }
  };

  if (variant === 'showcase') {
    // Elegant sweeping stream branching into the stars
    drawDotsAlongBezier(
      [w * 0.05, h * 0.72],
      [w * 0.28, h * 0.72],
      [w * 0.45, h * 0.42],
      [w * 0.72, h * 0.28],
      40,
      2.5
    );
    drawDotsAlongBezier(
      [w * 0.05, h * 0.72],
      [w * 0.32, h * 0.78],
      [w * 0.58, h * 0.72],
      [w * 0.86, h * 0.68],
      36,
      2.5
    );
    drawDotsAlongBezier(
      [w * 0.05, h * 0.72],
      [w * 0.26, h * 0.88],
      [w * 0.48, h * 0.88],
      [w * 0.64, h * 0.78],
      28,
      2.5
    );
  } else if (variant === 'intake') {
    // Upper arching trails
    drawDotsAlongBezier(
      [w * 0.25, h * 0.26],
      [w * 0.38, h * 0.16],
      [w * 0.46, h * 0.32],
      [w * 0.5, h * 0.46],
      24,
      2.2
    );
    drawDotsAlongBezier(
      [w * 0.78, h * 0.26],
      [w * 0.65, h * 0.18],
      [w * 0.54, h * 0.32],
      [w * 0.5, h * 0.46],
      24,
      2.2
    );
    // Lower arching trails
    drawDotsAlongBezier(
      [w * 0.18, h * 0.74],
      [w * 0.32, h * 0.84],
      [w * 0.46, h * 0.68],
      [w * 0.5, h * 0.46],
      26,
      2.2
    );
    drawDotsAlongBezier(
      [w * 0.82, h * 0.86],
      [w * 0.7, h * 0.86],
      [w * 0.55, h * 0.68],
      [w * 0.5, h * 0.46],
      26,
      2.2
    );
  } else if (variant === 'banner') {
    // Branching circuit trees
    drawDotsAlongBezier(
      [w * 0.38, h * 0.85],
      [w * 0.48, h * 0.72],
      [w * 0.52, h * 0.62],
      [w * 0.58, h * 0.55],
      22,
      2.4
    );
    drawDotsAlongBezier(
      [w * 0.58, h * 0.55],
      [w * 0.62, h * 0.45],
      [w * 0.68, h * 0.36],
      [w * 0.74, h * 0.32],
      20,
      2.4
    );
    drawDotsAlongBezier(
      [w * 0.74, h * 0.32],
      [w * 0.78, h * 0.26],
      [w * 0.82, h * 0.22],
      [w * 0.88, h * 0.22],
      18,
      2.4
    );
    drawDotsAlongBezier(
      [w * 0.58, h * 0.55],
      [w * 0.62, h * 0.65],
      [w * 0.65, h * 0.7],
      [w * 0.68, h * 0.72],
      16,
      2.4
    );
  }

  ctx.restore();
}

/**
 * Draws a 4-point faceted origami star with bevel shading (as seen in Mockup 1)
 */
function drawOrigamiStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  angle: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  const inner = size * 0.32;
  const outer = size;

  const points: [number, number][] = [];
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i * Math.PI) / 4;
    points.push([Math.cos(a) * r, Math.sin(a) * r]);
  }

  // Draw 8 faceted triangles radiating from center
  const facetShades = [
    '#FFFFFF', // pure highlight
    '#EDE5D4', // light cream
    '#E0D4BE', // warm ivory
    '#D2C4AB', // mid tone
    '#C4B398', // soft shadow
    '#B5A285', // deeper shadow
    '#D8CEBC', // reflective fill
    '#F5EFE3', // secondary highlight
  ];

  for (let i = 0; i < 8; i++) {
    const nextIdx = (i + 1) % 8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(points[i][0], points[i][1]);
    ctx.lineTo(points[nextIdx][0], points[nextIdx][1]);
    ctx.closePath();
    ctx.fillStyle = facetShades[i];
    ctx.fill();
  }

  // Delicate center jewel dot
  ctx.beginPath();
  ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = '#B49A70'; // brass center pin
  ctx.fill();

  ctx.restore();
}

/**
 * Draws a faceted ivory vertical spindle / double diamond crystal (as seen in Mockup 2)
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

  // Facet 1: Top Left
  ctx.beginPath();
  ctx.moveTo(0, -hh);
  ctx.lineTo(-hw, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  // Facet 2: Top Right
  ctx.beginPath();
  ctx.moveTo(0, -hh);
  ctx.lineTo(hw, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = '#EAE1CE';
  ctx.fill();

  // Facet 3: Bottom Left
  ctx.beginPath();
  ctx.moveTo(-hw, 0);
  ctx.lineTo(0, hh);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = '#DDD1B8';
  ctx.fill();

  // Facet 4: Bottom Right
  ctx.beginPath();
  ctx.moveTo(hw, 0);
  ctx.lineTo(0, hh);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = '#C2B395';
  ctx.fill();

  // Finial finials (top and bottom points)
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -hh - 8);
  ctx.lineTo(0, -hh);
  ctx.moveTo(0, hh);
  ctx.lineTo(0, hh + 8);
  ctx.stroke();

  // Central diamond highlight
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fillStyle = '#FAF6EE';
  ctx.fill();

  ctx.restore();
}

/**
 * Draws a brass square node accent
 */
function drawBrassKnot(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.fillStyle = '#C7AD82';
  ctx.fillRect(x - 3.5, y - 3.5, 7, 7);
  ctx.fillStyle = '#FAF6EE';
  ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
  ctx.restore();
}

/**
 * Draws an ivory faceted diamond node for the dashboard banner
 */
function drawIvoryDiamondNode(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Diamond facet
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(-size, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = '#E5DCB9';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-size, 0);
  ctx.lineTo(0, size);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = '#D6C8B0';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(0, size);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = '#C2B193';
  ctx.fill();

  ctx.restore();
}
