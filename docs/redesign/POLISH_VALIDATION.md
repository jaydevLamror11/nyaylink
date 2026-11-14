# Landing visual refinement

Verified using Playwright with installed Chrome, on port **3001**, at 1280×800, 1440×900 and 375×900. Side-by-side images pair each desktop screenshot with the landing reference scaled to the same width. The compact headline intentionally follows the owner's revised 76px maximum rather than the larger raster reference.

Visual tests isolate only API health and signed-out session responses to avoid the local port-3001 CORS/waking banner obscuring the design. They do not fabricate advocate, case or booking data, and no application API/session logic is modified. The separate service on port3000 is left alone. Playwright is installed in a temporary tooling directory; no application dependency is added.

Custom language chip arrow selection, Enter confirmation and Escape dismissal were checked. The landing keeps its existing private question handoff and voice entry. The word reveal is disabled in this panel. The recording and two artwork captures demonstrate changing frames with the renderer active; timing attributes are saved alongside them. The story has labelled destinations and separate speech, illustrative transcript and routing scenes.

Required checks: TypeScript, lint (zero errors), production Webpack build, internal-URL and whitespace checks. Existing contrast/resource-policy and landing-draft checks remain applicable. Secret files remain ignored; no backend or auth contracts are changed.

Review files: `1280.png`, `1440.png`, `375.png`, `compare-1280.png`, `compare-1440.png`, `mosaic.mp4`, and `motion-check.json` in [polish-review](polish-review/).

Measured first-screen artwork: at1280×800, Mosaic begins at y503 (about297px visible); at1440×900 it begins at y520 and its entire346px height is visible. At375px the artwork is333×220 above the question box, with document width375 and no horizontal overflow. The normal desktop renderer stayed active in WebGL at62×39 tiles; captures eight seconds apart changed73.58% of colour channels by more than5 levels. The word-reveal strength stayed zero. The ten-second video is encoded from real Playwright screenshots at5fps, not a synthetic animation render. Story captures verify active phases0,1,2.
