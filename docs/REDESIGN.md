# NyayLink redesign foundation

Status: foundation, 14 November 2026. This document is the visual source of truth for all later redesign phases. It replaces AGENTS.md section 5's old dark-landing/light-app split. AGENTS.md section 6 remains binding. Work on `redesign`, created from the latest `main`; commit small, verified steps and push regularly. Stop this phase after the shared foundation and developer showcase, not full page-layout redesigns.

## 1. Scope and references

This is presentation-layer work. Preserve backend behaviour, API contracts, auth, routing destinations, data logic, caching, sessions, waking-up banners and existing tests. The only added route is the explicitly requested, development-only `/dev/design`; it must return 404 in production. Do not publish mockup data as real data. Do not merge or deploy this branch as part of the foundation phase.

Reference images supplied by the owner are saved unchanged:

| Reference | Original dimensions | Purpose |
| --- | --- | --- |
| [Landing](redesign/landing-reference.png) | 1463 × 1075 | Editorial headline, restrained navigation, generous ivory space, green action, paths artwork |
| [Legal guidance](redesign/ask-reference.png) | 1470 × 1070 | Sage citizen bubble, quiet composer, ivory side panel, flow artwork |
| [Advocate workspace](redesign/dashboard-reference.png) | 1477 × 1065 | Warm sidebar, monogram rows, serif numbers, contact lock, branch artwork |

The mockups define hierarchy, proportions and material, not literal sample users, files, enquiry counts, appointment dates or working legal guidance. Their images contain subtle raster texture: sampled background pixels range from #F0EBE0 to #F8F1E7, and light card samples from #FBF9F7 to #FEFDFD. The tokens below intentionally standardise these into flat, stable colours rather than reproducing image noise or third-party artwork.

## 2. Visual direction and composition

One warm light theme applies everywhere: landing, auth, directory, profiles, bookings, AI intake, account, advocate dashboard, admin and legal pages. No dark-theme mode or per-route dark override. Forest is a primary action/illustration colour, not a page background. The signature Mosaic is the main expressive element; surrounding UI stays quiet and useful.

Keep Latin headings left-aligned in application screens; the later landing hero may centre its two-line headline. Body lines target 55–75 characters. Use hairlines to group meaningful rows and a card only when it describes one task or information group. Use the mockups' spacious hierarchy rather than an equal-size grid of arbitrary cards. This foundation's showcase is a specimen book, clearly labelled as illustrative.

```text
1440: 64px gutter | introduction + signature artwork | 64px gutter
                 | palette + typography             |
                 | controls / rows / states          |
                 | motion + all Mosaic variants      |
375:  20px gutter | stacked, readable specimens      | 20px gutter
```

No glow blobs, sparkles, gradient orbs, emoji, glassmorphism, or photographs/AI images of people. Only monogram tiles represent people. Remove obsolete night-theme and unused tokens; retain existing semantic token names only where they still have real consumers. Do not retain a second legacy palette as a compatibility theme. Existing page layouts migrate in later phases; their shared colour/typography treatment must already use the light foundation.

## 3. Exact colour tokens

Colours are sRGB hex values, implemented once as RGB CSS channels and exposed through Tailwind names. Use tokens in components; avoid one-off hex literals outside the token/artwork source.

