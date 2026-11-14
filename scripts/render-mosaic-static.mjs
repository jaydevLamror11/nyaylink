/** Export NyayLink's own calm field, never pixels from the reference artwork. */
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { writeTile, overlayMarkup } from '../src/components/mosaic/art.ts';
await mkdir(new URL('../public/mosaic/', import.meta.url), { recursive: true });
for (const variant of ['paths', 'flow', 'branch']) {
  for (const mobile of [false, true]) {
    const width = mobile ? 666 : 1100, height = mobile ? 440 : 692;
    const cols = mobile ? 56 : 79, rows = mobile ? 37 : 50;
    const data = new Uint8ClampedArray(cols * rows * 4);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) writeTile(data, (y * cols + x) * 4, (x + .5) / cols, (y + .5) / rows, 0, ['paths','flow','branch'].indexOf(variant), x, y);
    // Nearest-neighbour raster scaling guarantees fully covered tile edges: no pale SVG antialias seams.
    const fieldBuffer = await sharp(Buffer.from(data), {raw:{width:cols,height:rows,channels:4}}).resize(width,height,{kernel:'nearest'}).png().toBuffer();
    const suffix = mobile ? 'mobile' : 'field';
    await sharp(fieldBuffer).webp({lossless:true}).toFile(fileURLToPath(new URL(`../public/mosaic/${variant}-${suffix}.webp`, import.meta.url)));
    if (!mobile) {
      const overlay = Buffer.from(overlayMarkup(variant));
      await sharp(fieldBuffer).composite([{input:await sharp(overlay).resize(width,height,{fit:'fill'}).png().toBuffer()}]).png({compressionLevel:9,palette:true}).toFile(fileURLToPath(new URL(`../public/mosaic/${variant}.png`, import.meta.url)));
    }
  }
  console.log(`Rendered calm ${variant} desktop/mobile fields and complete static PNG.`);
}
