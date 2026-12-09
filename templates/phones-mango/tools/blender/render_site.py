"""
Mango phone: the asset set for the site.

    blender -b --factory-startup -P render_site.py -- [--only stills,ripen,four,wallpaper,turn,sway,passes]
            [--stills hero,front] [--samples 400] [--preview]
    python export_webp.py                                   then: the shipped WebP files, from the masters

Writes, under templates/phones-mango/:

    tools/raw/blender/<still>.png                           16-bit masters: hero, edge, lens, front, four,
                                                            ripen_<finish>; and passes/ beside them
    tools/raw/blender/turn/t_000.png ...                    81 turntable masters, 1000x1400, alpha
    tools/raw/blender/sway/s_00.png ...                     35 sway masters, 660x1200, alpha, no ground
    tools/raw/sway/mark_00.png ..., glass_{00,17,34}.png    the mark's matte for each, the back glass's for three
    img/ripen/mask.png                                      the phone's coverage in the ripen stills
    img/still/screen-wallpaper.webp                         the procedural wallpaper alone, flat
    tools/raw/passes/                                       no-mark pictures and mattes for finishing
    tools/shots/phone/                                      JPEG review copies

export_webp.py turns the masters into img/still/*.webp, img/ripen/*.webp, img/turn/,
img/turn-s/ and img/sway/ (it also cleans the turntable's background, see derive.py, and
writes the sway frames again as lossless PNGs in tools/raw/sway/).

The stills use the rigs and the clean-plate method in render_stills.py: every opaque still
ends in the page's paper colour with its real shadows on it. The turntable is rendered on a
transparent film over a shadow catcher. --preview renders half-size review copies only and
leaves the site's files alone.
"""

import os
import sys
import time

from math import cos, radians

import bpy
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_phone as bp  # noqa: E402
import derive  # noqa: E402
import render_stills as rs  # noqa: E402

SITE = os.path.normpath(os.path.join(HERE, "..", "..", "img"))
RAW = rs.RAW_DIR
REVIEW = rs.REVIEW_DIR
MM = bp.MM
BACK, LONG = rs.BACK, rs.LONG
D2 = bp.BODY_D / 2

WEBP_QUALITY = 86
STILLS = ()                        # --stills: only these of the look stills (and their passes)
FINISH_ORDER = ("Ripe", "Unripe", "Stone", "Night")

TURN_FIRST, TURN_STEP, TURN_COUNT = -30.0, 1.5, 81
TURN_SIZE, TURN_SMALL = (1000, 1400), (600, 840)
TURN_FILL = 0.80
TURN_GAP = 0.004                   # the phone floats this far above the shadow catcher
TURN_PREVIEW = (0, 1, 2, 3, 20, 46, 51, 57, 62, 66, 72, 80)
# the frames each strip is set for: every fourth while the back is broad, closer as it narrows
TURN_SWEEP = tuple(range(0, 45, 4)) + (47, 50, 53, 56, 59, 61, 63, 65, 67, 69)
TURN_STRIP = 24.0                  # strength of the strips the glass turns through

SWAY_COUNT, SWAY_FIRST, SWAY_STEP, SWAY_REST = 35, 10.66, 0.7212, 17     # frame i is turned FIRST + STEP * i
SWAY_TIP = 2.29                    # after the turn, the top leans this far towards the camera (degrees)
SWAY_DISTANCE = 0.6353             # camera to the phone's centre (m), level, aimed at the centre
SWAY_SIZE, SWAY_SCALE = (660, 1200), 6.8       # pixels; pixels per mm in the plane through the centre
SWAY_PREVIEW = (0, 17, 34)
SWAY_GLASS = (0, 17, 34)           # the frames that also get a matte of the back glass
SWAY_BAND = 10.0                   # strength of the hard band the glass turns under
SWAY_OUT = os.path.normpath(os.path.join(HERE, "..", "raw", "sway"))

FAN = (("Night", -30.0), ("Stone", -10.0), ("Unripe", 10.0), ("Ripe", 30.0))   # bottom to top
FAN_PIVOT = 20.0                   # the fan turns about a point this far up each phone (mm)