| Token / role | Value | Use |
| --- | --- | --- |
| `paper` / ivory | #F5F0E6 | All page backgrounds |
| `raised` / surface | #FBF8F2 | Cards, menus, dialogs, fields |
| `sunk` | #EEE8DD | Inset bands, disabled controls |
| `sunk-deep` | #E6DFD2 | Pressed inset state, skeleton base |
| `forest` | #0F3B2C | Primary actions, selected text, key icons |
| `forest-hover` | #0A3023 | Primary hover/pressed state |
| `sage` | #E2E7DC | Active navigation, monogram tiles, user bubbles |
| `sage-deep` | #CDD8C8 | Pressed sage surface |
| `ink` | #102D24 | Headings and primary text |
| `ink-soft` | #354C42 | Reading text |
| `muted` | #5E665F | Secondary text and metadata |
| `gold` | #B8893D | Decorative highlights and artwork only |
| `brass` / existing `bronze` role | #806027 | AA eyebrows, links, meaningful accent icons |
| `brass-hover` / `bronze-deep` | #6D501F | Accent hover and emphasis |
| `on-accent` | #FBF8F2 | Text/icons on forest or semantic fills |
| `line` | #D6CEC1 | Warm decorative card/row hairline |
| `line-soft` | #E4DDD1 | Subtle non-interactive dividers |
| `line-strong` | #BBB1A2 | Strong non-interactive grouping |
| `field` | #7C867B | Interactive boundaries: inputs, selects, toggles |
| `success` | #286344 | Success text/dots; pair with label/icon |
| `success-tint` | #E2EBDD | Success surface |
| `warning` | #855913 | Warning text/dots; pair with label/icon |
| `warning-tint` | #F2E6CC | Warning surface |
| `danger` | #A33F32 | Error text, destructive actions |
| `danger-deep` | #8C3027 | Destructive hover |
| `danger-tint` | #F4E2DC | Error surface |
| `focus` | #0F3B2C | 2px keyboard outline, 3px offset |

### Contrast and accessibility

WCAG AA is required: 4.5:1 normal text, 3:1 large text and meaningful non-text controls; focus remains visible. Computed contrast pairs against the exact flat values:

| Pair | Ratio |
| --- | ---: |
| Ink / ivory | 12.99:1 |
| Muted / ivory | 5.22:1 |
| Brass text / ivory | 5.11:1 |
| Surface text / forest fill | 11.78:1 |
| Forest / sage | 9.93:1 |
| Success / surface | 6.70:1 |
| Warning / surface | 5.77:1 |
| Danger / surface | 5.98:1 |
| Field border / surface | 3.57:1 |

The brighter mockup gold is only 2.77:1 against ivory: do not use it as small text, a meaningful control outline, or the sole indicator of status. Use brass for those roles. The warm card hairline is decorative; form boundaries use `field`. Show status words/icons as well as colour. Disabled states remain understandable and must not hide essential instructions. Touch targets are at least 44 × 44px, with 48px fields as the default. No horizontal overflow at 375px or 200% zoom. All interactive elements have keyboard, focus and screen-reader behaviour appropriate to their native element.

## 4. Typography

- Display/headings: self-hosted **Newsreader**, 500 / 600 / 700, optical sizing, tight Latin tracking. Use 600 for main headings and 500 for quiet section titles; 700 for the wordmark/hero emphasis.
- Interface/body: self-hosted **Geist**, 400 / 500 / 600. Keep existing mono data roles only where real identifiers require them.
- Hindi headings: **Noto Serif Devanagari**, 500 / 600 / 700. Hindi interface: **Noto Sans Devanagari**, 400 / 500 / 600. `preload: false`, Devanagari Unicode ranges, requested only when those glyphs are used. Do not preload Hindi faces on English pages. Locale-switch/session behaviour stays intact.
- Hindi removes Latin letter-spacing and uses taller line heights so matras/conjuncts are not clipped. Decorative Mosaic text is not essential content and has readable fallback text outside the canvas when needed.

| Role | Desktop / fluid size | Mobile minimum | Line height | Tracking |
| --- | --- | --- | --- | --- |
| Display | clamp(48px, 6.7vw, 96px) | 48px | 1.02 | -0.04em |
| H1 | clamp(36px, 4vw, 60px) | 36px | 1.08 | -0.035em |
| H2 | clamp(30px, 2.8vw, 42px) | 30px | 1.15 | -0.025em |
| H3 | 26px | 24px | 1.2 | -0.02em |
| Lead | 20px | 18px | 1.55 | -0.015em |
| Body | 16px | 16px | 1.6 | -0.01em |
| Small / rows | 15px | 15px | 1.5 | 0 |
| Caption | 13px | 13px | 1.5 | 0 |
| Eyebrow | 12px, 600 | 12px | 1.4 | 0.16em, uppercase Latin |
| Stat number | 56px, serif 500 | 44px | 1 | -0.035em |

Hindi heading line height: 1.35; Hindi body: 1.7; Hindi tracking: 0. UI labels use sentence case; eyebrows are the explicit gold/brass uppercase exception.

## 5. Spacing, radii, borders and elevation

