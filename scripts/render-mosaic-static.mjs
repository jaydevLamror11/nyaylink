/** Reproduce NyayLink's original static Mosaic frames. No reference pixels are copied. */
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { tileAt, overlayMarkup } from '../src/components/mosaic/art.ts';
await mkdir(new URL('../public/mosaic/', import.meta.url), { recursive: true });
for (const variant of ['paths', 'flow', 'branch']) {
  const width = 800, height = variant === 'flow' ? 640 : 480;
  const tile = 12.5;
  const cols = Math.ceil(width / tile), rows = Math.ceil(height / tile);
  const rects = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const value = tileAt((x + .5) / cols, (y + .5) / rows, 2.5, variant, x, y);
    if (value.alpha) rects.push(`<rect x="${x * tile}" y="${y * tile}" width="${tile - .25}" height="${tile - .25}" fill="${value.color}" opacity="${value.alpha.toFixed(2)}"/>`);
  }
  const overlay = overlayMarkup(variant).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none">${rects.join('')}${overlay}</svg>`;
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true }).toFile(fileURLToPath(new URL(`../public/mosaic/${variant}.png`, import.meta.url)));
  console.log(`Rendered original ${variant} Mosaic static frame`);
}