def deliver(scene, rgb, name, webp):
    """The 16-bit master. export_webp.py makes the shipped WebP (at `webp`) from it."""
    rs.save_pixels(scene, rgb, os.path.join(RAW, f"{name}.png"), depth="16")


def shoot(scene, st, world, phones, name, shot, webp, preview):
    """One opaque still through the clean-plate pipeline, then delivered."""
    seconds, rgb, _ = rs.render_shot(scene, st, phones, name, 0.5 if preview else 1.0, world,
                                     prefix="p_" if preview else "", shot=shot)
    if not preview:
        deliver(scene, rgb, name, webp)
    return seconds


# --------------------------------------------------------------------------------------
# The look stills
# --------------------------------------------------------------------------------------

def render_stills(scene, st, world, phones, preview):
    for name in STILLS or ("hero", "edge", "lens", "front"):
        shoot(scene, st, world, phones, name, None, os.path.join(SITE, "still", f"{name}.webp"), preview)


# --------------------------------------------------------------------------------------
# Flat-lay: the four colourways from one camera, and their mask
# --------------------------------------------------------------------------------------

def back_cards(st, sheen=26.0):
    """What a back lying face-up needs over it: a flag for the coat to look into, one strip
    down the glass with its edge across the mark, a light for the ring just outside what the
    flat glass mirrors, and the glint in the lens coatings."""
    st.card("BackFlag", (0.0, D2, 0.0), BACK, 0.62, 1.1, 1.1, None)
    st.card("Sheen", (bp.MARK_X + 4.5, D2, 0.0), BACK, 0.52, 0.014, 0.27, sheen, edge=(0.14, 0.14), along=LONG)
    st.card("RingLight", rs.CAM_LOCAL, BACK, 0.30, 0.07, 0.11, 14.0, edge=(0.3, 0.12), along=rs.CORNER,
            offset=(0.0, 0.095))
    st.coating_light(towards=(4.0, -4.0))


def flatlay(finish):
    """The phone on its front on the paper, back up, top turned eight degrees to the right;
    the camera looks down from just off vertical, square on, so the ring shows its height
    and the picture shows those eight degrees. The same camera, pose and lights for every
    finish."""

    def shot(st, phones):
        root = phones.get(finish)
        phones.show(root)
        st.phone = root
        st.frame(1600, 2000)
        lay = D2 * MM + 0.00003
        st.pose(yaw=180 - 8, tilt=90, centre=(0.0, 0.0, lay))
        st.sweep()
        st.set_lights(shadow_azimuth=135, shadow_elevation=50)
        st.camera((0.0, 0.0, lay), 0.62, elevation=73.0, lens=100, fstop=32)
        st.fit([root], fill_h=0.78, focus=(0.0, 0.0, lay * 2))
        # the key rakes in low from the top left of the picture, well clear of the direction
        # the glass mirrors the camera along
        st.softbox("Key", 135, 35, 0.8, 0.6, 0.6, 17.0, edge=(0.4, 0.4))
        st.softbox("Fill", -40, 60, 1.2, 1.0, 1.0, 4.0, edge=(0.4, 0.4))
        back_cards(st)
        return dict(world=0.05)

    return shot


def render_ripen(scene, st, world, phones, preview):
    for finish in FINISH_ORDER:
        name = f"ripen_{finish.lower()}"
        shoot(scene, st, world, phones, name, flatlay(finish),
              os.path.join(SITE, "ripen", f"{finish.lower()}.webp"), preview)
        if finish == "Ripe" and not preview:
            # the mask is the matte of that render: the same camera, the phone's coverage
            alpha = rs.read_pixels(os.path.join(rs.PASS_DIR, f"{name}_matte.png"))[..., 3:4]
            rs.save_pixels(scene, np.repeat(alpha, 3, axis=2), os.path.join(SITE, "ripen", "mask.png"), grey=True)
            print(f"MASK coverage {float(alpha.mean()):.4f}")


# --------------------------------------------------------------------------------------
# The four finishes, fanned
# --------------------------------------------------------------------------------------

