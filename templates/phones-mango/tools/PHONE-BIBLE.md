# Mango phone bible

One phone. Every render, shader, texture and generated asset must match this sheet.
Reject any asset where the phone drifts from it. Mango is a fictional concept.

All dimensions in millimetres. "Top" is the camera end. Back view is described as
seen from behind the phone (camera towards the viewer).

## Body

| | |
|---|---|
| Height × width × depth | 152.0 × 71.6 × 5.4 |
| Plan corner radius | 12.0, continuous curvature (superellipse feel, not a hard arc-to-line join) |
| Weight (copy only) | 148 g |
| Display (copy only) | 6.5 inch |

**Edge, the "stone edge".** No flat band anywhere. In cross-section the side is one
continuous half-ellipse, 5.4 tall and about 2.4 deep, like the rim of a mango stone or a
river pebble. Front and back glass fall into it over their outer 2.2 mm with no step.
The metal frame is the middle 2.6 mm of that curve; the glass above and below it is the
same curve continued. Hairline seams (0.1) where glass meets frame.

This is the phone's one identifying form. Not a flat-sided slab, not a chamfer.

## Back

- Satin glass under a thin clear coat: the body colour scatters softly (roughness about
  0.35) while the coat carries one defined, soft-edged strip-light reflection and a clear
  rim of fresnel at grazing angles. Never a mirror, never a flat airbrushed gradient.
- Colour is a smooth diagonal gradient, bottom-left to top-right, like a mango ripening
  towards the sun. No noise, no pattern, no banding.
- **Camera: one lens, in the top corner.** Seen from the back it sits top-left, on the same
  long edge as the volume rocker and power key. Lens centre 19.5 in from that side edge and
  19.5 down from the top edge, which leaves the ring an equal 9.0 from both edges.
  (Revision 2, 2026-12-05, Zane: moved from dead centre, 23.0 from the top. Any asset with
  a centred lens is out of date and rejected.)
  - Raised ring: outer diameter 21.0, stands 1.5 proud of the back, side wall slightly
    drafted, top edge has a 0.5 polished chamfer. Ring metal is the frame colour, polished.
  - Inside the ring: black glass disc, diameter 17.8, flush with the ring top.
  - Halo flash: a thin frosted milky ring under that glass, 15.2 to 16.6 in diameter. Off
    it reads pale warm grey; it is the only flash. No separate flash dot anywhere.
  - Lens element: diameter 10.5 at the centre, deep black with a dark warm coating
    reflection (amber/green, never blue or purple), inner aperture about 4.5.
- **Mark:** the bitten mango (see `../img/mark.svg`, 100-unit viewBox): a plump body with a
  round shoulder, a soft beak low on the right side, and one bite out of the LEFT flank,
  seen from the back. The bite has a flat floor with rounded corners, because whoever bit it
  hit the phone. No leaf, no stem, no second bite. 8.0 wide (9.2 tall), in the bottom-right
  corner seen from the back: centre 14.0 in from the right long edge and 16.0 up from the
  bottom edge. Lens top-left, mark bottom-right: a diagonal, and nothing on the centre line.
  (Revision 4, 2026-12-05: moved from the centre line, where a site critic still read a
  fruit mark as another maker's layout. Any asset with the mark on the centre line is rejected.)
  Same colour as the glass under it but mirror polished (roughness about 0.05), so it shows
  by reflection only. No wordmark, no other text.
  (Revision 3, 2026-12-05: the first mark was read as another company's logo by three
  critics and is retired. Any asset carrying a mark with a bite on the right, a pointed
  base, a leaf, or a mark at the centre of the back is out of date and rejected.
  A round-bite version drawn the same day was also retired: a fourth critic still read a
  round bite as the other company's device. The outline is hand-drawn Béziers minus a
  rounded rectangle; `../img/mark.svg` is the master.)
- Generated imagery never draws the mark. It is composited from the SVG afterwards.

## Front

- Black glass, display active area inset 1.5 on all four sides, display corner radius 10.5.
- Selfie camera: a single pinhole, diameter 3.0, centred, centre 5.6 below the top of the
  active area. No pill, no notch, no island.
- Screen-on shots use a supplied wallpaper; screen-off is deep neutral black.

## Sides

- Right side (seen from the front): volume rocker, 24.0 long, centre 46.0 from the top;
  power key, 11.0 long, centre 70.0 from the top. Both are 1.7 tall pills, stand 0.35
  proud, frame colour, satin.
- Left side: nothing.
- Bottom: USB-C port centred (8.3 × 2.5 pill); one speaker slot 10.0 × 1.2 centred 16.0 to
  the right of the port; one mic hole diameter 0.9 centred 14.0 to the left.
- Top: one mic hole diameter 0.9, 12.0 right of centre.
- Antenna breaks: four hairlines 0.8 wide, a shade lighter than the frame, on the left and
  right sides 14.0 from the top and 14.0 from the bottom.

## Finishes

| Name | Back gradient (bottom-left → middle → top-right) | Frame and camera ring |
|---|---|---|
| **Ripe** (hero) | leaf `#8FAE3A` (lowest 12%) → gold `#F5B11E` → blush `#E4532B` (top 25%) | satin champagne `#CDB98A` (revision 3: was polished warm gold `#D9A441`, which read as a gold phone from another maker) |
| Unripe | deep green `#2F5D2A` → `#5E8A34` → lime `#A8C24A` | green champagne `#9AA56A` |
| Stone | ivory `#EDE4D0`, one tone with the faintest warm shift | pale champagne `#CFC6B4` |
| Night | brown-black `#1B1512` → `#241A15` → ember `#4A2418` | dark bronze `#3A2F28` |

No blue, no purple, no cyan anywhere on the phone, its reflections or its lighting.

## What it must never look like

- No square or rectangular camera bump, no full-width camera bar or plateau, no multi-lens
  cluster, no flat stainless or titanium band, no pill-shaped front cut-out.
- No Apple mark, no leaf on the mark, no text on the back.
