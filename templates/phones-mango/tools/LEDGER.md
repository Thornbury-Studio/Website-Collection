# Mango: generation and asset ledger

Higgsfield: 400 credits at the start (checked 2026-12-05). Approved ceiling for this build: 300.

| # | Date | Model and settings | Inputs | Job id | Credits | Kept? | Why |
|---|------|--------------------|--------|--------|---------|-------|-----|
| 1 | 2026-12-05 | gpt_image_2_6, high, 2k, 4:5 | Blender `hero_back_34` (corner lens) + mark E1 | 81674798-338a-4211-b898-e3d00e14a605 | 2 | Test only, not shipped | Route test: can a generation pass turn our own render into a product photograph without changing the design. Design held; the mark drifted to a single bite, so marks get composited from the SVG, never generated. |
| 2 | 2026-12-07 | gpt_image_2_6, high, 2k, 3:2, transparent background | Text prompt only: pieces of ripe mango in mid-air (two cheeks, three wedges, a thin slice, four cubes, juice drops) | a65bdd72-7d77-4bce-877f-9aa766d694b2 | 2 | Kept, shipped | The parallax layer the boss's reviews ask for in every case study. Split into 14 pieces by `tools/make-floats.py` (`img/float/p01` to `p14`); sheet kept in `tools/raw/float/`. No phone, no mark, no brand in it. |
| 3 | 2026-12-07 | gpt_image_2_6, high, 2k, 1440x2016 | New turntable frame `t_005` (back, turned 22.5 degrees) on paper, no mark asked for | 9a144c69-c6aa-4d9b-af78-c5f735d7b0e9 | 2 | Test only, not shipped | Route test for the landing reveal: does a finishing pass turn the re-lit Blender frame into a product photograph while holding the outline. It does: real glass depth, a hard strip-light edge, a lens with elements in it; outline and lens position held. This set the route for every phone picture below. |
| 4 | 2026-12-07 | gpt_image_2_6, high, 2k, 2048x1152 | Blender plate of the four finishes side by side (`tools/raw/passes/four_nomark.png`), no mark asked for | c10cb0a6-8c10-4aa4-b8a2-edbf55605267 | 2 | Kept, shipped as `img/still/four.webp` | Finishing pass on our own render. Registered back onto the plate by `tools/finish.py` (affine 1.003 x 1.009, outline overlap 0.86 inside a 20 px band); marks composited from the plate's matte. |
| 5 | 2026-12-07 | gpt_image_2_6, high, 2k, 1536x1920 | Blender plate of the Ripe phone (`tools/raw/passes/ripe_nomark.png`), no mark asked for | 5a65ab08-2dac-47a6-be89-0a7417d859e9 | 2 | Kept, shipped as `img/ripen/ripe.webp` | Same pass for the Ripen page. Registered (affine 0.992 x 1.013, outline overlap 0.96); mark composited. Also the look reference for the other three finishes. |
| 6 | 2026-12-07 | gpt_image_2_6, high, 2k, 1536x1920 | Blender plate of the Unripe phone with the mark painted out, plus job #5 as the look reference | ef3f194c-1b2f-4ed5-8fce-65aa9c824798 | 2 | Kept, shipped as `img/ripen/unripe.webp` | Registered onto the Ripe plate's outline; paper and shadow taken from the Ripe master so nothing outside the phone moves when the page changes finish. |
| 7 | 2026-12-07 | same | Stone plate with the mark painted out, plus job #5 | 0a69629e-7a56-420a-a69b-7b7dd23e8cb4 | 2 | Kept, shipped as `img/ripen/stone.webp` | Same. The script's fit number is meaningless here (ivory on paper cannot be told apart by colour); checked by eye against the plate outline instead: within a pixel or two. |
| 8 | 2026-12-07 | same | Night plate with the mark painted out, plus job #5 | 804a7343-acce-4173-93ef-f495fe8fbcf5 | 2 | Kept, shipped as `img/ripen/night.webp` | Same. Lens, outline and strip light match the other three. |
| 9 | 2026-12-07 | gpt_image_2_6, high, 2k, 1152x2048 | Sway frame 17 (the resting pose) on paper, mark painted out (`tools/raw/hf/sway-plate-17.jpg`), plus job #5 as the look reference | 451405b8-5978-4e35-a05d-40f8416c6a04 | 2 | Kept | The photograph the landing reveal settles into. Registered onto the Blender frame by `tools/sway.py key` (affine 1.0003 x 0.9996), cut with the frame's own alpha, mark composited. |
| 10 | 2026-12-07 | same | Sway frame 0, plus job #9 as the look reference | b1c9191f-d337-4fbc-86ad-87c09ff7392f | 2 | Kept | First pose of the sway and the first frame of film #12 (affine 0.9973 x 1.0030). |
| 11 | 2026-12-07 | same | Sway frame 34, plus job #9 | 1b45fb81-1ab7-4233-b7df-0b7c08f13d25 | 2 | Kept | Last pose of the sway and the last frame of film #13 (affine 1.0023 x 0.9986). |
| 12 | 2026-12-07 | minimax_h3, 4 s, 2K, 9:16, first and last frame given | Registered key poses 0 and 17 on flat paper, no mark (`tools/raw/hf/sway-key-00.jpg`, `-17.jpg`) | 6f857212-cf94-4b03-9a0e-6596a102dd97 | 0 | Failed | Quoted at 8. The service failed the job ("Something went wrong") and charged nothing (balance checked: 378 of 400 after it). |
| 13 | 2026-12-07 | same | Key poses 17 and 34 | fdfee3cc-2e42-4c6b-a63e-70a2e2035583 | 0 | Failed | Same failure, nothing charged. |
| 14 | 2026-12-07 | flux_3_video, 5 s, 1080p, 9:16, no audio; first frame, one frame in between, last frame | Registered key poses 0, 17 and 34 on flat paper, no mark (`tools/raw/hf/sway-key-00.jpg`, `-17.jpg`, `-34.jpg`) | b1678c8a-6a62-49a1-9143-7284dfeb2592 | 40 | Kept, shipped as `img/sway/s_00` to `s_34` | The turn between the three finished photographs: one film supplies the 32 poses in between, so the strip light slides across the glass instead of cross-fading. Quotes compared first: seedance_2_0 std 1080p 4 s with two frames 48. Verdict: the phone stays rigid through the turn (1088x1920, 121 frames). `tools/sway.py film` gives each of the 35 poses the film frame turned as far as it is, registers it onto the Blender frame (every affine within about 1%), cuts it with that frame's own alpha and composites the mark. |
| 15 | 2026-12-07 | gpt_image_2_6, high, 2k, 1536x1920 | Blender plate of the back leaning on a block (`tools/raw/hf/plate-hero.jpg`, no mark), plus job #5 as the look reference | 4b469e87-22b4-4d88-8226-dfed1d33f6e3 | 2 | Kept, shipped as `img/still/hero.webp` | Registered onto the plate (affine 0.995 x 1.002, outline overlap 0.94); the whole scene kept, its background flattened to the page's paper; mark composited. |
| 16 | 2026-12-07 | gpt_image_2_6, high, 2k, 1920x1920 | Blender plate of the lens macro (`plate-lens.jpg`), plus job #5 | 95994183-ba21-4496-a06c-d9615c373f84 | 2 | Kept, shipped as `img/still/lens.webp` | Used as it came (no warp: a registration bent the ring by 3%); the far glass fades up into the paper. Real stacked elements in the lens, brushed frame. |
| 17 | 2026-12-07 | gpt_image_2_6, high, 2k, 2048x880 | Blender plate of the phone edge-on on a table (`plate-edge.jpg`) | 62e67849-2682-4a52-84ac-b2758384c1a9 | 2 | Kept, shipped as `img/still/edge.webp` | Registered onto the plate; the bar is as thin as the render's. |
| 18 | 2026-12-07 | gpt_image_2_6, high, 2k, 1536x1920 | Blender plate of the front leaning on a block (`plate-front.jpg`) | 6fd5d9d9-10fa-47e2-a098-1c85603d53a4 | 2 | Kept, shipped as `img/still/front.webp` and `front-s.webp` | Registered (affine 0.998 x 1.001, outline overlap 0.91). The lit screen, with its words, is put back from the plate: the generator supplies no interface. |
| 19 | 2026-12-07 | gpt_image_2_6, high, 2k, 1152x2048 | Turntable pose 20 (back square to the camera) on paper, mark painted out (`tools/raw/hf/turn-plate-020.jpg`), plus job #9 as the look reference | 33a004a0-893a-48b8-82bf-485abab3f087 | 2 | Not a key; look reference for the keys below | First finished turntable pose. Its strip-light band sits at about 65% of the glass, which no film could meet cleanly, so #26 replaced it as the key. |
| 20 | 2026-12-07 | same | Pose 0 plate, plus #19 | 1c89e273-a8e6-4798-9f21-0fc1bdba9960 | 2 | Kept | First frame of film #30 (affine 1.0066 x 1.0002). |
| 21 | 2026-12-07 | same | Pose 10 plate, plus #19 | bb1488cf-b96e-437a-84e7-06d927a6204b | 2 | Kept | Frame in between for film #30 (1.0089 x 1.0017). |
| 22 | 2026-12-07 | same | Pose 35 plate, plus #19 | 726dac55-dbea-49db-827a-635ed0f0fb68 | 2 | Kept | Frame in between for film #31 (1.0030 x 1.0026). |
| 23 | 2026-12-07 | same | Pose 50 plate, plus #19 | 06d46d04-e4bf-497b-a131-358210c1625e | 2 | Not a key; look reference | Band on the right of the glass; replaced by #27. |
| 24 | 2026-12-07 | same | Pose 65 plate, plus #19 | 71c4285d-494b-42cb-b498-555835855cfc | 2 | Not a key; look reference for #29 | Band in the centre; replaced by #29. |
| 25 | 2026-12-07 | same | Pose 80 plate (exactly edge-on), plus the edge still #17 as the look reference | 3d756cc3-834f-41fa-be8d-50e7d12a1b44 | 2 | Kept | Last frame of film #32 (1.0304 x 1.0030). |
| 26 | 2026-12-07 | same | Pose 20 re-lit by `tools/turn.py relit` (`turn-plate-020b.jpg`), plus #19 | 50b63504-6b46-4ecb-a12f-442ec978abb4 | 2 | Kept | Plain glass with a glow at the right rim: last frame of film #30, first of #31, so two films meet on plain glass. |
| 27 | 2026-12-07 | same | Pose 50 re-lit, plus #23 | 0d82cb60-44ce-4216-b8b9-6e1948999e42 | 2 | Kept | Plain glass: last frame of film #31, first of #32. |
| 28 | 2026-12-07 | same | Pose 50 with a band painted at the left edge (`turn-plate-050c.jpg`) | 771cc4e3-0a50-4b96-8d3c-4cd4a7f5305a | 2 | Not used | Test of whether a painted band plus explicit wording puts the band where asked. It does; the key was not needed. |
| 29 | 2026-12-07 | same | Pose 65 plate, plus #24 | 5653e491-558d-4f16-b98b-e7dc697c6a57 | 2 | Kept | Plain glass: frame in between for film #32. |
| 30 | 2026-12-07 | flux_3_video, 5 s, 1080p, 9:16, no audio; first frame, one in between, last frame | Keys #20, #21, #26 on flat paper, no mark | 21499c6a-aab9-4b65-a24f-33ef48f8a5c3 | 40 | Kept (poses 0 to 20) | The band slides one way, left to right. `tools/turn.py film` fits each pose by outline: within 0.4 degrees, every affine within about 1%. |
| 31 | 2026-12-07 | same | Keys #26, #22, #27 | fde41179-d0ce-4bc3-85d0-6000e3e88ead | 40 | Dropped, replaced by #34 | The phone holds its shape, but the band enters from the right, stops and leaves on the right again: it reads as a wobble. |
| 32 | 2026-12-07 | same | Keys #27, #29, #25 | bfd73e3a-c1e3-4cdd-be02-43e4cff559cd | 40 | Kept (poses 50 to 80) | No band, rigid, ends exactly edge-on; fit within 0.64 degrees. |
| 33 | 2026-12-09 | gpt_image_2_6, high, 2k, 1152x2048 | Pose 20 with a band painted at the left edge (`turn-plate-020L.jpg`), plus #26 as the look reference | 1c1428cd-9408-48ed-8386-fbce25dd61e7 | 2 | Kept | First frame of film #34: the band is just arriving at the left edge, so the only simple motion left to the film is left to right (affine 1.0124 x 1.0019). |
| 34 | 2026-12-09 | flux_3_video, 5 s, 1080p, 9:16, no audio; first frame, one in between, last frame | Keys #33, #22, #27 | 4754b700-fe64-4bd2-a22d-81679b926686 | 40 | Kept (poses 20 to 50) | Replaces #31. The band enters on the left, crosses once and leaves on the right; the phone stays rigid (fit within 0.29 degrees, every affine within 1%). Poses 20 and 50, where two films meet, are an even blend of both films' frames for that pose. |