def shot_four(st, phones):
    """All four lying backs up in a flat stack, fanned about a point near their feet like a
    hand of cards, Ripe on top. Each phone lies on the one below: the fan leaves every
    lens corner uncovered, so nothing rests on a ring."""
    roots = []
    for k, (finish, angle) in enumerate(FAN):
        root = phones.get(finish)
        roots.append(root)
        st.phone = root
        height = (D2 + k * (bp.BODY_D + 0.03)) * MM + 0.00003
        st.pose(yaw=180 - angle, tilt=90, centre=(0.0, 0.0, height))
        pivot = st.world_point((0.0, 0.0, -bp.BODY_H / 2 + FAN_PIVOT))
        st.pose(yaw=180 - angle, tilt=90, centre=(-pivot.x, -pivot.y, height))
    phones.show(*roots)
    st.frame(2400, 1350)
    middle = Vector((0.0, 0.05, 0.0))
    st.target = middle
    st.sweep()
    st.set_lights(shadow_azimuth=135, shadow_elevation=50)
    st.camera(middle, 0.95, elevation=58.0, lens=85, fstop=32)
    st.fit(roots, fill_h=0.80, fill_w=0.80, focus=st.world_point((0.0, D2, 0.0)))
    st.target = middle
    st.softbox("Key", 135, 35, 0.9, 0.7, 0.7, 16.0, edge=(0.4, 0.4))
    st.softbox("Fill", -40, 60, 1.2, 1.0, 1.0, 4.0, edge=(0.4, 0.4))
    # the backs are parallel, so one flag serves them all, and the one strip that crosses
    # the top phone's mark is the only reflection: the narrow slices of the phones under it
    # keep their colour clean
    st.card("BackFlag", (0.0, D2, 0.0), BACK, 0.7, 1.5, 1.5, None)
    st.card("Sheen", (bp.MARK_X + 4.5, D2, 0.0), BACK, 0.6, 0.016, 0.30, 26.0, edge=(0.14, 0.14), along=LONG)
    for k, root in enumerate(roots):
        st.phone = root
        st.card(f"RingLight{k}", rs.CAM_LOCAL, BACK, 0.30, 0.06, 0.09, 9.0, edge=(0.3, 0.12), along=rs.CORNER,
                offset=(0.0, 0.09))
    st.coating_light(towards=(4.0, -4.0), roots=roots)
    return dict(world=0.05)


def render_four(scene, st, world, phones, preview):
    shoot(scene, st, world, phones, "four", shot_four, os.path.join(SITE, "still", "four.webp"), preview)


# --------------------------------------------------------------------------------------
# The wallpaper, flat
# --------------------------------------------------------------------------------------

def render_wallpaper(scene, st, world, phones, preview):
    px = bp.wallpaper_pixels(*bp.WALLPAPER_SIZE)
    if preview:
        rs.save_pixels(scene, rs.review_size(px), os.path.join(REVIEW, "p_screen-wallpaper.jpg"), quality=rs.REVIEW_QUALITY)
        return
    rs.save_pixels(scene, px, os.path.join(RAW, "screen-wallpaper.png"), depth="16")
    webp = os.path.join(SITE, "still", "screen-wallpaper.webp")
    rs.save_pixels(scene, px, webp, quality=WEBP_QUALITY)
    rs.save_pixels(scene, rs.review_size(px), os.path.join(REVIEW, "screen-wallpaper.jpg"), quality=rs.REVIEW_QUALITY)
    print(f"WALLPAPER {px.shape[1]}x{px.shape[0]}, {os.path.getsize(webp) / 1024:.0f} KB")


# --------------------------------------------------------------------------------------
# Turntable
# --------------------------------------------------------------------------------------

def _fresnel(angle):
    """How much of what it faces a glass surface mirrors, seen this many degrees off square."""
    return 0.04 + 0.96 * (1.0 - cos(radians(abs(angle)))) ** 5