4px base spacing scale: **4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96px**. Mobile page gutter 20px; desktop gutter clamp(24px, 4.45vw, 64px). Reading container 720px; standard content 1200px; wide canvas 1312px. Standard section gap clamp(48px, 7vw, 96px); compact gap 32px. Grid gap 24px desktop / 16px mobile. Future workspace sidebar 232px, top bar 80px; reflow below 1024px, never crush the main content.

- Controls: radius 12px, 48px height, 16–24px horizontal padding.
- Cards: radius 20px; compact panels 16px; dialogs 24px; monogram tile 14px; chips/pills 999px.
- Card padding: 24px desktop / 20px mobile. List rows: 16px block padding; 12–16px internal gaps. Monograms: 48 × 48px; compact 40px.
- Border: 1px solid warm hairline. Interactive boundary 1px `field`; visible focus 2px forest / 3px offset.
- Card shadow: `0 2px 12px rgba(15,59,44,.035), 0 1px 2px rgba(15,59,44,.025)`.
- Hover shadow: `0 8px 24px rgba(15,59,44,.07)`; lift at most 2px.
- Dialog shadow: `0 20px 60px rgba(15,59,44,.12)`.

## 6. Icons and identity

Lucide icons use 1.5px strokes, normally 20px in controls and 24px in standalone actions; a 16px icon may accompany caption text. Use explicit accessible names for icon-only controls and hide redundant icons from assistive technology.

Logo: an original gold/brass interlocking-rings mark plus the serif **NyayLink** wordmark, supplied as SVG and a reusable brand component. Minimum complete-logo width 136px; clear space at least one ring diameter; mark alone is allowed for favicon or genuinely constrained space. One light-theme identity asset replaces the old light/dark logo split. Do not use scales/sparkles as a substitute logo, and do not copy a third party's mark.

## 7. Signature artwork: `<Mosaic>`

One reusable original component, not three disconnected animations:

| Variant | Meaning / composition |
| --- | --- |
| `paths` | One question fans from one origin into three destinations: advocate / legal aid / police. Asymmetrical, open-ended paths. |
| `flow` | Diagonal bands for the legal-guidance view, with a quiet centre and a lattice focal shape. |
| `branch` | A branching node tree for the advocate workspace, with meaningful hierarchy rather than random networking. |

The calm artwork contract in section 16 supersedes the original shader and coarse tile treatment. Use the approved offline frame with subtle CSS shimmer and the animated SVG overlay; deep greens dominate, with thin soft irregular streaks. An original SVG overlay uses jali-inspired geometry: eight-point stars, lattice diamonds and pinwheels. The geometry rotates/pulses slowly; dotted paths draw themselves; a few gold particles drift. These are NyayLink's own paths, shapes, colours and compositions: do not trace the supplied raster artwork or copy Sarvam/another brand.

The original optional shader word experiment (disabled in the landing panel) cycled through: **न्याय → நீதி → ন্যায় → Justice**, holding about 1.5 seconds before dissolving. Form the word in the tiles rather than placing ordinary text above unrelated animation. Optional `volume` (0–1) can gently affect the flow; it must not request a microphone or alter recording/data logic.

### Progressive rendering and performance contract

1. A static pre-rendered image is present from the initial HTML, with fixed aspect ratio to avoid layout shift. Three matching variant frames are included locally.
2. After main content, lazily load the dynamic renderer only when artwork approaches the viewport and the browser is idle. Main text/controls never wait for WebGL.
3. Prefer a small single-pass WebGL shader; use Canvas 2D when WebGL is unavailable or context is lost. If both are unavailable, retain the static image.
4. Cap device pixel ratio at **1.5** and the working surface/grid size. No React state updates per animation frame. Keep per-frame work **≤2ms** on the measured capable-device path; adapt quality or freeze if the budget is persistently exceeded. Report measured CPU/GPU limits honestly rather than claiming a universal hardware guarantee.
5. Pause requestAnimationFrame, shader time, SVG animations and word cycling when off-screen or the tab is hidden; clean up observers, events, GPU buffers/textures/programs and animation handles on unmount.
6. `hardwareConcurrency ≤4`, `deviceMemory ≤4` where available, Save-Data, or `prefers-reduced-motion: reduce` means **one static frame**, not a slower infinite animation. Never initialise WebGL or the 2D animation loop in this mode. Provide a developer control to inspect static/Canvas fallback states without weakening these automatic safeguards.
7. All decorative canvases/SVGs are hidden from screen readers; their meaning is conveyed by nearby real text. No flashing or strobing; opacity changes remain subtle.

