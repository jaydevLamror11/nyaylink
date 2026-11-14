# Landing page verification — 14 November 2026

Implemented on `redesign`, following the landing reference and [design system](../REDESIGN.md). This phase covers `/`, shared public navigation/footer, and the small frontend handoff needed to prefill the existing `/ask` review screen. Full intake and dashboard layout redesigns remain later phases.

## Behaviour and privacy

- Public navigation includes the requested three destinations, language controls and outlined/filled account actions. Existing session roles still choose the correct signed-in destination. The mobile menu is a full-height native modal with inert background, Escape dismissal, scroll locking and focus restoration.
- The three journey tabs support arrows/Home/End and retain the typed question. The original paths artwork morphs its composition over 600ms without replacing its renderer or changing its aspect ratio.
- A question reaches `/ask?lang=…` in temporary tab memory, never in a URL or browser storage. Review remains mandatory; no chat request is sent by the landing form. The draft is capped at 4,000 characters, expires after ten minutes, and is cleared when consumed. A late consumer cannot discard a newer draft.
- Topic links use public ids and open editable EN/HI starters. Topic initialisation does not overwrite edits when the interface language changes. Existing `?q=` links and saved-conversation flows remain compatible.
- The microphone opens the existing voice component and its provider/privacy notice. Recording still requires a separate explicit tap. The browser validation opened this flow without recording or transmitting audio.
- The desktop story pins its illustration and advances speak → understood → routed. Mobile and reduced-motion modes show the complete static route diagram and readable steps. The static policies, frame budget, hidden/off-screen pause hooks and DPR cap remain intact.
- Required notices, indicative fees, matching reasons, contact boundaries, neutral/software-only directory language, 112, NALSA 15100 and DLSA are included. No mockup activity is presented as live data.
- Backend, API/provider contracts, auth/session/cache logic and waking-up banners are unchanged. No database tests or Neon access were required. Local secret files remain ignored and untracked.

## Required checks

Passed before implementation commits: `npx tsc --noEmit`, `npm run lint` (zero errors; the existing 38 warnings remain), `npm run build -- --webpack`, `bash scripts/check-no-internal-urls.sh`, and `git diff --check`. Webpack is used because the local sandbox blocks Turbopack's worker socket, as in the foundation phase.

Existing `npm run test:ai`, `npm run test:tz` (UTC, New York, Auckland and Kolkata), and `npm run test:cache` pass. `node test/landing-draft.mjs` covers blank/length limits, expiry, consumption/replacement races and bilingual topics; `node test/design-foundation.mjs` covers shipped contrast and resource fallback boundaries. No project dependencies were added.

Browser checks use the actual production build at `http://localhost:3000`, matching the existing backend CORS origin. Verified the typed handoff in both development and production, Hindi topic prefill, three tab states and arrow focus, the voice entry dialog, EN/HI mobile layout without horizontal overflow, menu dismissal/return focus, and desktop compact navigation and story states. Native FAQ details remain keyboard-operable. Screenshots use only empty inputs and public interface text.

## Mobile performance

Lighthouse 13.6.0, production build, fresh browser profiles, default mobile simulation: 412 × 823 CSS pixels, DPR 1.75, 4× CPU slowdown, 150ms RTT and 1,638.4 Kbps simulated throughput. No mocks, disabled features, reduced-motion overrides or special audit-only code paths are used.

| Cold-browser run | Performance | Accessibility | LCP | CLS | TBT |
| --- | ---: | ---: | ---: | ---: | ---: |
| Vector first frame 1 | 98 | 100 | 1.212s | 0 | 161ms |
| Vector first frame 2 | 98 | 100 | 1.208s | 0 | 180ms |

Both meet the requested ≥85 performance, ≥95 accessibility, <2.5s LCP and zero initial layout shift. These are local simulated-network lab results, not a guarantee for every real network/device. Full original JSON reports and their HTML presentations are included below (blank-line whitespace in HTML is normalised for the repository checks). The development server is restored after the production audit.

The initial bitmap/shader implementation failed the performance target. The final delivery avoids mobile GPU startup, removes unused initial animation downloads, uses the compact Newsreader weight font, and embeds an original static vector frame in the initial HTML. The renderer still enhances it lazily; this eliminates the bitmap paint/decode race and its network request rather than merely postponing the artwork.

## Review artifacts

- [1440px screenshot](landing-review/landing-1440.jpg) · [complete desktop page](landing-review/landing-1440-full.jpg)
- [375px screenshot](landing-review/landing-375.jpg) · [complete mobile page](landing-review/landing-375-full.jpg)
- [375px Hindi](landing-review/landing-375-hi.jpg) · [full-height mobile menu](landing-review/mobile-menu-375.jpg)
- [Short landing recording](landing-review/landing-tour.mp4): the real browser, journey tabs, scene morphs and desktop story; no synthetic animation render.
- [Lighthouse run 1](landing-review/lighthouse-mobile-1.html) · [JSON](landing-review/lighthouse-mobile-1.json)
- [Lighthouse run 2](landing-review/lighthouse-mobile-2.html) · [JSON](landing-review/lighthouse-mobile-2.json)