def rig_turntable(st, phones):
    """Fixed camera and fixed lights; only the phone turns. Turn angle 0 is the back square
    to the camera, 90 the button edge."""
    root = phones.get("Ripe")
    phones.show(root)
    st.phone = root
    centre = (0.0, 0.0, rs.HALF_H + TURN_GAP)
    st.frame(*TURN_SIZE)
    st.pose(yaw=180, centre=centre)
    # the floor shows only as the shadow it catches: the glass must not mirror it, or every
    # reflection would stop halfway down the back
    st.catcher().visible_glossy = False
    st.camera(centre, 0.72, elevation=4.0, lens=135)
    st.fit([root], fill_h=TURN_FILL, centre=(False, True))
    # a shadow catcher only answers to lamps, so its light is one: small and straight
    # overhead, which keeps the shadow close under the phone at every angle
    st.lamp("CatcherLight", (0.0, 0.0, 1.5), 0.4, 60.0)
    st.softbox("Key", 55, 38, 0.8, 0.6, 0.6, 7.0, edge=(0.4, 0.4))
    st.softbox("Fill", -35, 8, 1.2, 1.0, 1.2, 2.2, edge=(0.4, 0.4))
    # A ring of strip lights for the glass alone. The back mirrors a direction that swings
    # at twice the turn, so one strip crosses it in about four frames; each of these stands
    # where the frame it is named for mirrors it down the full length of the glass and over
    # the mark, and they are spaced so the next is arriving as the last one leaves. They
    # dim as the glass turns edge-on and mirrors more of what it faces. To the metal they
    # are dark cards: a strip bright enough for glass would burn the frame out.
    glass = st.linked("TurnGlass", root, ("BackGlass", "Mark"))
    metal = st.linked("TurnMetal", root, ("Frame", "Buttons", "CameraRing"))
    print("TURN parts", sorted(ob.name for ob in root.children),
          "glass", sorted(ob.name for ob in glass.objects), "metal", sorted(ob.name for ob in metal.objects))
    for i in TURN_SWEEP:
        angle = TURN_FIRST + TURN_STEP * i
        st.pose(yaw=180 + angle, centre=centre)
        late = i > 45                  # the back is a sliver by then: a thinner, quieter strip
        st.card(f"Sweep{i:02d}", (bp.MARK_X, D2, 0.0), BACK, 0.7, 0.022 if late else 0.030, 0.40,
                TURN_STRIP * (0.6 if late else 1.0) * 0.04 / _fresnel(angle), edge=(0.18, 0.12), along=LONG,
                role=glass)
    st.pose(yaw=180, centre=centre)
    # for the metal: a grey card round the camera takes the white room off the middle of
    # the frame when it faces the lens, and one thin line beside it draws its highlight
    st.softbox("MetalGrey", 0, 10, 1.3, 1.6, 1.4, 0.3, role="reflect", edge=(0.25, 0.25))
    st.strip("RimLine", -9, 0.75, 0.025, 1.0, 9.0, lift=-0.3, edge=(0.2, 0.1), role=metal)
    # and a black flag where the front glass looks as the phone comes edge-on
    st.flag("FrontDark", 135, 0.9, 1.5, 1.4, lift=-0.4)
    # behind the phone on the other side, a grey card: turned nearly edge-on the back mirrors
    # a quarter and more of what it faces, and a white room there washes its colour out
    st.softbox("BackGrey", -140, 5, 1.3, 2.2, 1.4, 0.3, role="reflect", edge=(0.2, 0.25))
    st.coating(st.direction(30.0, 12.0))
    return root, centre


def render_turntable(scene, st, world, phones, preview):
    st.clear()
    root, centre = rig_turntable(st, phones)
    world[0].inputs["Strength"].default_value = 0.05
    world[1].inputs["Strength"].default_value = rs.ROOM
    scene.render.resolution_percentage = 100
    scene.cycles.seed = 0
    scene.cycles.use_animated_seed = False
    scene.render.use_persistent_data = True
    os.makedirs(os.path.join(RAW, "turn"), exist_ok=True)
    started = time.time()
    for i in (TURN_PREVIEW if preview else range(TURN_COUNT)):
        st.pose(yaw=180 + TURN_FIRST + TURN_STEP * i, centre=centre)
        if preview:
            raw, _ = rs.render_rgba(scene, os.path.join(rs.PASS_DIR, "turn_preview.png"))
            px = derive.clean_alpha(raw)           # as export_webp.py will ship it
            flat = px[..., :3] * px[..., 3:4] + rs.PAPER * (1.0 - px[..., 3:4])
            rs.save_pixels(scene, flat, os.path.join(REVIEW, f"p_turn_{i:03d}.jpg"), quality=rs.REVIEW_QUALITY)
            print(f"TURN frame {i}: " + derive.turn_report(raw, px))
            continue
        rs.render_rgba(scene, os.path.join(RAW, "turn", f"t_{i:03d}.png"))
    scene.render.use_persistent_data = False
    print(f"TURN time {time.time() - started:.0f} s")


