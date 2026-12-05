# Image and asset credits: Mango Umbra

Every image on these four pages was made for this project. There are no stock photos, no generated images and no third-party artwork.

| Asset | Made with | Source in this folder |
|---|---|---|
| Phone renders: `img/finish-*.webp` (cut out, transparent round the phone), `img/mat-*.webp` (the same views on their dark sweep, for the material crops), `img/trio*.webp`, `img/module-umbra*.webp`, `img/front-umbra*.webp` | Blender 5.3 (Cycles), phone modelled in code | `tools/phone/build_phone.py`, exported by `tools/phone/web.py` |
| Hero passes: `img/hero/*.webp` | Blender 5.3 sun and shade passes, relit live in WebGL | `tools/phone/build_phone.py`, `tools/phone/pack.py`, `js/eclipse.js` |
| Hero still: `img/hero/poster.jpg`, share image `img/og.jpg` | screenshots of the page's own WebGL hero | `tools/cap.mjs` |
| Corona mode sample: `img/corona*.webp` | rendered in code (NumPy), the same corona model as the hero shader; labelled as simulated on the page | `tools/corona.py` |
| Ultra-wide sample: `img/macro*.webp` | rendered in code (NumPy): a pinhole crescent on procedural limestone; labelled as simulated on the page | `tools/macro.py` |
| 360° totality horizon: `img/horizon*.webp` | painted in code on a 2D canvas, baked once in headless Chrome; the page slides it and adds grain | `tools/horizon/paint.js`, `tools/horizon/make.mjs`, `tools/horizon/encode.py`, `js/pano.js` |
| Hub thumbnail: `img/hub-thumb.webp` | a crop of the share image's clean frame | `tools/cap.mjs` |
| Pinhole lab | drawn in code on a 2D canvas | `js/pinhole.js` |
| Dappled light in the Shade OS sections | drawn in code on a 2D canvas | `js/dapple.js` |
| Exploded module, materials crops, lock screens, contact icons | HTML, CSS and inline SVG | `design.html`, `shade.html`, `css/style.css` |
| The mark (mango with a bite) | drawn as SVG paths for this project | `img/mark.svg`, inline in each page |
| Sound | synthesised in the browser with the Web Audio API | `js/sound.js` |

## Font

Instrument Sans, © 2022 The Instrument Sans Project Authors (github.com/Instrument/instrument-sans), SIL Open Font License 1.1. Licence text: `fonts/OFL.txt`.

## Facts

The eclipse of 2 August 2027 (totality up to 6 min 23 s, path over Luxor) and the pinhole relation (image size = distance ÷ 108, from the sun's 0.53° width) are public astronomy, restated in our own words.
