/** Original NyayLink tile field and jali geometry; shared by the live and pre-rendered artwork. */
export type MosaicVariant = 'paths' | 'flow' | 'branch';
/** Landing journey: question fan, focused guidance, organised matters. */
export type MosaicScene = 0 | 1 | 2;
export const SCENE_VARIANTS: readonly MosaicVariant[] = ['paths', 'flow', 'branch'];
export const MOSAIC_COLORS = {
  deep: '#062C20', shadow: '#0B3829', forest: '#164936', green: '#315F49',
  moss: '#648366', sage: '#A7B69B', gold: '#B8893D', goldLight: '#DFBD7B',
  ivory: '#F5F0E6', surface: '#FBF8F2',
} as const;
export const WORDS = ['न्याय', 'நீதி', 'ন্যায়', 'Justice'] as const;
export const VARIANT_NUMBER: Record<MosaicVariant, number> = { paths: 0, flow: 1, branch: 2 };
export const ASPECTS: Record<MosaicVariant, string> = { paths: '5 / 3', flow: '5 / 4', branch: '5 / 3' };

export function smoothstep(low: number, high: number, value: number) {
  const n = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return n * n * (3 - 2 * n);
}
export function hash(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
function rgb(hex: string) { return hex.slice(1).match(/../g)!.map((v) => parseInt(v, 16)); }
const GREENS = [MOSAIC_COLORS.deep, MOSAIC_COLORS.shadow, MOSAIC_COLORS.forest, MOSAIC_COLORS.green, MOSAIC_COLORS.moss].map(rgb);
const SAGE = rgb(MOSAIC_COLORS.sage), GOLD = rgb(MOSAIC_COLORS.gold), GOLD_LIGHT = rgb(MOSAIC_COLORS.goldLight), IVORY = rgb(MOSAIC_COLORS.ivory);
const fract = (value: number) => value - Math.floor(value);

/** Allocation-free sampler shared by Canvas and the static exporter. Coherent waves, never random speckle. */
export function writeTile(out: Uint8ClampedArray, offset: number, x: number, y: number, time: number, composition: number, gx: number, gy: number) {
  const v = Math.max(0, Math.min(2, composition));
  const warp = Math.sin(y * 5.1 + time * .09) * .13 + Math.sin(x * 4.3 - y * 3.2 + time * .065) * .075;
  const phase = (x * .79 + y * .72 + warp) * 2.12 + time * .014 + v * .13;
  const goldDistance = Math.abs(fract(phase - .18 + .5) - .5);
  const ivoryDistance = Math.abs(fract(phase - .58 + .5) - .5);
  const gold = 1 - smoothstep(.018, .105, goldDistance);
  const ivory = 1 - smoothstep(.012, .078, ivoryDistance);
  const halo = (1 - smoothstep(.07, .19, ivoryDistance)) * .62;
  const level = Math.max(0, Math.min(.999, .37 + Math.sin(x * 6.2 + y * 4.1 + warp * 4) * .19 + Math.sin(x * 13.4 - y * 8.3 + time * .07) * .12 + Math.sin(gx * .67 + gy * .91) * .035));
  const position = level * 4, index = Math.floor(position), amount = position - index;
  const a = GREENS[index], b = GREENS[index + 1];
  const goldCore = 1 - smoothstep(.01, .065, goldDistance);
  for (let channel = 0; channel < 3; channel++) {
    let color = a[channel] + (b[channel] - a[channel]) * amount;
    color += (SAGE[channel] - color) * halo;
    const brass = GOLD[channel] + (GOLD_LIGHT[channel] - GOLD[channel]) * goldCore;
    color += (brass - color) * gold;
    color += (IVORY[channel] - color) * ivory;
    out[offset + channel] = color;
  }
  // The frame is solid on three edges. Only the last right-hand tile column dissolves gently.
  out[offset + 3] = Math.round(255 * (1 - smoothstep(.98, 1, x) * .25 * (Math.sin(gy * .8) * .5 + .5)));
}

/** Normalised coordinates; the exporter and live Canvas use exactly the same field. */
export function tileAt(x: number, y: number, time: number, variant: MosaicVariant, gx: number, gy: number, composition = VARIANT_NUMBER[variant]) {
  const color = new Uint8ClampedArray(4);
  writeTile(color, 0, x, y, time, composition, gx, gy);
  return { color: `rgb(${color[0]} ${color[1]} ${color[2]})`, alpha: color[3] / 255 };
}

export type MotifKind = 'star' | 'diamond' | 'pinwheel';
export interface Motif { x: number; y: number; size: number; kind: MotifKind; angle: number }
export function motifPath(kind: MotifKind): string {
  if (kind === 'diamond') return 'M0 -30 24 0 0 30 -24 0Z M0 -16 12 0 0 16 -12 0Z';
  if (kind === 'pinwheel') return 'M0 0 0 -30 23 -12ZM0 0 30 0 12 23ZM0 0 0 30 -23 12ZM0 0 -30 0 -12 -23Z';
  return Array.from({ length: 16 }, (_, i) => {
    const angle = -Math.PI / 2 + i * Math.PI / 8;
    const radius = i % 2 ? 15 : 30;
    return `${i ? 'L' : 'M'}${(Math.cos(angle) * radius).toFixed(3)} ${(Math.sin(angle) * radius).toFixed(3)}`;
  }).join(' ') + 'Z M0 -9 9 0 0 9 -9 0Z';
}
export const GEOMETRY: Record<MosaicVariant, { solid: string[]; dotted: string[]; motifs: Motif[] }> = {
  paths: {
    solid: [
      'M-12 272C160 272 220 262 304 185S455 120 550 91',
      'M-12 272C171 272 250 274 340 253S542 230 684 267',
      'M-12 272C176 272 224 333 339 398S521 445 604 396',
    ],
    dotted: ['M42 247C149 239 177 135 317 100S513 43 681 68', 'M42 302C171 312 215 418 359 442S556 442 731 349'],
    motifs: [
      { x: 550, y: 91, size: 1.02, kind: 'star', angle: 22.5 },
      { x: 684, y: 267, size: .94, kind: 'diamond', angle: 0 },
      { x: 604, y: 396, size: .96, kind: 'pinwheel', angle: 12 },
    ],
  },
  flow: {
    solid: ['M64 415C210 377 229 241 375 218S578 161 738 74'],
    dotted: ['M74 126C230 152 191 347 389 358S564 441 736 386', 'M43 466C197 439 240 329 377 313S563 251 744 226'],
    motifs: [
      { x: 399, y: 241, size: 1.32, kind: 'star', angle: 22.5 },
      { x: 635, y: 140, size: .65, kind: 'diamond', angle: 0 },
      { x: 187, y: 395, size: .74, kind: 'pinwheel', angle: 18 },
    ],
  },
  branch: {
    solid: [
      'M180 438V322L309 241V156',
      'M180 322L420 278L502 174V92',
      'M309 241L405 146',
      'M420 278L640 245V150',
      'M180 383L335 356L442 382L576 341',
    ],
    dotted: ['M44 344C111 252 137 177 230 137S377 64 434 47', 'M375 438C517 461 674 365 756 270'],
    motifs: [
      { x: 309, y: 143, size: .91, kind: 'diamond', angle: 0 },
      { x: 413, y: 131, size: .75, kind: 'pinwheel', angle: 20 },
      { x: 502, y: 78, size: 1.1, kind: 'star', angle: 22.5 },
      { x: 640, y: 136, size: .85, kind: 'diamond', angle: 0 },
      { x: 592, y: 336, size: .74, kind: 'pinwheel', angle: 8 },
    ],
  },
};

/** Trusted, locally generated SVG only. No user-controlled markup or external asset URLs. */
export function overlayMarkup(variant: MosaicVariant, dynamic = false, scene: MosaicScene = 0) {
  const geometry = GEOMETRY[variant === 'paths' ? SCENE_VARIANTS[scene] : variant];
  const height = variant === 'flow' ? 640 : 480;
  const yScale = height / 480;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 ${height}" preserveAspectRatio="none" fill="none" aria-hidden="true">` +
    `<g transform="scale(1 ${yScale})">` +
    geometry.dotted.map((d, i) => `<path ${dynamic ? 'class="mosaic-dotted"' : ''} d="${d}" stroke="${MOSAIC_COLORS.ivory}" stroke-width="2.4" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-dasharray=".1 9" opacity=".92" style="animation-delay:${i * -4}s"/>`).join('') +
    geometry.solid.map((d) => `<path d="${d}" stroke="${MOSAIC_COLORS.ivory}" stroke-width="1.8" vector-effect="non-scaling-stroke" stroke-linecap="round" opacity=".96"/>`).join('') + '</g>' +
    geometry.motifs.map((motif, i) => `<g transform="translate(${motif.x} ${motif.y * yScale}) rotate(${motif.angle}) scale(${Math.min(motif.size, 1.05)})"><g ${dynamic ? 'class="mosaic-motif-size"' : 'transform="scale(1.45)" style="filter:drop-shadow(0 2px 2px #00140e55)"'}><g ${dynamic ? `class="mosaic-motif mosaic-motif-${motif.kind}" style="animation-delay:${i * -8}s"` : ''}><path d="${motifPath(motif.kind)}" fill="${MOSAIC_COLORS.ivory}" fill-rule="evenodd" stroke="${MOSAIC_COLORS.surface}" stroke-width=".8"/><path d="M0 -26V26M-22 0H22M-15 -15 15 15M15 -15 -15 15" stroke="${MOSAIC_COLORS.gold}" opacity=".28" stroke-width=".8"/></g></g></g>`).join('') +
    [0, 1, 2, 3, 4, 5].map((i) => `<rect ${dynamic ? `class="mosaic-particle" style="animation-delay:${i * -3}s"` : ''} x="${90 + i * 126}" y="${(53 + i * 73 % 370) * yScale}" width="7" height="7" fill="${MOSAIC_COLORS.goldLight}" opacity=".95"/>`).join('') +
    '</svg>';
}