TURN_OUT = os.path.normpath(os.path.join(HERE, "..", "raw", "turn"))


def render_turn_mattes(scene, st, world, phones, preview):
    """For the finishing step (tools/turn.py), from the turntable's own camera and for every
    frame: phone_NNN.png, the phone alone with no shadow under it, and mark_NNN.png, the mark
    with everything in front of it held out. Both white on black."""
    st.clear()
    root, centre = rig_turntable(st, phones)
    scene.render.resolution_percentage = 100
    scene.render.use_persistent_data = True
    os.makedirs(TURN_OUT, exist_ok=True)
    floor = [ob for ob in bpy.data.objects if ob.name.split(".")[0] == "Catcher"]
    scratch = os.path.join(rs.PASS_DIR, "turn_matte.png")
    started = time.time()
    with rs.hidden(floor):
        for i in (TURN_PREVIEW if preview else range(TURN_COUNT)):
            st.pose(yaw=180 + TURN_FIRST + TURN_STEP * i, centre=centre)
            px, _ = rs.render_rgba(scene, scratch, "8", samples=64)
            rs.save_pixels(scene, np.repeat(px[..., 3:4], 3, axis=2), os.path.join(TURN_OUT, f"phone_{i:03d}.png"),
                           grey=True)
            cover = sway_matte(scene, root, ("Mark",), os.path.join(TURN_OUT, f"mark_{i:03d}.png"))
            print(f"TURN mattes {i}: phone covers {float(px[..., 3].mean()):.4f} of the frame, mark {cover:.5f}")
    for path in (scratch, os.path.join(rs.PASS_DIR, "sway_matte.png")):
        if os.path.exists(path):
            os.remove(path)
    scene.render.use_persistent_data = False
    print(f"TURN mattes time {time.time() - started:.0f} s")


# --------------------------------------------------------------------------------------
# Sway: the landing page's phone, turning a little either way about its rest pose
# --------------------------------------------------------------------------------------

def sway_pose(st, i, centre):
    """Frame i: back to the camera, turned about the upright long axis so the button edge
    comes forward, then tipped about the camera's horizontal axis, top towards the camera."""
    yaw = SWAY_FIRST + SWAY_STEP * i
    st.phone.matrix_world = (Matrix.Translation(centre) @ Matrix.Rotation(radians(SWAY_TIP), 4, "X")
                             @ Matrix.Rotation(radians(180.0 + yaw), 4, "Z"))
    bpy.context.view_layer.update()
    st.target = Vector(centre)
    return yaw


