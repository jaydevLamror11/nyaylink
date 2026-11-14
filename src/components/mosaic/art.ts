/** Original NyayLink tile field and jali geometry; shared by the live and pre-rendered artwork. */
export type MosaicVariant = 'paths' | 'flow' | 'branch';
/** Landing journey: question fan, focused guidance, organised matters. */
export type MosaicScene = 0 | 1 | 2;
export const SCENE_VARIANTS: readonly MosaicVariant[] = ['paths', 'flow', 'branch'];
export const MOSAIC_COLORS = {
  deep: '#082018', shadow: '#102820', forest: '#183828', green: '#204030',
  moss: '#405848', sage: '#8A9475', gold: '#A1864F', goldLight: '#AC9159',
  ivory: '#E8E0CC', surface: '#E8E0CC',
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
const SAGE = rgb(MOSAIC_COLORS.sage), GOLD = rgb(MOSAIC_COLORS.gold), IVORY = rgb(MOSAIC_COLORS.ivory);
const CAPS = [232, 224, 204];
const ORDERED_SHADE = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Calm, allocation-free field. The two ribbons are irregular and non-periodic. */
export function writeTile(out: Uint8ClampedArray, offset: number, x: number, y: number, time: number, composition: number, gx: number, gy: number) {
  const v = Math.max(0, Math.min(2, composition));
  const goldDistance = Math.abs(x - (.12 + .65 * y + Math.sin(y * 4.4 + 1) * .055 + v * .025));
  const ivoryDistance = Math.abs(x - (.70 - .30 * y + Math.sin(y * 5.6) * .06 - v * .025));
  const goldWidth = .052 + Math.sin(y * 5.9 + .2) * .006;
  const ivoryWidth = .050 + Math.sin(y * 4.1 + 2) * .005;
  void time; // The approved offline field is stationary; only the SVG/very faint CSS mask drifts.
  const level = Math.max(0, Math.min(.999, .48 + Math.sin(x * 3.7 + Math.sin(y * 4.5) * .8) * .25 + Math.sin(x * 8.3 - y * 5.1) * .20 + Math.sin(x * 15 + y * 7) * .09 + Math.sin(gx * .67 + gy * .91) * .025));
  const position = level * 4, greenIndex = Math.floor(position), mix = position - greenIndex;
  const a = GREENS[greenIndex], b = GREENS[greenIndex + 1];
  const goldHalo = (1 - smoothstep(.012, goldWidth, goldDistance)) * .38;
  const sageHalo = (1 - smoothstep(.016, ivoryWidth, ivoryDistance)) * .58;
  const gold = 1 - smoothstep(.007, .035, goldDistance);
  const ivory = (1 - smoothstep(.0015, .0085, ivoryDistance)) * (.35 + .65 * smoothstep(-.2, .2, Math.sin(y * 8.4 + .4)));
  const role = ivory > .55 ? 'ivory' : gold > .55 ? 'gold' : Math.max(goldHalo, sageHalo) > .3 ? 'sage' : 'greens';
  const shade = role === 'greens' ? (ORDERED_SHADE[(gy % 4) * 4 + gx % 4] - 7.5) * .4 : 0;
  for (let channel = 0; channel < 3; channel++) {
    let color = a[channel] + (b[channel] - a[channel]) * mix;
    color += (SAGE[channel] - color) * Math.max(goldHalo, sageHalo);
    color += (GOLD[channel] - color) * gold;
    color += (IVORY[channel] - color) * ivory;
    const textured = role === 'greens' ? Math.round(color / 3) * 3 + shade : color;
    out[offset + channel] = Math.min(CAPS[channel], textured);
  }
  out[offset + 3] = 255;
  return role;
}

/** Normalised coordinates; the exporter and live Canvas use exactly the same field. */
export function tileAt(x: number, y: number, time: number, variant: MosaicVariant, gx: number, gy: number, composition = VARIANT_NUMBER[variant]) {
  const color = new Uint8ClampedArray(4);
  const role = writeTile(color, 0, x, y, time, composition, gx, gy);
  return { role, color: `rgb(${color[0]} ${color[1]} ${color[2]})`, alpha: color[3] / 255 };
}

export type MotifKind = 'star' | 'diamond' | 'pinwheel';
export interface Motif { x: number; y: number; size: number; kind: MotifKind; angle: number }
export function motifPath(kind: MotifKind): string {
  if (kind === 'diamond') return 'M0 -20 16 0 0 20 -16 0Z';
  if (kind === 'pinwheel') return 'M0 0 0 -20 15 -8ZM0 0 20 0 8 15ZM0 0 0 20 -15 8ZM0 0 -20 0 -8 -15Z';
  return Array.from({ length: 16 }, (_, i) => {
    const angle = -Math.PI / 2 + i * Math.PI / 8;
    const radius = i % 2 ? 10 : 20;
    return `${i ? 'L' : 'M'}${(Math.cos(angle) * radius).toFixed(3)} ${(Math.sin(angle) * radius).toFixed(3)}`;
  }).join(' ') + 'Z M0 -6 6 0 0 6 -6 0Z';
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
    geometry.dotted.map((d, i) => `<path ${dynamic ? 'class="mosaic-dotted"' : ''} d="${d}" stroke="${MOSAIC_COLORS.ivory}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-dasharray=".1 9" opacity=".6" style="animation-delay:${i * -4}s"/>`).join('') +
    geometry.solid.map((d) => `<path d="${d}" stroke="${MOSAIC_COLORS.ivory}" stroke-width="1.25" vector-effect="non-scaling-stroke" stroke-linecap="round" opacity=".7"/>`).join('') + '</g>' +
    geometry.motifs.map((motif, i) => `<g transform="translate(${motif.x} ${motif.y * yScale}) rotate(${motif.angle}) scale(${Math.max(.8, Math.min(motif.size, 1.05))})"><g ${dynamic ? 'class="mosaic-motif-size"' : 'transform="scale(1.45)" style="filter:drop-shadow(0 2px 2px #00140e55)"'}><g ${dynamic ? `class="mosaic-motif mosaic-motif-${motif.kind}" style="animation-delay:${i * -8}s"` : ''}><path d="${motifPath(motif.kind)}" fill="${MOSAIC_COLORS.ivory}" fill-rule="evenodd" opacity=".9" stroke="${MOSAIC_COLORS.surface}" stroke-width=".8"/><path d="M0 -17V17M-14 0H14M-10 -10 10 10M10 -10 -10 10" stroke="${MOSAIC_COLORS.gold}" opacity=".18" stroke-width=".8"/></g></g></g>`).join('') +
    [0, 1, 2, 3, 4, 5].map((i) => `<rect ${dynamic ? `class="mosaic-particle" style="animation-delay:${i * -3}s"` : ''} x="${90 + i * 126}" y="${(53 + i * 73 % 370) * yScale}" width="3" height="3" fill="${MOSAIC_COLORS.goldLight}" opacity=".6"/>`).join('') +
    '</svg>';
}
