# Image and footage credits — Underlight

Every frame and photograph on this site is real, from Pexels. Nothing is
generated, modelled or drawn. Each item was previewed and its Pexels page
checked on 2026-12-06: the Pexels Licence (https://www.pexels.com/license/)
allows free commercial use and modification, attribution not required (given
here anyway). Its limits that matter here: the material may not be sold
unaltered, and it may not imply that anyone in it, or any brand shown,
endorses the site. None of the Pexels pages carries an AI-generated label,
and the original photographs show physical evidence of a real shoot (dust,
a maker's stamp inside the band).

The raw downloads are not in this repository. The scripts in `tools/`
(`turn.py`, `relight.py`, `bench.py`, `photos.py`, `crop.py`) rebuild every
file below from the originals (`https://www.pexels.com/download/video/<id>/`,
and the photo pages below).

## Footage — whiterecord (@whiterecord), published 2021-07-29

| Used as | Pexels ID | Pexels title | Source |
|---|---|---|---|
| `video/turn-*.mp4`, `img/turn-wide-*`, `img/turn-tall-*` (the landing hero: one round stone on a black mirror, turned by the pointer; 3.6–7.44 s of the 4K original, a 16:9 window for screens and a 9:16 window for phones; in every frame, dust specks on the stone (dots smaller than 9 px that stand out from the facet around them) filled from their neighbourhood, the lamp's pink cast taken out of the mid tones, the deepest blacks set to black, a light unsharp mask after scaling, and the reflection faded out from the mirror line down; `tools/turn.py`) | 8971888 | A Footage of Luxurious Diamond Gemstone | https://www.pexels.com/video/a-footage-of-luxurious-diamond-gemstone-8971888/ |

The Pexels page carries no AI, 3D or render label. The clip is a real
turntable shoot in 4K: the camera settles and racks focus in its first
seconds (cut), dust sat on the stone's facets and on the mirror (taken off,
as above), and the reflection under the stone moves with it frame by frame. No person appears.
The page calls it a diamond; nothing on this site says it is Underlight's.
No frame is generated or painted: the page only chooses which real frame to
show, by where the pointer is.

## Photograph — Evie Shaffer (@evie-shaffer-1259279), published 2020-08-01

| Used as | Pexels ID | Pexels title | Source |
|---|---|---|---|
| `img/relight-stone.*`, `img/relight-shade.*`, `img/relight-light.*` (the landing's card scene, below the hero) | 4997547 | Diamond On White Surface | https://www.pexels.com/photo/4997547/ |

One photograph, split three ways by `tools/relight.py`. The card's uneven
light is divided out (a smooth surface fitted to the empty card), so the
card becomes one colour, the page colour. Then: the stone alone, cut out at
the photograph's full size along an ellipse fitted to its outline
(`tools/stone_outline.py`); everything the stone makes darker than the card
(its shadow, the blue in it, the dark side of the rainbow); everything it
makes brighter (the star's tips, the bright side of the rainbow). On the
page colour the three add back up to the photograph, apart from the few
star tips brighter than the page can show. When the pointer moves, the two
thrown layers are rotated and stretched about the stone's foot, and the
stone is turned by the same angle in the plane of the card (undoing the
camera's tilt first, so its outline stays where it is). Nothing is painted or generated: every
pixel comes from the photograph. The page carries no AI, 3D or render label;
the card's dust and scratches and the star's facet edges are those of a real
shot.

## Footage — Tima Miroshnichenko, uploaded 2020-12-22

| Used as | Pexels ID | Pexels title | Source |
|---|---|---|---|
| `video/bench-file-*.mp4`, `img/bench-file-*` (The Band, behind "made once, to your size": 4–14 s, full width 16:9 at 1280 and 1920, a 3:2 cut for phones; loop crossfaded; `tools/bench.py`) | 6263163 | Jeweler Wroking on a Ring (sic) | https://www.pexels.com/video/jeweler-wroking-on-a-ring-6263163/ |
| `video/bench-loupe-*.mp4`, `img/bench-loupe-*` (A viewing, the film after "How a viewing works": 2.6–11.6 s, full width 16:9 at 1280 and 1920, a 4:5 cut for phones; loop crossfaded; `tools/bench.py`) | 6263176 | Jeweler with a Magnifying Glass | https://www.pexels.com/video/jeweler-with-a-magnifying-glass-6263176/ |

Neither page carries an AI, 3D or render label. The creator's profile says
they also produce datasets for AI training; these clips are filmed footage
(hands, file grain, focus breathing, sensor noise), uploaded in 2020. No face
or brand is visible. The rings in them are not presented as Underlight's
pieces; the copy beside them speaks of the bench, not of a named ring.

## Photographs — Jana Kukebal (@JanaKukebal), uploaded 2025-02-03

One shoot, one pair of rings, used throughout, so The Band is the same ring
on every page.

| Used as | Pexels ID | Pexels title | Source |
|---|---|---|---|
| `img/band-full-*` (the whole photograph, cropped 4:5, `tools/crop.py`; maker's stamp inside the band removed by classical inpainting, no generative fill) | 30541170 | Elegant Diamond Ring on Minimalist Background | https://www.pexels.com/photo/elegant-diamond-ring-on-minimalist-background-30541170/ |
| `img/blade-*` | 30541171 | Elegant Diamond and Gold Ring in Dramatic Light | https://www.pexels.com/photo/elegant-diamond-and-gold-ring-in-dramatic-light-30541171/ |
| `img/streaks-*` | 30541174 | Elegant Gold and Diamond Ring Close-Up | https://www.pexels.com/photo/elegant-gold-and-diamond-ring-close-up-30541174/ |
| `img/oval-*` | 30541178 | Elegant Gold and Diamond Ring on Display | https://www.pexels.com/photo/elegant-gold-and-diamond-ring-on-display-30541178/ |
| `img/band-discs-*` | 30541184 | Elegant Diamond and Gold Ring on Abstract Background | https://www.pexels.com/photo/elegant-diamond-and-gold-ring-on-abstract-background-30541184/ |
| `img/turn-floor-*` | 30541177 | Elegant Gold and Diamond Rings on Textured Surface | https://www.pexels.com/photo/elegant-gold-and-diamond-rings-on-textured-surface-30541177/ |
| `img/turn-upright-*` | 30541188 | Elegant Gold and Diamond Jewelry Rings | https://www.pexels.com/photo/elegant-gold-and-diamond-jewelry-rings-30541188/ |
| `img/turn-satin-*` | 30541176 | Elegant Gold and Diamond Ring on Satin Surface | https://www.pexels.com/photo/elegant-gold-and-diamond-ring-on-satin-surface-30541176/ |

## Light

The spectral flecks and caustic points over the landing's lamp table and the
viewing room are drawn live by `js/light.js` (WebGL2), each clipped to its
own photograph. They are light only: soft points and streaks placed around
the real stones. No ring, stone or setting is drawn. On white the site draws
nothing: the landing card's light is the photograph's own.