def rig_sway(st, phones):
    """The page's own camera, fixed, and fixed lights; no floor, nothing but the phone."""
    root = phones.get("Ripe")
    phones.show(root)
    st.phone = root
    centre = Vector((0.0, 0.0, rs.HALF_H))
    st.frame(*SWAY_SIZE)
    sway_pose(st, SWAY_REST, centre)
    cam = st.camera(centre, SWAY_DISTANCE)
    cam.data.sensor_fit = "VERTICAL"
    cam.data.sensor_height = 24.0
    cam.data.lens = 12.0 * SWAY_DISTANCE / (SWAY_SIZE[1] / SWAY_SCALE / 2.0 * MM)
    bpy.context.view_layer.update()
    st.softbox("Key", -25, 30, 0.8, 0.6, 0.6, 13.0, edge=(0.4, 0.4))
    st.softbox("Fill", 55, 6, 1.2, 1.0, 1.2, 3.0, edge=(0.4, 0.4))
    glass = st.linked("SwayGlass", root, ("BackGlass", "Mark"))
    satin = st.linked("SwaySatin", root, ("BackGlass",))
    metal = st.linked("SwayMetal", root, ("Frame", "Buttons", "ButtonEdges", "CameraRing", "RingChamfer",
                                          "AntennaLines"))
    # The glass: one hard-edged band, a hand's width from the back so that the whole sway
    # slides it from one side of the glass to the other and its edge stays crisp in the
    # coat; behind it a broad soft sheen, so the glass beside the band is never flat. The
    # sheen is for the satin glass alone: the polished mark mirrors the dark behind it and
    # sits deeper in colour than the glass round it, until the band crosses it.
    st.card("Sheen", (0.0, D2, 0.0), BACK, 0.6, 0.9, 0.9, 2.0, edge=(0.45, 0.45), role=satin)
    st.card("Band", (-3.0, D2, 0.0), BACK, 0.07, 0.0245, 0.26, SWAY_BAND, edge=(0.0, 0.10), along=LONG, roll=8.0,
            role=glass)
    # The lens: the cover glass mirrors the dark behind those cards, so the stacked elements
    # show through it; the coatings' own glint is set for the rest pose.
    st.coating_light(towards=(-5.0, 5.0), strength=0.25)
    # The metal: one thin line it carries all the way through the sway, a softer light
    # nearer the glass, black behind it where the edge turns away (which is what draws it
    # against the paper), a line along the top, and grey behind the far edge.
    st.strip("RimLine", 102, 0.75, 0.08, 1.2, 9.0, lift=-0.5, edge=(0.2, 0.1), role=metal)
    st.softbox("MetalKey", 62, 4, 0.8, 0.45, 1.2, 3.0, role=metal, edge=(0.3, 0.2))
    st.flag("SideDark", 148, 0.9, 1.5, 1.4, lift=-0.6)
    st.softbox("TopLine", 0, 80, 0.8, 0.7, 0.25, 5.0, role=metal, edge=(0.3, 0.3))
    st.softbox("BackGrey", -140, 5, 1.3, 2.2, 1.4, 0.3, role="reflect", edge=(0.2, 0.25))
    return root, centre


def sway_matte(scene, root, parts, path):
    """White where these parts of the phone show from the camera, black elsewhere: the rest
    of the phone is held out, so whatever stands in front of them is cut from the matte."""
    lit = [ob for ob in root.children if ob.name.split(".")[0] in parts]
    rest = [ob for ob in root.children if ob not in lit and ob.type == "MESH"]
    own = [(ob, list(ob.data.materials)) for ob in lit]
    for ob in lit:
        for k in range(len(ob.data.materials)):
            ob.data.materials[k] = _white()
    for ob in rest:
        ob.is_holdout = True
    px, _ = rs.render_rgba(scene, os.path.join(rs.PASS_DIR, "sway_matte.png"), "8", samples=96)
    for ob in rest:
        ob.is_holdout = False
    for ob, mats in own:
        for k, mat in enumerate(mats):
            ob.data.materials[k] = mat
    rs.save_pixels(scene, np.repeat(px[..., 3:4], 3, axis=2), path, grey=True)
    return float(px[..., 3].mean())


def sway_where(scene, st, i):
    """Where the phone's centre, lens and mark fall in frame i, in pixels from the top left."""
    pts = np.array([list(st.world_point(p)) for p in ((0.0, 0.0, 0.0), rs.CAM_LOCAL, rs.MARK_LOCAL)])
    x, y, _, _, _ = rs.project(scene, st.cam, pts)
    bx, by, _, _, _ = rs.project(scene, st.cam, rs.body_points([st.phone]))
    w, h = SWAY_SIZE
    spots = ", ".join(f"{n} ({x[k] * w:.1f}, {(1 - y[k]) * h:.1f})" for k, n in enumerate(("centre", "lens", "mark")))
    return (f"{spots}; body x {bx.min() * w:.1f} to {bx.max() * w:.1f}, y {(1 - by.max()) * h:.1f} to "
            f"{(1 - by.min()) * h:.1f}")