Running total: **254 of 300**.

The turntable shipped on 2026-12-09: `tools/turn.py ship` wrote all 81 poses to `img/turn` and `img/turn-s`
(3.3 MB and 1.5 MB). Poses 0 to 19 are film #30, 20 to 50 film #34, 50 to 80 film #32. The floor shadow under
every pose was redrawn the same day from the phone's own foot (`tools/turn.py repool`, no generation): the body's
alpha in the rows the page measures is unchanged, bit for bit.

On the ask-before-generating rule (DARK.md section 3): the brief approved generation up to 300 credits. #33 and #34
were quoted to the boss as "42 more credits" on 2026-12-09 before they ran, and he said to go ahead.

How a phone picture is made (since #3): Blender renders the plate (the truth for outline, lens, buttons and
where the mark sits); one generation pass re-photographs the plate with no mark asked for; `tools/finish.py`
registers the result back onto the plate, returns the background to the page's paper colour and composites the
mark from the plate's own matte. A generated picture never supplies the mark and is rejected if the phone drifts.

Quotes taken before spending (one image, 2k): gpt_image_2_6 high 2.0, gpt_image_2_6 medium 1.75, seedream_5_5 1.5.

## Phone render test, 2026-12-05 (fresh critics, shown only the still and four real product photographs)

