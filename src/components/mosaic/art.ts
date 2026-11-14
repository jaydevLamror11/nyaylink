/** Original NyayLink tile field and jali geometry; shared by the live and pre-rendered artwork. */
export type MosaicVariant = 'paths' | 'flow' | 'branch';
/** Landing journey: question fan, focused guidance, organised matters. */
export type MosaicScene = 0 | 1 | 2;
export const SCENE_VARIANTS: readonly MosaicVariant[] = ['paths', 'flow', 'branch'];
export const MOSAIC_COLORS = {
  deep: '#082E22', forest: '#0F3B2C', green: '#335D49', sage: '#A4B39B',
  gold: '#B8893D', ivory: '#F5F0E6', surface: '#FBF8F2',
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
const PALETTE = Object.fromEntries(Object.entries(MOSAIC_COLORS).map(([k, v]) => [k, rgb(v)]));
function blend(a: number[], b: number[], amount: number) { return a.map((n, i) => Math.round(n + (b[i] - n) * amount)); }

/** Coordinates are normalised; the static export uses the identical composition as the dynamic field. */
export function tileAt(x: number, y: number, time: number, variant: MosaicVariant, gx: number, gy: number, composition = VARIANT_NUMBER[variant]) {
  const v = Math.max(0, Math.min(2, composition));
  const wave = Math.sin(x * 8.2 + Math.sin(y * 5.1 + time * .11) * 1.2 + time * .09) * .5;
  const noise = Math.sin(x * 19.3 - y * 12.1 + time * .14) * .16 + Math.sin(y * 23.7 + x * 7.8 - time * .08) * .09;
  const focus = Math.min(v, 1), branch = Math.max(0, v - 1);
  const a = x * .44 + y * .53, b = x * .82 + y * .6, c = x * .64 - y * .3;
  const bands = (a + (b - a) * focus) * (1 - branch) + c * branch;
  const stripe = Math.sin(bands * 13.8 + wave + noise + v * 1.9 + time * .05);
  const near = Math.max(0, 1 - Math.abs(stripe - .12) / .25);
  const gold = Math.max(0, 1 - Math.abs(stripe + .47) / .17);
  const texture = hash(gx, gy);
  let color = blend(PALETTE.deep, PALETTE.green, .16 + (wave + .5) * .25 + texture * .16);
  color = blend(color, PALETTE.sage, near * .65);
  color = blend(color, PALETTE.ivory, Math.pow(near, 4) * .56);
  color = blend(color, PALETTE.gold, Math.pow(gold, 2) * .76);
  const edge = Math.min(x, 1 - x, y * .9, (1 - y) * .9);
  const edgeNoise = hash(gx + 71, gy + 19);
  const boundary = .014 + .045 * (Math.sin(y * 7 + v) * .5 + .5);
  const alpha = smoothstep(boundary - .008, boundary + .045, edge);
  const visible = edgeNoise < alpha || edgeNoise > .96 && edge > .008;
  return { color: `rgb(${color.join(' ')})`, alpha: visible ? .86 + texture * .14 : 0 };
}

export type MotifKind = 'star' | 'diamond' | 'pinwheel';
export interface Motif { x: number; y: number; size: number; kind: MotifKind; angle: number }
export function motifPath(kind: MotifKind): string {
  if (kind === 'diamond') return 'M0 -18 13 0 0 18 -13 0Z M0 -11 8 0 0 11 -8 0Z';
  if (kind === 'pinwheel') return 'M0 0 0 -21 13 -9ZM0 0 21 0 9 13ZM0 0 0 21 -13 9ZM0 0 -21 0 -9 -13Z';
  return Array.from({ length: 16 }, (_, i) => {
    const angle = -Math.PI / 2 + i * Math.PI / 8;
    const radius = i % 2 ? 12.8 : 21;
    return `${i ? 'L' : 'M'}${(Math.cos(angle) * radius).toFixed(3)} ${(Math.sin(angle) * radius).toFixed(3)}`;
  }).join(' ') + 'Z M-8 -8H8V8H-8Z';
}
export const GEOMETRY: Record<MosaicVariant, { solid: string[]; dotted: string[]; motifs: Motif[] }> = {
  paths: {
    solid: [
      'M34 274C165 274 192 268 274 203S402 103 536 93',
      'M34 274C181 274 231 306 326 307S482 271 665 269',
      'M34 274C178 274 239 365 338 405S505 420 586 399',
    ],
    dotted: ['M42 247C149 239 177 135 317 100S513 43 681 68', 'M42 302C171 312 215 418 359 442S556 442 731 349'],
    motifs: [
      { x: 550, y: 91, size: 1.12, kind: 'star', angle: 22.5 },
      { x: 684, y: 267, size: .95, kind: 'diamond', angle: 0 },
      { x: 604, y: 396, size: 1.02, kind: 'pinwheel', angle: 12 },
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
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 ${height}" fill="none" aria-hidden="true"><g transform="scale(1 ${yScale})">` +
    geometry.dotted.map((d, i) => `<path ${dynamic ? 'class="mosaic-dotted"' : ''} d="${d}" stroke="${MOSAIC_COLORS.ivory}" stroke-width="3" stroke-linecap="round" stroke-dasharray=".1 12" opacity=".78" style="animation-delay:${i * -4}s"/>`).join('') +
    geometry.solid.map((d) => `<path d="${d}" stroke="${MOSAIC_COLORS.ivory}" stroke-width="2.1" stroke-linecap="round" opacity=".9"/>`).join('') +
    geometry.motifs.map((motif, i) => `<g transform="translate(${motif.x} ${motif.y}) scale(${motif.size}) rotate(${motif.angle})"><g ${dynamic ? `class="mosaic-motif mosaic-motif-${motif.kind}" style="animation-delay:${i * -8}s"` : ''}><path d="${motifPath(motif.kind)}" fill="${MOSAIC_COLORS.ivory}" fill-rule="evenodd" stroke="${MOSAIC_COLORS.ivory}" stroke-width=".7"/><path d="M-7 -7 7 7M7 -7 -7 7" stroke="${MOSAIC_COLORS.gold}" opacity=".45" stroke-width=".8"/></g></g>`).join('') +
    [0, 1, 2, 3].map((i) => `<rect ${dynamic ? `class="mosaic-particle" style="animation-delay:${i * -3}s"` : ''} x="${115 + i * 171}" y="${73 + i * 97 % 320}" width="5" height="5" fill="${MOSAIC_COLORS.gold}" opacity=".8"/>`).join('') +
    '</g></svg>';
}