def render_sway(scene, st, world, phones, preview):
    st.clear()
    root, centre = rig_sway(st, phones)
    world[0].inputs["Strength"].default_value = 0.05
    world[1].inputs["Strength"].default_value = rs.ROOM
    scene.render.resolution_percentage = 100
    scene.cycles.seed = 0
    scene.cycles.use_animated_seed = False
    scene.render.use_persistent_data = True
    os.makedirs(os.path.join(RAW, "sway"), exist_ok=True)
    os.makedirs(SWAY_OUT, exist_ok=True)
    cam = st.cam
    print(f"SWAY camera at {tuple(round(v * 1000, 2) for v in cam.location)} mm, phone centre at "
          f"{tuple(round(v * 1000, 2) for v in centre)} mm, vertical field of view "
          f"{np.degrees(cam.data.angle_y):.4f} degrees, lens {cam.data.lens:.3f} mm on a {cam.data.sensor_height:.0f} mm gate")
    times = []
    for i in (SWAY_PREVIEW if preview else range(SWAY_COUNT)):
        yaw = sway_pose(st, i, centre)
        if preview:
            raw, secs = rs.render_rgba(scene, os.path.join(rs.PASS_DIR, "sway_preview.png"))
            flat = raw[..., :3] * raw[..., 3:4] + rs.PAPER * (1.0 - raw[..., 3:4])
            rs.save_pixels(scene, flat, os.path.join(REVIEW, f"p_sway_{i:02d}.jpg"), quality=95)
        else:
            _, secs = rs.render_rgba(scene, os.path.join(RAW, "sway", f"s_{i:02d}.png"))
        times.append(secs)
        print(f"SWAY frame {i}: yaw {yaw:.4f}, {secs:.1f} s; " + sway_where(scene, st, i))
    if not preview:
        for i in range(SWAY_COUNT):
            sway_pose(st, i, centre)
            cover = sway_matte(scene, root, ("Mark",), os.path.join(SWAY_OUT, f"mark_{i:02d}.png"))
            if i in SWAY_GLASS:
                glass = sway_matte(scene, root, ("BackGlass", "Mark"), os.path.join(SWAY_OUT, f"glass_{i:02d}.png"))
                print(f"SWAY mattes {i}: mark covers {cover:.5f} of the frame, back glass {glass:.4f}")
        os.remove(os.path.join(rs.PASS_DIR, "sway_matte.png"))
    scene.render.use_persistent_data = False
    print(f"SWAY {len(times)} frames: {sum(times) / len(times):.1f} s each, {min(times):.1f} to {max(times):.1f}")


# --------------------------------------------------------------------------------------
# Passes for the finishing step: no mark, the mark's matte, the phone's matte
# --------------------------------------------------------------------------------------

FINISHING = os.path.normpath(os.path.join(HERE, "..", "raw", "passes"))
MARK_SEEN = 0.0003                 # the mark counts as in view when it covers more of the frame than this
FINISHING_STILLS = (("hero", "hero", None), ("edge", "edge", None), ("lens", "lens", None),
                    ("front", "front", None), ("four", "four", shot_four), ("ripe", "ripen_ripe", flatlay("Ripe")))


def _white():
    mat = bpy.data.materials.get("MatteWhite")
    if mat is None:
        mat = bpy.data.materials.new("MatteWhite")
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        emit = nt.nodes.new("ShaderNodeEmission")
        nt.links.new(emit.outputs[0], out.inputs["Surface"])
    return mat