## 8. Motion system

Use **motion** (`motion/react`, the Framer Motion family) for UI. Use **GSAP + ScrollTrigger + Lenis only for the landing page**: expose a route-scoped lifecycle helper for later landing work, not a global scroll hijack. The foundation's `/dev/design` shows UI presets and describes landing integration without importing landing-only libraries into application routes.

Shared presets and limits:

| Preset | Contract |
| --- | --- |
| Fade-up | 12px → 0, 400ms, opacity 0.5 → 1; content readable before enhancement |
| Stagger | 60ms between children, max total delay 360ms |
| Headline lines | 16px → 0 and opacity, 480ms/line, 80ms stagger; preserve accessible full heading |
| Count-up | 650ms, locale-aware numbers; assistive text uses final value |
| Draw-path | pathLength 0 → 1, 600ms; no looping |
| Magnetic button | fine pointer/desktop only, ≤4px translation, 160ms return; no moving focus target |
| Shared card→page | opt-in shared layout id, 280ms; keep URL and navigation semantics unchanged |
| Skeleton shimmer | 1600ms gentle sweep; fixed dimensions and loading label; static under reduced motion |
| Card hover/tap illustration | original duotone forest/brass SVG, one response ≤600ms; no endless loop |

Global standard ease: cubic-bezier(.22,1,.36,1). Fast 120ms; standard 200ms; reveal 400ms. Only transform/opacity and small SVG stroke effects animate; avoid layout thrash. Reduced motion removes translation, magnetic attraction, count animation, drawing and shimmering; show completed/rest states immediately. Keyboard and touch interactions must not depend on hover or animation. Do not animate privacy-sensitive content into view before access checks permit it.

## 9. Shared component inventory

All components use native semantics, tokens and bilingual labels. Controlled values/callbacks connect to existing application logic in later phases; the foundation must not add network calls or mock backend state.

- Button: primary forest fill, secondary forest outline, ghost, link-with-arrow; retain existing size/loading/disabled support and danger action. Native button type defaults to button. Real navigation remains a link.
- Chip and segmented tabs: visible selected/pressed state. Tabs support arrow/Home/End keys, roving tabindex and associated panels; filter chips use `aria-pressed`.
- Card and stat strip: meaningful heading, optional action; large serif number plus label, with hairline dividers. Dynamic real numbers come from existing data, never reference-image counts.
- List row: sage monogram tile, title, factual metadata and optional action. No photos or sample data outside explicitly illustrative developer specimens.
- Contact-hidden lock badge: show **Contact hidden** until the actual accepted-lead state allows identity; the badge itself does not change access permissions.
- File row: PDF/document icon, name, size and **Open ↗** action. Opening still uses the current authorised download/data path when adopted.
- Timeline row: time | dot | title + metadata, with accessible status words and time semantics.
- Toggle, checkbox list, select, text input, textarea, search bar: explicit labels, errors/descriptions, disabled states and adequate focus/target size. Toggle uses `role=switch`/`aria-checked`.
- Breadcrumb: labelled nav with current-page semantics. Notification bell: descriptive count and genuine button action. Toast: polite live status, dismiss control, no accidental focus capture.
- Skeletons and empty states: stable layout, readable status, a useful next action; no fabricated successful fetches.
- Hover illustrations: small original folder, document, balance/branch or path geometry in forest/brass; single ≤600ms interaction, completed static shape under reduced motion.

## 10. Legal, privacy, language and data invariants

Every phase preserves AGENTS.md section 6:

