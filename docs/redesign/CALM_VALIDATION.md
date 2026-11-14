# Calm mosaic and client corrections

Preview: `http://127.0.0.1:3001`, branch `redesign`.

The owner approved an offline WebP field with subtle CSS shimmer and animated SVG when shader quality did not meet the reference. This pass uses that fallback. The base field is original generated artwork; reference images supply palette samples only. The base is stationary, so it changes zero tile shades per second; there is no claim of live 20–30 second stream drift.

## Visual verification

Playwright uses Chrome at 1440×900 and 375×900. Each comparison crops the supplied landing artwork (x52, y597, 543×283), resizes it to the exact rendered panel dimensions and places it beside the actual browser screenshot. These compare artwork at the same size, rather than comparing two differently scaled full pages. The mobile mockup crop is an adaptation of the desktop reference; the owner did not supply a separate mobile mockup.

Only health and signed-out session requests are stubbed for landing screenshots to avoid the unrelated local API origin restriction. The waking-up banner code and backend configuration are unchanged. No citizen records or real account data are in these screenshots.

Final lossless WebP measurement ([raw calibration](calm-review/mosaic-calibration.json)) uses every decoded pixel, assigned to its nearest sampled palette colour. Across all six desktop/mobile variant fields: greens 93.98–94.20%, sage below 1.2%, gold below 4.6%, ivory below 0.6%. Maximum RGB is [232, 224, 204] (#E8E0CC). Base tiles change 0% per second. The 4×4 ordered texture varies green channels by at most three steps, and the narrow 28-second shimmer mask stays at 2% opacity. All six fields pass the owner's colour-share limits.

Palette sampled from the reference: deep #082018, shadow #102820, forest #183828, green #204030, moss #405848, sage #8A9475, muted gold #A1864F (highlight #AC9159), ivory #E8E0CC. The generator uses original curved ribbons rather than copied reference pixels. Fields are 1100×692 desktop / 666×440 mobile, approximately 2× the reviewed panels. Desktop grid 79×50 gives roughly 7px tiles; mobile 56×37 gives roughly 6px tiles.

Playwright confirms normal-device SVG animations run, pause off-screen and when the document is hidden, and remain paused under low CPU / Save-Data. Reduced motion has animation-name `none`; its overlay remains visible. Screenshots: [1440 comparison](calm-review/comparison-1440.png), [375 comparison](calm-review/comparison-375.png). [Recording](calm-review/mosaic.mp4) captures actual browser-rendered motion over ten seconds. The result is deliberately calmer than the original reference and keeps NyayLink's own geometry; it is not a pixel copy.

## Account and dev issue

Playwright fixtures verify:

- Signed-in `Aditi Sharma` produces `Welcome, Aditi` even when the profile contains the legacy brand placeholder.
- Empty and placeholder session names produce `Welcome`.
- Client navigation is Ask NyayLink / Find an advocate / My cases / Documents, followed by Help / Settings.
- Client account has no calendar links or Add an appointment control. Advocate navigation is preserved.
- Help links to the existing FAQ. Settings anchors the existing account-details card.
- Fresh account and landing page loads have no page errors.

The Next.js issue was a React hydration mismatch: `Math.sin` produced an insignificant server/browser decimal difference in a waveform path (`15.26080589739307` versus `15.260805897393068`). SVG coordinates now use three decimal places. The overlay was not hidden or disabled to mask this issue.

## Checks

Passed: TypeScript, ESLint (zero errors, 38 existing warnings), production webpack build, internal-URL check, whitespace check, foundation policy/contrast checks, landing draft handoff tests and cache-safety tests. Secrets remain ignored and are excluded from commits.
