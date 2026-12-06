# Third-party notices

This inventory covers the direct manifests, available package notices, assets and provenance visible in the review baseline (Git commit `8be616a`). Each third-party item retains its original terms. Keep upstream copyright, license, attribution and NOTICE files with copies where required. This inventory does not establish the contents of any deployed artifact.

## Frontend packages

Evidence comes from [package.json](package.json), [package-lock.json](package-lock.json), and installed package license files or release metadata. Use the resolved versions and original notices for the artifact being distributed.

| License | Packages and attribution |
|---|---|
| MIT | Next.js, React, React DOM, Framer Motion, Zod. Build and development packages include the Next bundle analyzer, Next ESLint config, Node and React type definitions, Autoprefixer, ESLint, PostCSS and Tailwind CSS. Preserve each package’s copyright and permission notice. |
| ISC and MIT | Lucide React uses ISC for Lucide artwork and MIT for Feather-derived icons. Both copyright and permission notices apply as specified in the package’s LICENSE. The complete installed notice appears below. |
| Apache-2.0 | Sharp and TypeScript. Include the license and retain applicable copyright, attribution and NOTICE material when redistributing. |
| GPL-2.0 (package label) | Potrace is a development dependency. Its installed LICENSE is GPL version 2. Check the exact package terms and whether any distribution includes it before redistributing it. |
| LGPL-3.0-or-later | Sharp’s optional platform-specific `@img/sharp-libvips-*` packages carry this label in the lockfile. Review the selected native binary and its bundled library notices, and applicable source and relinking obligations if redistributing it. |

## Backend packages

[requirements.txt](backend/requirements.txt) uses minimum versions. These licenses reflect the locally installed distributions reviewed. Recheck them, including extras and native components, against the resolved deployment or redistribution environment.

| License | Packages |
|---|---|
| MIT | FastAPI, Pydantic, pydantic-settings, SQLAlchemy, Alembic, argon2-cffi, PyJWT, pytest. |
| BSD-3-Clause | Uvicorn, HTTPX. |
| Apache-2.0 | asyncpg, Boto3, python-multipart, pytest-asyncio. Check AWS package notices, including Botocore when included. |
| Apache-2.0 OR BSD-3-Clause | cryptography. Retain the upstream notices and check the wheel’s native dependencies separately. |
| Unlicense | email-validator. Preserve its upstream license file with redistributed copies. |

No separately labeled vendored source directory or prior root license was found in the tracked tree. Generated browser bundles, native packages, and installed transitive libraries may include additional notices. Before distributing an artifact, inventory its actual contents and carry forward the notice files and applicable terms, including Next.js compiled dependencies, Sharp native libraries and Python wheel contents.

## Fonts bundled at build time

[src/app/layout.tsx](src/app/layout.tsx) uses `next/font/google`. These font families are under SIL Open Font License 1.1 according to their upstream notices. Preserve the copyright and full OFL text with distributed copies as required. Review reserved names before distributing modified fonts.

| Family | Upstream copyright and full license |
|---|---|
| Newsreader | Copyright 2020 The Newsreader Project Authors. [OFL](https://github.com/google/fonts/blob/main/ofl/newsreader/OFL.txt) |
| Public Sans | Copyright 2015 The Public Sans Project Authors. [OFL](https://github.com/google/fonts/blob/main/ofl/publicsans/OFL.txt) |
| IBM Plex Mono | Copyright © 2017 IBM Corp. Reserved Font Name “Plex”. [OFL](https://github.com/google/fonts/blob/main/ofl/ibmplexmono/OFL.txt) |
| Noto Sans Devanagari | Copyright 2022 The Noto Project Authors. [OFL](https://github.com/google/fonts/blob/main/ofl/notosansdevanagari/OFL.txt) |
| Noto Serif Devanagari | Copyright 2022 The Noto Project Authors. [OFL](https://github.com/google/fonts/blob/main/ofl/notoserifdevanagari/OFL.txt) |

## Project authorship

Rushan Advani developed NyayLink’s source code with AI assistance. The copyright notice applies only to material for which Rushan holds the relevant rights. The project team is Rushan Advani, Anshul Pandey, and Sahaj Choukhani. Team membership is recorded separately from code authorship.

## Assets and permissions still to verify

| Material | Status |
|---|---|
| Court hero imagery | `public/hero/court-bg.jpg`, `court-soft.jpg` and `dome-cutout.png` have no verified source license or attribution in the reviewed history. Confirm the underlying image rights and permission for any derivatives. |
| Auth image and design reference | Confirm provenance, permitted use and required credit for `public/auth-corridor.jpg` and `public/reference.png`. Presence in Git does not establish redistribution rights. |
| Branding and marks | `public/logo.svg`, `public/logo-dark.svg`, `public/favicon.svg` and other NyayLink brand assets are excluded from the project’s MIT grant. Confirm the designer and any incorporated artwork. The Google sign-in integration uses Google Identity Services. Google branding remains subject to Google’s rules. |
| Imported roster and portraits | Excluded from the project’s MIT grant. Confirm source authorization, rights in photos and scans, consent or another basis for handling personal data, and the permitted audience. User-uploaded documents and other personal data are likewise excluded. |
| Outside material | Confirm separate permissions and terms for imported templates, copied code, or other outside material, including any third-party material reproduced in AI output. Review the applicable AI tool terms and preserve any required third-party notices. Claude co-author trailers appear in other local history. |

## Hosted services

Vercel (web hosting), Render (API hosting), Neon (database and object storage), Upstash (Redis), Google Identity Services (sign-in), Groq and Sarvam (AI and speech APIs), Backblaze B2 (backups), and GitHub Actions (automation) are external services. Their service terms apply separately from bundled software licenses.

## Lucide React 1.70.0 upstream notice

The following is from the installed package’s LICENSE and includes the Feather attribution.

```text
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The following Lucide icons are derived from the Feather project:

airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

The MIT License (MIT) (for the icons listed above)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

```