- Badge wording **Enrollment verified** only (with the corresponding Hindi translation); never imply Bar Council endorsement.
- Fees labelled **Indicative**, with the existing agreement note.
- No sponsored/featured/paid ranking, paid visibility, promotional win rates or testimonials. Always show why an advocate matched.
- Citizen identity/contact stays hidden until the advocate actually accepts. A visual change must never reveal restricted information.
- Immediate danger directs to **112**; free legal aid to **NALSA 15100 / District Legal Services Authority**.
- Required disclaimer: **General information, not legal advice. NyayLink does not endorse any advocate.** Supply corresponding Hindi wording.
- Every new user-visible string, accessible label, empty state, notification, error, helper and developer specimen has EN + HI. Proper brand names/file extensions may remain literal. Do not split Devanagari shaping with letter-by-letter markup.
- Preserve all API calls, caching policies, session logic, consent defaults, waking-up banners and tests. No backend edits or auth/route/data changes.
- Keep secrets out of source, logs, screenshots, recordings and commits. The developer page uses clearly marked local illustrative props, not live citizen/advocate data.

## 11. Dependencies and implementation map

The owner authorises **motion, gsap, lenis, lucide-react and fonts**. Existing libraries remain available. Ask before any additional package. Use native WebGL/Canvas, not an unapproved graphics framework; use existing Sharp for procedural static asset export if needed. Replace old `framer-motion` imports with `motion/react` when the package is adopted so two UI animation runtimes are not deliberately maintained.

Shared implementation files:

- `src/app/globals.css`, `tailwind.config.ts`: one token system.
- `src/app/layout.tsx`: self-hosted Newsreader / Geist / conditional-use Devanagari fonts.
- `src/components/brand/Logo.tsx`, `public/logo.svg`: shared light-theme identity.
- `src/components/design/`: reusable specimen-ready components; existing primitive recipes adopt the same foundation.
- `src/components/mosaic/`, `public/mosaic/`: dynamic signature and static fallbacks.
- `src/lib/motion/`, `src/components/motion/`: UI presets and isolated landing lifecycle.
- `src/app/dev/design/`: development-only showcase, with no auth/API/data logic changes.

## 12. Validation and phase completion

**Before every commit**: `npx tsc --noEmit`, `npm run lint` (zero errors), `npm run build`, `bash scripts/check-no-internal-urls.sh`, and `git diff --check`. Run existing AI stream/timezone/cache tests when shared UI/bundling changes could affect them. Do not modify backend tests or run any test against Neon for this presentation task.

Verify the developer page at **375px and 1440px**: no overflow, usable controls, visible focus, EN + HI coverage, all three Mosaic variants, static low-resource/reduced-motion paths, Canvas fallback, and developer-only production gating. Measure rendering work on the actual test machine and record the context of the result; do not claim unmeasured GPU timing as proof.

Deliver a concise summary, screenshots at both widths, and a short recording of the real Mosaic animation. Keep the main branch untouched. Later page redesigns follow this document rather than reinterpreting the original mockups independently.

## 13. Completed foundation

The shared foundation is implemented. Use `src/components/design` for the component exports, `src/components/motion` for UI presets, and `useLandingMotion` only in a landing client boundary. `Mosaic` accepts `variant` (`paths`, `flow`, `branch`), optional `volume` (0–1), `className`, and an inspection `renderer` (`auto`, `canvas`, `static`); inspection never bypasses resource or reduced-motion safeguards. Reproduce its original static frames with `node scripts/render-mosaic-static.mjs`.

Run `npm run dev` and open `/dev/design` to review the complete bilingual foundation. The route returns 404 in production. [Verification and review media](redesign/VALIDATION.md) record the measured limits and browser checks. This phase is complete at the shared foundation; application layout redesigns are subsequent work.

## 14. Landing page and public navigation phase

The owner has authorised the landing page and public navigation phase after the foundation. The warm theme and all earlier legal/privacy rules remain binding. `/` now follows the landing reference: compact sticky public navigation, centred editorial hero, three-tab journey with original morphing paths artwork, public topic links, a desktop-pinned three-step story, software-only advocate section, explicit privacy/retention explanations, native FAQ and final action. Mobile uses a full-height native navigation dialog, an Ask shortcut, and a static complete story instead of a long pinned interaction.

The question box reuses the existing voice/transcript review path. Typed questions cross client navigation in one bounded, expiring memory slot and are cleared when consumed; they are never put into the URL or browser storage. Existing `?q=` links remain compatible. Public `?topic=` ids open editable bilingual starters. No question is submitted to chat until the visitor reviews it and chooses Send. Backend, AI providers, auth, consent, caching and session contracts are unchanged.