def render_passes(scene, st, world, phones, preview):
    """For each still that goes on to the finishing step, from its own camera and at its own
    size: <still>_phonematte.png (the phone white on black), <still>_markmatte.png (the mark
    white on black, everything in front of it held out) and <still>_nomark.png (the finished
    still with no mark on the back). Where the mark cannot be seen there is no mark matte
    and the no-mark picture is a copy of the master. Run after the stills: it sets each shot
    up again exactly, from the set-light trim kept beside the passes."""
    import shutil
    if preview:
        return
    os.makedirs(FINISHING, exist_ok=True)
    for key, name, shot in FINISHING_STILLS:
        if STILLS and key not in STILLS:
            continue
        st.clear()
        settings = (shot or rs.SHOTS[name])(st, phones)
        world[0].inputs["Strength"].default_value = settings["world"]
        world[1].inputs["Strength"].default_value = settings.get("room", rs.ROOM)
        scene.render.resolution_percentage = 100
        base = os.path.join(rs.PASS_DIR, name)
        with open(base + "_set.txt", encoding="utf-8") as fh:
            st.scale_set(float(fh.read()))
        things = rs.subject(st, phones)
        marks = [ob for ob in things if ob.name.split(".")[0] == "Mark"]
        scratch = base + "_finishing.png"

        with rs.hidden([st.backdrop] + st.props):
            px, _ = rs.render_rgba(scene, scratch, "8", samples=128)
        rs.save_pixels(scene, np.repeat(px[..., 3:4], 3, axis=2), os.path.join(FINISHING, f"{key}_phonematte.png"),
                       grey=True)

        own = [(ob, ob.data.materials[0]) for ob in marks]
        rest = [ob for ob in things if ob not in marks]
        for ob in marks:
            ob.data.materials[0] = _white()
        for ob in rest:
            ob.is_holdout = True
        with rs.hidden([st.backdrop]):
            px, _ = rs.render_rgba(scene, scratch, "8", samples=128)
        for ob in rest:
            ob.is_holdout = False
        for ob, mat in own:
            ob.data.materials[0] = mat
        os.remove(scratch)
        mark = px[..., 3:4]

        nomark = os.path.join(FINISHING, f"{key}_nomark.png")
        if float(mark.mean()) > MARK_SEEN:
            rs.save_pixels(scene, np.repeat(mark, 3, axis=2), os.path.join(FINISHING, f"{key}_markmatte.png"), grey=True)
            with rs.hidden(marks):
                picture, _ = rs.render_rgba(scene, base + "_nomark_rgba.png")
            rgb = rs.compose(picture, rs.read_pixels(base + "_plate.png"), rs.read_pixels(base + "_matte.png"),
                             settings)
            rs.save_pixels(scene, rs.finish(rgb, settings, seed=sum(map(ord, name))), nomark, depth="16")
            print(f"PASSES {key}: phone matte, mark matte (coverage {float(mark.mean()):.5f}), no-mark render")
        else:
            rs.save_pixels(scene, np.zeros_like(np.repeat(mark, 3, axis=2)), os.path.join(FINISHING, f"{key}_markmatte.png"),
                           grey=True)
            shutil.copyfile(os.path.join(RAW, f"{name}.png"), nomark)
            print(f"PASSES {key}: phone matte; the mark is not in view (coverage {float(mark.mean()):.5f}), so its "
                  f"matte is black and the no-mark picture is the master")


# --------------------------------------------------------------------------------------

JOBS = {"stills": render_stills, "ripen": render_ripen, "four": render_four, "wallpaper": render_wallpaper,
        "turn": render_turntable, "turnmattes": render_turn_mattes, "sway": render_sway, "passes": render_passes}


def _arguments():
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", default="stills,ripen,four,wallpaper,turn,passes")
    parser.add_argument("--samples", type=int, default=400)
    parser.add_argument("--preview", action="store_true")
    parser.add_argument("--stills", default="")
    return parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])


def main():
    global STILLS
    args = _arguments()
    STILLS = tuple(n.strip() for n in args.stills.split(",") if n.strip())
    for folder in (RAW, rs.PASS_DIR, REVIEW, *(os.path.join(SITE, d) for d in ("turn", "turn-s", "ripen", "still"))):
        os.makedirs(folder, exist_ok=True)
    bp.clear_scene()
    scene = bpy.context.scene
    device = rs.setup_cycles(scene, args.samples)
    world = rs.setup_world(scene)
    phones = rs.Phones(scene)
    studio = rs.Studio(scene, phones.get("Ripe"))
    if not bp.bible_check():
        raise SystemExit("the build has drifted from the bible")
    for job in args.only.split(","):
        started = time.time()
        JOBS[job.strip()](scene, studio, world, phones, args.preview)
        print(f"JOB {job.strip()}: {time.time() - started:.0f} s on {device}")


if __name__ == "__main__":
    main()
