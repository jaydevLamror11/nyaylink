# Foundation verification — 14 November 2026

The foundation stops at shared presentation and `/dev/design`. Full landing, intake and dashboard layouts remain later phases. Mockup references and canonical values are in [REDESIGN.md](../REDESIGN.md).

## Build and regression checks

- TypeScript: `npx tsc --noEmit`.
- Lint: zero errors; 38 existing warnings remain, primarily React hook advisories in existing application code.
- Production build: `npm run build -- --webpack` passes. The local sandbox prevents Turbopack's PostCSS worker socket from binding, so verification uses Next.js's supported Webpack production build. No application configuration is changed for this workaround.
- `bash scripts/check-no-internal-urls.sh` and `git diff --check` pass.
- Existing `npm run test:ai`, `npm run test:tz` (four timezones) and `npm run test:cache` pass.
- `node test/design-foundation.mjs` checks actual shipped token contrast for normal text (4.5:1), interactive boundaries (3:1), and the independent reduced-motion, Save-Data, CPU/memory fallback boundaries.
- HTTP verification: development port 3000 returns 200 for `/dev/design`; the built production server on spare port 3001 returns 404 and contains no specimen content.
- No backend, API, auth or data-contract changes; no database tests or Neon access for this phase. Both local secret files remain ignored and untracked.

## Browser verification

Tested the local development page in the desktop app's Chromium browser at 1440 × 1000 and 375 × 900, in English and Hindi. Both languages have no horizontal overflow at 375px; English also has none at 1440px. Checked tab arrow-key selection/roving focus, switch and checkbox updates, labelled fields, loading/disabled states, and the shared-detail dialog's Tab trap, Escape dismissal and return focus. Developer specimens use local illustrative props and never read or save citizen records.

All three Mosaic variants were inspected in WebGL, forced Canvas 2D and static modes. Static inspection reports `requested-static`, stops the renderer and retains one image. Scrolling off-screen reports `off-screen` and inactive. Resource/reduced-motion policy tests cover all vetoes without overriding browser settings. The hidden-tab lifecycle is implemented, but this browser keeps background test documents visible, so no hidden-tab runtime result is claimed. No physical low-end-device benchmark is claimed.

## Measured Mosaic limits

Timing is exposed in `data-mosaic-*` attributes, uses a rolling 90-frame window after warm-up, and samples the actual renderer. At the 1440px gallery's 31 × 19 / 31 × 25 WebGL tile grids, observed CPU p95 was approximately 0.0–0.1ms (browser timer precision applies), with observed asynchronous GPU timings of 0.032–1.513ms. The 23 × 14 / 23 × 19 Canvas grids observed approximately 1.0–1.1ms mean and 1.6–2.0ms p95. These are per-renderer draw measurements on this machine, not an end-to-end compositing or universal hardware guarantee.

Rendering is capped at 30fps and DPR 1.5. Persistent >2ms samples lower tile detail, then freeze to the included static frame. CPU≤4, memory≤4 where available, Save-Data or reduced motion prevent animation initialisation altogether. SVGs pause with the artwork. The four script words are rasterised into tile masks, hold 1.5 seconds, then dissolve.

## Review media

- [1440px desktop viewport](review/design-1440.jpg) · [complete desktop gallery](review/design-1440-full.jpg)
- [375px mobile viewport](review/design-375.jpg) · [complete mobile gallery](review/design-375-full.jpg)
- [375px Hindi viewport](review/design-375-hi.jpg)
- [32-second Mosaic recording](review/mosaic-demo.mp4), captured from the real browser at 6fps and encoded as H.264. Covers paths/flow/branch and the four-script cycle; it is not a synthetic animation render.