`Mosaic` supports optional `scene={0|1|2}` for distinct tab scenes in a stable panel, with immediate selection under static safeguards. The default renderer is now the approved offline field with ambient SVG motion. Explicit developer inspection can still select the older Canvas/WebGL renderer. The first frame now uses the responsive 2× local WebP artwork described in section 16; the superseded inline SVG generator has been removed. Its engine still loads lazily and retains all pause, DPR, frame-budget and static policies.

The display font keeps Newsreader 500/600/700 with a compact shared weight font file, omitting the optional optical-size download. Hero line reveals are CSS-only; Motion hover art loads only when its tab is opened. GSAP/Lenis are isolated to capable desktop landing enhancement. The AI-generated court assets and unused former hero components have been removed. No project dependencies were added for this phase; Lighthouse runs from a temporary CLI cache solely for verification.

Measured performance, interaction coverage, screenshots and the recording are recorded in [landing verification](redesign/LANDING_VALIDATION.md). The requested targets are Lighthouse mobile performance ≥85, accessibility ≥95, simulated-4G LCP <2.5s, and zero initial layout shift; report actual production-build measurements rather than promising worldwide network performance.

## 15. Landing visual refinement

The owner's visual correction supersedes the earlier landing display size and artwork tile defaults: headline `clamp(44px, 5.2vw, 76px)`, line height 1; compact gaps; panel heading 34–40px; three-row question box; shared keyboard-accessible `SelectChip` language control. The Mosaic must be visible on the first screen at 1280×800 and 1440×900, with a separate stacked 375px layout.

The earlier 9px shader treatment is superseded by section 16. The panel remains in a solid edge-to-edge frame with only slight dissolution on the right edge. Five greens, directional warped gold/ivory ribbons, larger constant-size jaali geometry, non-scaling 1.8px paths and soft motif shadows replace the earlier coarse speckled field. Landing explicitly disables the word reveal; other placements may retain it. The original PNG and inline vector fallbacks are regenerated from the same field. Canvas uses one ImageData update rather than per-tile drawing allocations.

The story uses a reserved three-viewport desktop track with one sticky frame: animated waveform, explicitly illustrative highlighted transcript, then lit paths to labelled advocate / NALSA15100 / police112 destinations. Mobile and reduced-motion show all scenes in a normal static stack. Visual comparisons and verification are in `polish-review/` and `POLISH_VALIDATION.md`.


## 16. Calm mosaic correction and client navigation

The owner explicitly prioritises artwork quality over the shader. The landing uses an original offline-rendered frame at 2× resolution, with subtle CSS shimmer and a delicate animated SVG overlay. Do not restore thick periodic stripes or high-contrast random tiles. Sample colours from the supplied references, without copying their pixels or compositions. Desktop tiles are 7 CSS px; mobile tiles are 6 CSS px. Use 2–3 irregular curving narrow streams (about 6–10% of panel width), sage edges, muted gold only in one stream core, and sparse ivory. Neighbouring colours blend through soft ramps and ordered dithering. The base field must measure at least 75% deep/mid greens, at most 12% sage, 8% muted gold and 5% ivory. Cap every channel at the corresponding channel of #E8E0CC; never use white. The static base changes no tile shades, satisfying the maximum 3% per-second tile-change limit; its CSS shimmer must remain barely perceptible. It does not claim live stream drift.

Overlay: 1.25px solid paths at 70% opacity, dotted paths at 60%, 32–44px jaali geometry in 90% ivory with a soft shadow, and at most six tiny gold particles. Pause all motion outside the viewport or in a hidden tab. Reduced motion, Save-Data and low-resource devices retain one completely static frame. Remove the landing script-word reveal. Keep tab scenes distinct and main content independent of artwork loading.

Client navigation: Ask NyayLink, Find an advocate, My cases, Documents; then Help and Settings. Help links to the existing public FAQ; Settings links to account details. Client accounts do not present calendar management or Add an appointment controls. Advocate calendar presentation remains available. The account greeting uses the signed-in session name, falls back to “Welcome” for an empty or placeholder name, and never uses a brand placeholder as the greeting name. No auth or API contracts change.

See [calm artwork verification](redesign/CALM_VALIDATION.md) for equal-size reference crops at 1440px and 375px, measured colour balance, motion verification and the account/hydration checks.