| Still | Route | Score | Verdict | Worst tells |
|-------|-------|-------|---------|-------------|
| `shots/phone/hero_back_34.jpg` | Blender alone | 4/10 | Fail | Back is a flat unlit gradient; mark is a pale sticker; frame does not read as metal; lens is hollow; phone floats over a detached shadow |
| `shots/phone/hf-01-back34-test.jpg` | Blender plate + one generation pass | 6/10 | Fail | Mark reads as a leafless Apple logo; back still reads airbrushed, no hard strip-light edge; soft glass-to-frame edge; lens oversized and painterly; stands on a rounded edge, which is impossible |

| `shots/phone/hero_back_34.jpg` (final set, after the first critic's fixes) | Blender alone | 6/10 | Fail | Back glass has no material response; green is a corner smudge, not a three-stop diagonal |
| `shots/phone/detail_camera.jpg` (final set) | Blender alone | 6.5/10 | Fail | Lens interior is a muddy gold blob: no stacked elements, no coating tint. Closest to usable |
| `shots/phone/edge_on.jpg` (final set) | Blender alone | 5/10 | Fail | Angle shows too much back to sell 5.4 mm; balances on its end; flat same-colour buttons |

All three critics, independently: the mark (E1) is mistaken for Apple's. It has to be redrawn.

Third critic on the model: the geometry is a sound basis, but the glass shader, lens internals,
mark and lighting need rework in 3D before any finishing pass.

## Phone render tests after the finishing passes (fresh critics, shown only the pictures and four real product photographs)

Second test, once the stills were finished and the turntable was still Cycles frames:

| Picture | Score | Note |
|---------|-------|------|
| Landing reveal photograph (`img/sway`) | 6/10 | |
| `img/still/hero.webp` | 8/10 | |
| `img/still/lens.webp` | 8/10 | |
| `img/still/edge.webp` | 7.5/10 | |
| `img/still/front.webp` | 7.5/10 | |
| `img/still/four.webp` | 7/10 | |
| `img/ripen/ripe.webp` | 7.5/10 | |
| `img/ripen/night.webp` | 7/10 | |
| Two Cycles turntable frames | 5/10 and 4/10 | The reason the turntable was redone as photographs (#19 to #34) |

Third test, 2026-12-09, the landing photograph and five frames of the finished turntable:

| Picture | Score | Verdict | Worst tells |
|---------|-------|---------|-------------|
| `img/sway/s_17.webp` (landing reveal) | 6/10 | Fail, narrowly | No ground under it; lens reads pasted on; hard-edged streak |
| `img/turn/t_020.webp` (back square on) | 4.5/10 | Fail | No reflection in the glass at this pose; shadow detached under the foot |
| `img/turn/t_035.webp` | 6.5/10 | Pass, narrowly | Streak appears from nowhere; mark only an outline here |
| `img/turn/t_050.webp` | 5/10 | Fail | Flat again; lens interior squashed like a texture |
| `img/turn/t_066.webp` | 4/10 | Fail | Glass at a grazing angle is matte; coral covers half the back |
| `img/turn/t_080.webp` (edge on) | 4.5/10 | Fail | Buttons flush and drawn; shadow far wider than an edge-on foot |

Verdict of the third test: "one consistent design drawn in two materials", glossy where the strip light crosses
and matte elsewhere. Answered the same day without generation: the landing phone now stands on the ground with a
shadow, and the turntable's floor shadow is drawn from the phone's own foot (`tools/turn.py repool`). Not answered:
a reflection that stays in the glass through the whole turn. That needs the three turntable films made again
(about 120 credits at #30's price, more than the 46 left under the ceiling), so it is the boss's call.

## Site critics (fresh context each time; captures, three reference captures, DARK.md sections 4 and 9, and from round 2 the AI-slop research)

| Round | Date | Design | Usability | Creativity | Content | Weighted | Largest gap it named |
|-------|------|--------|-----------|------------|---------|----------|----------------------|
| 1 | first complete build | 6.5 | 6.5 | 7.5 | 7.5 | 6.8 | No art-directed world: a product floating on empty cream inside a stock interface kit |
| 2 | 2026-12-09 | 6.5 | 6.5 | 8.0 | 7.0 | 6.9 | The site is one moment, and that moment (the slice and the reveal) has its weakest pictures |
| 3 | 2026-12-09, after round 2's fixes | 6.5 | 7.0 | 8.0 | 7.0 | 7.0 | The phone is not one object: it changes look between pictures, and on the landing reveal and the Nectar frame it reads as a model or a drawing |

Round 3's own words: "Not proved: it is about a 7.0, not a 6, and not close to 9." Home and Slim near 8, Nectar about 5.5.
Its quick label fixes were applied after it scored (Slim's big number shows only at 5.4 mm; no edge gauge on a
phone; plainer words on four labels; a solid stone in the section drawing). Its largest gap was not: remaking every
picture from one master phone is new generation, which is the boss's call.

## Reference-only material (never shipped, never in the repo)

Four Pexels photographs of real phones were downloaded to a temp folder as the bar for the
render critic (photo ids 10902918, 37467614, 33376221, 36768426). They are other people's
photographs of real branded products: reference only.

## Blocked

- Unsplash connector: refused every call with "Your email address has not been confirmed".
  Needs Zane to confirm the account email; until then stock comes from Pexels, Pixabay,
  Mixkit and Coverr.
