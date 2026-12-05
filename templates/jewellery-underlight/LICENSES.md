# Licences — Underlight

Checked as each item was added (DARK.md §2). Everything is vendored into
this folder; the pages load nothing from a CDN. Terms read on 2026-12-06.

## Libraries, served in the page

| Item | Version | Licence | Notice file |
|---|---|---|---|
| GSAP core + ScrollTrigger | 3.13.0 | GSAP Standard "No Charge" Licence (**not MIT**) | header of each file in `vendor/`, `vendor/gsap-LICENSE.txt`, terms at https://gsap.com/standard-license/ |
| Lenis | 1.3.11 | MIT, © darkroom.engineering | `vendor/lenis-LICENSE.txt` |

GSAP's Standard licence (Webflow, effective 30 April 2025) grants a
no-charge licence to use GSAP on any website, commercial use included. It
prohibits using GSAP inside a no-code animation builder that competes with
Webflow, reverse-engineering it into a competing product, and removing its
notices; the file headers are intact. It is not MIT: it cannot be
re-licensed or sold as the product itself.

The WebGL light layer (`js/light.js`) is written for this template and uses
no library.

## Fonts, self-hosted in `fonts/`

| File | Source | Licence | Notice |
|---|---|---|---|
| `spectral-latin-200-normal.woff2`, `spectral-latin-300-normal.woff2`, `spectral-latin-300-italic.woff2` | Spectral by Production Type (`@fontsource/spectral` 5.3.0, latin subset) | SIL Open Font License 1.1, © 2017 The Spectral Project Authors | `fonts/Spectral-OFL.txt` |
| `instrument-sans-latin-wght-normal.woff2` | Instrument Sans variable (latin subset, as shipped in `expedition-longlight`) | SIL Open Font License 1.1, © 2022 The Instrument Sans Project Authors | `fonts/InstrumentSans-OFL.txt` |

The Fontsource files are Latin subsets, which makes them Modified Versions
under the OFL. Neither licence declares a Reserved Font Name, so the family
names are kept. The OFL text ships beside each file and the fonts are not
sold on their own.

## Footage and photographs

Pexels Licence, per item, with creator and source URL in
`IMAGE-CREDITS.md`. Free for commercial use, modification allowed, no
attribution required (given anyway). Nothing on the site is AI-generated.

## Our own files

`index.html`, `band.html`, `viewing.html`, `css/site.css`, `js/*.js`,
`img/favicon.svg`, `img/icon-180.png`, the type on `img/og.jpg`, the cut
and grade of every video and photograph, and everything under `tools/` are
original to this template.
