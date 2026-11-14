import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { staticReason } from '../src/components/mosaic/policy.ts';

// Resource signals veto animation independently; unsupported memory hints do not disable capable browsers.
const capable = { reducedMotion: false, hardwareConcurrency: 8, deviceMemory: 8, saveData: false };
assert.equal(staticReason(capable), null);
for (const [signal, value, expected] of [
  ['reducedMotion', true, 'reduced-motion'], ['saveData', true, 'save-data'],
  ['hardwareConcurrency', 4, 'low-cpu'], ['hardwareConcurrency', 2, 'low-cpu'],
  ['deviceMemory', 4, 'low-memory'], ['deviceMemory', 2, 'low-memory'],
]) assert.equal(staticReason({ ...capable, [signal]: value }), expected);
assert.equal(staticReason({ reducedMotion: false, hardwareConcurrency: 5 }), null);
assert.equal(staticReason({ ...capable, deviceMemory: undefined }), null);
assert.equal(staticReason({ ...capable, reducedMotion: true, saveData: true }), 'reduced-motion');

// Test the actual shipped token channels against WCAG luminance, rather than a duplicated hex palette.
const css = readFileSync(new URL('../src/app/globals.css', import.meta.url), 'utf8');
const tokens = Object.fromEntries([...css.matchAll(/--c-([\w-]+):\s*(\d+) (\d+) (\d+);/g)].map(([, name, ...rgb]) => [name, rgb.map(Number)]));
const luminance = rgb => rgb.map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
const ratio = (a, b) => { const [hi, lo] = [luminance(tokens[a]), luminance(tokens[b])].sort((x, y) => y - x); return (hi + .05) / (lo + .05); };
for (const background of ['paper', 'raised', 'sage']) {
  for (const text of ['ink', 'ink-soft', 'muted', 'forest', 'bronze', 'danger', 'warning', 'success']) {
    assert.ok(ratio(text, background) >= 4.5, `${text} on ${background} must meet AA for normal text`);
  }
}
for (const fill of ['forest', 'forest-hover', 'danger', 'danger-deep']) assert.ok(ratio('on-accent', fill) >= 4.5, `button label on ${fill}`);
for (const surface of ['paper', 'raised']) assert.ok(ratio('field', surface) >= 3, `interactive boundary on ${surface}`);
assert.ok(ratio('gold', 'paper') < 3, 'Decorative gold must not become the readable brass text token');
console.log('Design foundation: resource-policy boundaries and shipped AA text/control contrast passed.');
