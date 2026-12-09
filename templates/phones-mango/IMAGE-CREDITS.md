# Mango: image, font and asset credits

Mango is a fictional concept. Nothing here depicts a real product.

## Shipped imagery

| Files | What it is | Source | Licence |
|---|---|---|---|
| `img/mark.svg`, `img/favicon.svg`, the nav mark, the mark on the phone | The bitten-mango mark | Drawn in-house for this build (`tools/mark-lab.html`) | Ours |
| `img/ripen/mask.png`, `img/still/screen-wallpaper.webp` | The phone mask for the Ripen wipe; the wallpaper on the phone's screen | Rendered in Blender 5.3 (Cycles) from our own model, `tools/blender/build_phone.py`; the wallpaper is procedural | Ours |
| `img/og-home.webp`, `img/hub-thumb.webp` | Social card and hub thumbnail | Captures of the site's own landing page | Ours |
| The mango, its flesh, juice and the live phone on the landing page | Real-time graphics | Raymarched in the browser by `js/slice.js` and `js/slice-shaders.js`; no textures or models are loaded | Ours |
| The liquid on the Nectar page | Real-time graphics | `js/nectar.js` | Ours |
| The share card | Drawn in the visitor's browser from their own reveal frame | `js/home.js` | Ours; never uploaded |

The phone model uses no third-party meshes, textures or HDRIs: geometry is built by script and the studio lighting is area lights on a plain sweep. Every picture of the phone starts as a render of that model; the next section says what happens to it after that.

## Fonts

| File | Font | Licence |
|---|---|---|
| `fonts/mona-sans-latin-wdth-wght.woff2` | Mona Sans variable (GitHub), latin subset | SIL Open Font Licence 1.1, text in `fonts/MonaSans-OFL.txt` |

## Code

No third-party scripts ship on any page. `tools/mark-lab.html` (not published) loads paper.js (MIT) from jsDelivr to do the outline boolean operations.

## Generated imagery

| Files | What it is | Source | Licence |
|---|---|---|---|
| `img/float/p01.webp` to `p14.webp` | Pieces of mango in mid-air (cheeks, wedges, a slice, cubes, juice drops) used as the layered parallax around the content | One image generated on Higgsfield with GPT Image 2.6 from a text prompt, transparent background, 2026-12-07, job `a65bdd72-7d77-4bce-877f-9aa766d694b2`; cut into pieces by `tools/make-floats.py` | Output of a paid account generation, used under Higgsfield's terms for commercial use; no real product, brand or person depicted |

### The phone pictures: our render, re-photographed

Blender alone scored 4 to 6.5 out of 10 with the render critics (flat glass, a hollow lens), so every shipped picture of the phone is a hybrid. Our Blender render is the plate: it fixes the outline, the lens, the buttons and where the mark sits. One generation pass on Higgsfield (GPT Image 2.6, the plate as its input, no mark asked for) re-photographs it; our scripts then fit the result back onto the plate, cut it with the plate's own outline and put the mark on from the plate's matte. A generated picture never supplies the mark, and one where the phone's shape drifts is rejected.

| Files | What it is | Source | Licence |
|---|---|---|---|
| `img/still/hero.webp`, `edge.webp`, `lens.webp`, `front.webp`, `front-s.webp`, `four.webp` | The stills on the landing, Slim and Nectar pages | Blender plates finished by one generation each (ledger #4, #15 to #18), fitted back by `tools/finish.py`. The lit screen in `front` is our own render, put back from the plate | Our model and composition; the finishing pass is the output of a paid account generation, used under Higgsfield's terms for commercial use |
| `img/ripen/stone.webp`, `unripe.webp`, `ripe.webp`, `night.webp`, `img/ripen-s/*.webp` | The four finishes from one camera | Blender plates finished by one generation each (ledger #5 to #8), `tools/finish.py` | Same |
| `img/sway/s_00.webp` to `s_34.webp` | The 35 photographs the landing reveal settles into | Three finished key poses (ledger #9 to #11) and one five-second film that turns between them (FLUX 3 video, ledger #14); `tools/sway.py` gives each Blender pose the film frame turned as far as it is, fits it and cuts it with the Blender frame's alpha | Same |
| `img/turn/t_000.webp` to `t_080.webp`, `img/turn-s/*.webp` | The 81-frame turntable on the Slim page and in the landing's Slim door | Eight finished key poses and the three five-second films kept between them (FLUX 3 video; every job, kept or dropped, is ledger #19 to #34); `tools/turn.py` fits every film frame to its Blender pose by outline and keeps the Blender frame's alpha for the body, so the page's caliper measures the model, not the film | Same |

No real product, brand or person is depicted in any of them.

The generation ledger, with every job, its cost and why it was kept or dropped, is `tools/LEDGER.md`. No generated image draws the Mango mark: the mark is always composited from our own matte of it.

## Reference only, never shipped

Four photographs of real phones from Pexels (photo ids 10902918, 37467614, 33376221, 36768426) were downloaded to a temp folder outside the repo as the quality bar for the render critics. They are other people's photographs of real branded products and were used for comparison only.

## Stock

None shipped. The Unsplash connector refused every call ("Your email address has not been confirmed"), and nothing in the final design needed stock.
