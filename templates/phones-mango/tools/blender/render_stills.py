"""
Mango phone: the studio kit and the four look stills.

    blender -b --factory-startup -P render_stills.py -- [--shots hero,lens,edge,front,back_check]
            [--scale 1.0] [--samples 400]

Builds the phone with build_phone.py, then for each shot poses it on a seamless paper
sweep, sets a camera and a light rig, and renders with Cycles. The phone always rests on
something: it lies on the surface or leans on a paper block, and its shadow is the real one.

The page behind the pictures is one flat colour, so each still is rendered three times:
the picture, a clean plate of the empty set under the same lights, and a matte of the phone
and its props. Dividing the set by its own clean plate leaves the paper at exactly the
page's colour wherever nothing falls on it, and keeps every shadow and reflection that does.

Outputs per shot:
    tools/raw/blender/passes/r2_<shot>_*.png   the three passes as they left Cycles
    tools/shots/phone/r2_<shot>.jpg            review copy, longest side 1600, quality 88

render_site.py uses the same rigs for the shipped files.

The rig is mesh emitters and a plain warm world; no image-based light. It is built the
way a table-top set is:

  set lights     light the sweep only, and are what the phone's shadow is cast from
  phone lights   light the phone only, so the subject is shaped without touching the set
  reflectors     show only in the phone's reflections: strips for metal, cards for glass
  flags          black cards, also reflection-only, that keep the glass's colour clean

Azimuth 0 points from the phone at the camera; positive swings to camera left. Cards are
placed by mirroring the camera in a named face of the phone, so a highlight lands where
it is asked for and stays there if the pose changes.
"""

import os
import sys
import time
from math import atan2, cos, pi, radians, sin, tan

import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_phone as bp  # noqa: E402

TOOLS = os.path.normpath(os.path.join(HERE, ".."))
RAW_DIR = os.path.join(TOOLS, "raw", "blender")
PASS_DIR = os.path.join(RAW_DIR, "passes")
REVIEW_DIR = os.path.join(TOOLS, "shots", "phone")

BACKDROP_HEX = "F4F1EA"
PAPER = np.array([int(BACKDROP_HEX[i:i + 2], 16) / 255.0 for i in (0, 2, 4)])
EDGE_CLEAR = 0.06                      # this much of the frame on every side is exactly paper
EDGE_RAMP = 0.03                       # and the picture fades in over this much more
LIGHT_COLOUR = (1.0, 0.975, 0.945)     # a slightly warm white on the phone
SET_COLOUR = (1.0, 1.0, 1.0)           # neutral on the sweep and in every reflector, so the
                                       # champagne metal reads as its own colour; nothing in
                                       # the rig is cooler than this
WORLD_COLOUR = (1.0, 0.955, 0.90)
ROOM = 0.9                             # what the phone's reflections see where no card stands:
                                       # the white walls of a studio, not a black void
# Khronos PBR Neutral rather than AgX: it leaves the bible's gold and blush at their own
# hue and saturation and only rolls off the highlights, where AgX pulls both towards pastel.
VIEW_TRANSFORM = "Khronos PBR Neutral"
SCREEN_IMAGE = os.path.join(TOOLS, "raw", "nectar", "nectar-screen.png")   # the live screen, captured
SCREEN_GLASS = 0.958                   # what the cover glass lets through, square on
bp.WALLPAPER_IMAGE = SCREEN_IMAGE      # the display is mapped for it, edge to edge
LOOK = "None"
GRAIN = 0.005                          # sigma of the film grain, in display units
REVIEW_LONG_SIDE = 1600
REVIEW_QUALITY = 88
MM = bp.MM

BACK = Vector((0, 1, 0))
FRONT = Vector((0, -1, 0))
HALF_H = bp.BODY_H / 2 * MM
LONG = (0.0, 0.0, 1.0)                 # the phone's long axis, for cards that run its length
CAM_LOCAL = (bp.CAM_X, bp.BODY_D / 2 + bp.RING_HEIGHT, bp.CAM_Z)
MARK_LOCAL = (bp.MARK_X, bp.BODY_D / 2, bp.MARK_Z)
CORNER = (1.0, 0.0, 1.0)               # from the lens out towards the phone's nearest corner


# --------------------------------------------------------------------------------------
# Renderer
# --------------------------------------------------------------------------------------

def setup_cycles(scene, samples):
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    device = "CPU"
    for kind in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = kind
            prefs.get_devices()
        except Exception:
            continue
        if any(d.type == kind for d in prefs.devices):
            for d in prefs.devices:
                d.use = d.type == kind
            device = kind
            break
    c = scene.cycles
    c.device = "GPU" if device != "CPU" else "CPU"
    c.samples = samples
    c.use_adaptive_sampling = True
    c.adaptive_threshold = 0.004
    c.use_denoising = True
    c.denoiser = "OPENIMAGEDENOISE"
    c.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    try:
        c.denoising_use_gpu = device != "CPU"
    except Exception:
        pass
    c.max_bounces = 28
    c.diffuse_bounces = 4
    c.glossy_bounces = 8
    c.transmission_bounces = 16
    c.transparent_max_bounces = 24
    c.caustics_reflective = False
    c.caustics_refractive = True
    c.blur_glossy = 0.3
    c.sample_clamp_indirect = 10.0
    scene.render.film_transparent = True
    scene.view_settings.view_transform = VIEW_TRANSFORM
    scene.view_settings.look = LOOK
    scene.display_settings.display_device = "sRGB"
    print(f"RENDER DEVICE {device}: {[d.name for d in prefs.devices if d.use]}")
    return device


def setup_world(scene):
    """A dim warm ambient for diffuse light, and a plain white room seen only by glossy
    rays. Returns the two background nodes (ambient, room)."""
    world = bpy.data.worlds.new("Studio")
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    ambient = nt.nodes.new("ShaderNodeBackground")
    ambient.inputs["Color"].default_value = (*WORLD_COLOUR, 1.0)
    room = nt.nodes.new("ShaderNodeBackground")
    room.inputs["Color"].default_value = (*SET_COLOUR, 1.0)
    room.inputs["Strength"].default_value = ROOM
    path = nt.nodes.new("ShaderNodeLightPath")
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(path.outputs["Is Glossy Ray"], mix.inputs[0])
    nt.links.new(ambient.outputs[0], mix.inputs[1])
    nt.links.new(room.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    scene.world = world
    return ambient, room


# --------------------------------------------------------------------------------------
# Studio kit
# --------------------------------------------------------------------------------------

def emitter_material(name, strength, colour, edge, ramp):
    """One-sided emission that falls off smoothly towards the panel's edges (edge is the
    soft fraction in u and v) and can ramp along v from ramp[0] at the foot to ramp[1]."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs["Color"].default_value = (*colour, 1.0)
    coord = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(coord.outputs["UV"], sep.inputs[0])

    def smooth(socket, lo, hi, to_min=0.0, to_max=1.0):
        node = nt.nodes.new("ShaderNodeMapRange")
        node.interpolation_type = "SMOOTHSTEP"
        node.inputs["From Min"].default_value = lo
        node.inputs["From Max"].default_value = hi
        node.inputs["To Min"].default_value = to_min
        node.inputs["To Max"].default_value = to_max
        nt.links.new(socket, node.inputs["Value"])
        return node.outputs["Result"]

    def product(a, b):
        node = nt.nodes.new("ShaderNodeMath")
        node.operation = "MULTIPLY"
        nt.links.new(a, node.inputs[0])
        if isinstance(b, float):
            node.inputs[1].default_value = b
        else:
            nt.links.new(b, node.inputs[1])
        return node.outputs[0]

    geo = nt.nodes.new("ShaderNodeNewGeometry")
    front = nt.nodes.new("ShaderNodeMath")
    front.operation = "SUBTRACT"
    front.inputs[0].default_value = 1.0
    nt.links.new(geo.outputs["Backfacing"], front.inputs[1])
    value = front.outputs[0]
    for socket, soft in ((sep.outputs["X"], edge[0]), (sep.outputs["Y"], edge[1])):
        if soft > 0:
            value = product(value, product(smooth(socket, 0.0, soft), smooth(socket, 1.0, 1.0 - soft)))
    if ramp != (1.0, 1.0):
        value = product(value, smooth(sep.outputs["Y"], 0.0, 1.0, ramp[0], ramp[1]))
    gain = nt.nodes.new("ShaderNodeMath")
    gain.name = "Gain"
    gain.operation = "MULTIPLY"
    gain.inputs[1].default_value = float(strength)
    nt.links.new(value, gain.inputs[0])
    nt.links.new(gain.outputs[0], emit.inputs["Strength"])
    nt.links.new(emit.outputs[0], out.inputs["Surface"])
    return mat


def flag_material():
    return plain_material("Flag", (0.002, 0.002, 0.002), 1.0, 0.0)


def plain_material(name, colour, roughness=0.9, specular=0.1):
    mat = bpy.data.materials.get(name)
    if mat is None:
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes["Principled BSDF"]
        bsdf.inputs["Base Color"].default_value = (*colour, 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Specular IOR Level"].default_value = specular
    return mat


class Phones:
    """Every finish that has been asked for, built once, all in one collection."""

    def __init__(self, scene):
        self.collection = bpy.data.collections.new("Phones")
        scene.collection.children.link(self.collection)
        self.roots = {}

    def get(self, finish="Ripe", screen=False, copy=0):
        key = (finish, screen, copy)
        if key not in self.roots:
            self.roots[key] = bp.build_phone(finish, "hero", "cycles", self.collection, screen)
        return self.roots[key]

    def show(self, *roots):
        """Render these phones and no others."""
        for root in self.roots.values():
            for ob in root.children:
                ob.hide_render = root not in roots


def body_points(roots):
    """World positions of the vertices that make the silhouette, as an N x 3 array."""
    out = []
    for root in roots:
        for ob in root.children:
            if ob.name.split(".")[0] in ("BackGlass", "FrontGlass", "Frame", "CameraRing", "Buttons"):
                co = np.empty(len(ob.data.vertices) * 3)
                ob.data.vertices.foreach_get("co", co)
                m = np.array(ob.matrix_world)
                out.append(co.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3])
    return np.concatenate(out)


def project(scene, cam, pts):
    """Frame coordinates (0..1 across, 0..1 up) and depth of world points, plus the frame's
    width and height at unit depth. Perspective cameras only."""
    inv = np.array(cam.matrix_world.inverted())
    p = pts @ inv[:3, :3].T + inv[:3, 3]
    frame = cam.data.view_frame(scene=scene)
    xs = [c.x / -c.z for c in frame]
    ys = [c.y / -c.z for c in frame]
    x = (p[:, 0] / -p[:, 2] - min(xs)) / (max(xs) - min(xs))
    y = (p[:, 1] / -p[:, 2] - min(ys)) / (max(ys) - min(ys))
    return x, y, -p[:, 2], max(xs) - min(xs), max(ys) - min(ys)


class Studio:
    def __init__(self, scene, phone):
        self.scene, self.phone = scene, phone
        self.kit = []
        self.cam = None
        self.backdrop = None                # the sweep, hidden for the matte render
        self.props = []                     # things that stand on it, hidden for the plate render
        self.set_emitters = []              # the lights on the sweep, scaled to bring it to paper
        self.target = Vector((0, 0, 0))
        self.set_collection = bpy.data.collections.new("Set")
        scene.collection.children.link(self.set_collection)

    def clear(self):
        for ob in self.kit:
            data = ob.data
            bpy.data.objects.remove(ob, do_unlink=True)
            if isinstance(data, bpy.types.Mesh):
                bpy.data.meshes.remove(data)
        self.kit = []
        self.cam = None
        self.backdrop = None
        self.props = []
        self.set_emitters = []

    def frame(self, width, height):
        """Set the picture size; do this before the camera, which is fitted to it."""
        self.scene.render.resolution_x, self.scene.render.resolution_y = width, height
        self.scene.render.resolution_percentage = 100

    # -- phone
    def pose(self, yaw, tilt=0.0, roll=0.0, centre=(0.0, 0.0, HALF_H)):
        self.phone.rotation_mode = "XYZ"
        self.phone.rotation_euler = Euler((radians(tilt), radians(roll), radians(yaw)), "XYZ")
        self.phone.location = Vector(centre)
        bpy.context.view_layer.update()
        self.target = Vector(centre)

    def rest(self, gap=0.00002):
        """Move the posed phone straight up or down until its lowest point is on the floor."""
        bpy.context.view_layer.update()
        self.phone.location.z += gap - float(body_points([self.phone])[:, 2].min())
        bpy.context.view_layer.update()
        self.target = self.phone.location.copy()

    def world_point(self, local_mm):
        return self.phone.matrix_world @ (Vector(local_mm) * MM)

    def world_normal(self, local):
        return (self.phone.matrix_world.to_3x3() @ Vector(local)).normalized()

    # -- camera
    def camera(self, target, distance, elevation=0.0, azimuth=0.0, lens=100.0, fstop=None,
               focus=None, ortho_scale=None):
        data = bpy.data.cameras.new("Camera")
        data.sensor_width = 36.0
        data.lens = lens
        data.clip_start, data.clip_end = 0.01, 50.0
        if ortho_scale:
            data.type = "ORTHO"
            data.ortho_scale = ortho_scale
        cam = bpy.data.objects.new("Camera", data)
        target = Vector(target)
        cam.location = target + self.direction(azimuth, elevation) * distance
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
        if fstop:
            data.dof.use_dof = True
            data.dof.aperture_fstop = fstop
            data.dof.aperture_blades = 9
            data.dof.focus_distance = (Vector(focus if focus is not None else target) - cam.location).length
        self.scene.collection.objects.link(cam)
        self.scene.camera = cam
        self.kit.append(cam)
        self.cam = cam
        bpy.context.view_layer.update()
        return cam

    def fit(self, roots, fill_h=None, fill_w=None, centre=(True, True), shift=(0.0, 0.0), focus=None):
        """Slide the camera, without turning it, until the phones fill the asked fraction of
        the frame and sit centred, plus `shift` in frame fractions. Then set the focus."""
        cam = self.cam
        for _ in range(6):
            bpy.context.view_layer.update()
            x, y, z, fw, fh = project(self.scene, cam, body_points(roots))
            depth = float(z.mean())
            cx, cy = (x.min() + x.max()) / 2 - shift[0], (y.min() + y.max()) / 2 - shift[1]
            ratio = max((y.max() - y.min()) / fill_h if fill_h else 0.0,
                        (x.max() - x.min()) / fill_w if fill_w else 0.0)
            cam.location += cam.matrix_world.to_3x3() @ Vector((
                (cx - 0.5) * fw * depth if centre[0] else 0.0,
                (cy - 0.5) * fh * depth if centre[1] else 0.0,
                depth * (ratio - 1.0) if ratio else 0.0))
        bpy.context.view_layer.update()
        if focus is not None:
            cam.data.dof.focus_distance = (Vector(focus) - cam.matrix_world.translation).length

    @staticmethod
    def direction(azimuth, elevation=0.0):
        a, e = radians(azimuth), radians(elevation)
        return Vector((-sin(a) * cos(e), -cos(a) * cos(e), sin(e)))

    # -- panels
    def _plane(self, name, location, aim, width, height, roll, material, role):
        """role: 'set' lights the sweep only, 'phone' the phone only, 'all' both,
        'reflect' shows in the phone's reflections only."""
        me = bpy.data.meshes.new(name)
        w, h = width / 2, height / 2
        me.from_pydata([(-w, -h, 0), (w, -h, 0), (w, h, 0), (-w, h, 0)], [], [(0, 1, 2, 3)])
        layer = me.uv_layers.new(name="UVMap")
        for loop, uv in zip(me.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
            layer.data[loop.index].uv = uv
        me.materials.append(material)
        ob = bpy.data.objects.new(name, me)
        ob.location = Vector(location)
        ob.rotation_euler = (Vector(aim) - Vector(location)).to_track_quat("Z", "Y").to_euler()
        if roll:
            ob.rotation_euler.rotate_axis("Z", radians(roll))
        ob.visible_camera = False
        ob.visible_shadow = False           # panels never shade each other or the set
        ob.visible_diffuse = role in ("set", "phone", "all")
        if role == "set":
            ob.visible_glossy = False       # set lights stay out of the phone's reflections
            ob.light_linking.receiver_collection = self.set_collection
            self.set_emitters.append(ob)
        elif role in ("phone", "reflect"):
            ob.light_linking.receiver_collection = self.phone.users_collection[0]
        elif isinstance(role, bpy.types.Collection):
            ob.light_linking.receiver_collection = role     # a reflection for those parts alone
        self.scene.collection.objects.link(ob)
        self.kit.append(ob)
        return ob

    def softbox(self, name, azimuth, elevation, distance, width, height, strength, aim=None,
                edge=(0.3, 0.3), ramp=(1.0, 1.0), roll=0.0, role="phone", colour=LIGHT_COLOUR):
        aim = self.target if aim is None else Vector(aim)
        location = aim + self.direction(azimuth, elevation) * distance
        mat = emitter_material(name, strength, colour, edge, ramp)
        return self._plane(name, location, aim, width, height, roll, mat, role)

    def linked(self, name, root, parts):
        """A collection holding some of one phone's parts by name. Given as the role of a
        strip or card, only those parts show that light in their reflections; to the rest
        of the phone it is a dark card."""
        col = bpy.data.collections.get(name) or bpy.data.collections.new(name)
        for ob in list(col.objects):
            col.objects.unlink(ob)
        for ob in root.children:
            if ob.name.split(".")[0] in parts:
                col.objects.link(ob)
        return col

    def _standing(self, name, azimuth, distance, width, height, lift, material, role="reflect"):
        foot = Vector((self.target.x, self.target.y, 0.0)) + self.direction(azimuth) * distance
        mid = foot + Vector((0, 0, lift + height / 2))
        aim = Vector((self.target.x, self.target.y, mid.z))
        return self._plane(name, mid, aim, width, height, 0.0, material, role)

    def strip(self, name, azimuth, distance, width, height, strength, lift=0.0, edge=(0.3, 0.1),
              role="reflect"):
        """A tall reflection-only strip light standing on the floor, facing the phone."""
        mat = emitter_material(name, strength, SET_COLOUR, edge, (1.0, 1.0))
        return self._standing(name, azimuth, distance, width, height, lift, mat, role)

    def flag(self, name, azimuth, distance, width, height, lift=0.0):
        """A tall black card standing on the floor, seen only in the phone's reflections."""
        return self._standing(name, azimuth, distance, width, height, lift, flag_material())

    def floor_flag(self, name, azimuth, distance, width, depth, slide=0.0):
        """A black card lying on the floor, seen only in the phone's reflections. Its depth
        runs out along azimuth from the phone; slide moves it sideways."""
        along = self.direction(azimuth)
        across = Vector((-along.y, along.x, 0.0))
        centre = Vector((self.target.x, self.target.y, 0.0005)) + along * distance + across * slide
        return self._plane(name, centre, centre + Vector((0.0, 0.0, 1.0)), width, depth,
                           180.0 - azimuth, flag_material(), "reflect")

    def card(self, name, local_mm, local_normal, distance, width, height, strength,
             edge=(0.3, 0.3), ramp=(1.0, 1.0), roll=0.0, offset=(0.0, 0.0), along=None, role="reflect"):
        """A reflection-only emitter placed where the camera sees it mirrored in the phone
        face through local_mm; with no strength it is a black flag instead. offset slides
        it in its own plane (metres), so an edge of the card can be laid across the spot.
        along is a direction in the phone's own axes that the card's height should follow:
        a card along the phone's long axis mirrors as a stripe down the length of the glass.
        along="up" stands the card upright as the picture shows it, and offset is then
        (right, up) in the picture."""
        p = self.world_point(local_mm)
        n = self.world_normal(local_normal)
        if self.cam.data.type == "ORTHO":
            d = (self.cam.matrix_world.to_3x3() @ Vector((0, 0, -1))).normalized()
        else:
            d = (p - self.cam.matrix_world.translation).normalized()
        r = d - 2 * d.dot(n) * n
        mat = emitter_material(name, strength, SET_COLOUR, edge, ramp) if strength else flag_material()
        ob = self._plane(name, p + r * distance, p, width, height, 0.0 if along else roll, mat, role)
        if along is not None:
            z = (p - ob.location).normalized()
            if along == "up":
                up = self.cam.matrix_world.to_3x3() @ Vector((0.0, 1.0, 0.0))
                d = up - 2 * up.dot(n) * n
                offset = (-offset[0], offset[1])
            else:
                d = self.world_normal(along)
            y = (d - d.dot(z) * z).normalized()
            ob.rotation_euler = Matrix((y.cross(z), y, z)).transposed().to_euler()
            if roll:
                ob.rotation_euler.rotate_axis("Z", radians(roll))
        bpy.context.view_layer.update()
        ob.location += ob.matrix_world.to_3x3() @ Vector((offset[0], offset[1], 0.0))
        return ob

    # -- lens coatings
    def coating(self, light, strength=0.2, inner=0.3, outer=5.0, roots=None):
        """Turn on the glint in the lens coatings: a soft source in world direction light,
        seen only by the coated elements, its core and fall-off in degrees."""
        light = Vector(light).normalized()
        for root in roots or [self.phone]:
            for ob in root.children:
                if ob.name.startswith("Lens_"):
                    nodes = ob.data.materials[0].node_tree.nodes
                    for k in range(3):
                        nodes["CoatLight"].inputs[k].default_value = light[k]
                    nodes["CoatGain"].inputs[1].default_value = strength
                    nodes["CoatSpot"].inputs["From Min"].default_value = cos(radians(outer))
                    nodes["CoatSpot"].inputs["From Max"].default_value = cos(radians(inner))

    def coating_light(self, towards=(-5.0, 5.0), strength=0.2, inner=0.3, outer=5.0, roots=None):
        """Aim that glint a few degrees (right, up, as the picture shows it) off the line
        along which the cover glass mirrors the camera, so it lands on the curved elements
        to that side of their centre."""
        axes = self.cam.matrix_world.to_3x3()
        n = self.world_normal(BACK)

        def mirror(v):
            return v - 2 * v.dot(n) * n

        d = (self.world_point(CAM_LOCAL) - self.cam.matrix_world.translation).normalized()
        light = (mirror(d) + mirror(axes @ Vector((1.0, 0.0, 0.0))) * tan(radians(towards[0]))
                 + mirror(axes @ Vector((0.0, 1.0, 0.0))) * tan(radians(towards[1])))
        self.coating(light, strength, inner, outer, roots)

    # -- props
    def block(self, centre, size, yaw, edge=3.0, corner=6.0):
        """A plain paper block standing on the floor: centre (x, y) in metres, yaw in radians,
        size (width, depth, height) and the edge and plan-corner radii in millimetres."""
        w, d, h = size
        skeleton = []
        for k, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
            for i in range(9):
                t = pi / 2 * (k + i / 8)
                skeleton.append((sx * (w / 2 - corner) + corner * cos(t), sy * (d / 2 - corner) + corner * sin(t),
                                 cos(t), sin(t)))
        wall = [(0.0, 0.0, 1.0, 0.0), (0.0, h - edge, 1.0, 0.0)]
        roll = [(-edge + edge * cos(a), h - edge + edge * sin(a), cos(a), sin(a))
                for a in (pi / 2 * i / 10 for i in range(11))]
        mb = bp.MeshBuilder()
        grids = bp.sweep(mb, bp.Basis((0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1)), skeleton, [wall, roll])
        mb.face(*[col[-1] for col in grids[-1]])
        holder = bpy.data.objects.new("BlockRoot", None)
        holder.location = (centre[0], centre[1], 0.0)
        holder.rotation_euler = (0.0, 0.0, yaw)
        self.set_collection.objects.link(holder)
        self.kit.append(holder)
        ob = mb.to_object("Block", plain_material("Backdrop", bp.hex_linear(BACKDROP_HEX), 0.9, 0.15), holder)
        self.kit.append(ob)
        self.props.append(ob)
        bpy.context.view_layer.update()
        return ob

    def lean_block(self, face, size, side=0.0, edge=3.0, corner=6.0):
        """Stand a block behind the tilted phone so the rounded top edge of its near side
        touches the given glass face (FRONT or BACK). side slides it along the phone's
        width, in metres. The phone is leaning on it, not hovering in front of it."""
        w, d, h = (v * MM for v in size)
        rb = edge * MM
        n = self.world_normal(face)
        u = Vector((n.x, n.y, 0.0)).normalized()
        p0 = self.world_point(Vector(face) * (bp.BODY_D / 2))
        cos_t, sin_t = n.dot(u), -n.z
        near = p0.dot(u) - rb + (rb + (h - rb - p0.z) * sin_t) / cos_t
        centre = u * (near + d / 2) + Vector((-u.y, u.x, 0.0)) * side
        return self.block((centre.x, centre.y), size, atan2(-u.x, u.y), edge, corner)

    def lamp(self, name, location, size, watts):
        """A round area lamp over the set, shining straight down. A shadow catcher measures
        its shadow against lamps and the world only (light from mesh emitters does not
        count for it), so the catcher's light has to be one of these."""
        data = bpy.data.lights.new(name, "AREA")
        data.shape = "DISK"
        data.size = size
        data.energy = watts
        data.color = SET_COLOUR
        ob = bpy.data.objects.new(name, data)
        ob.location = Vector(location)
        ob.visible_glossy = False
        ob.light_linking.receiver_collection = self.set_collection
        self.scene.collection.objects.link(ob)
        self.kit.append(ob)
        return ob

    def catcher(self, size=4.0):
        """A paper floor that renders only as the shadow it receives (transparent film)."""
        me = bpy.data.meshes.new("Catcher")
        s = size / 2
        me.from_pydata([(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [], [(0, 1, 2, 3)])
        me.materials.append(plain_material("Backdrop", bp.hex_linear(BACKDROP_HEX), 0.9, 0.15))
        ob = bpy.data.objects.new("Catcher", me)
        ob.is_shadow_catcher = True
        self.set_collection.objects.link(ob)
        self.kit.append(ob)
        return ob

    # -- set
    def sweep(self, back=0.9, radius=0.9, half_width=5.0, front=5.0, top=5.0, gloss=None):
        """Seamless floor, cove and wall in the backdrop colour. Built with exact normals
        so the flat floor carries no shading gradient from the cove. gloss is a roughness:
        it makes the surface a polished sheet of the same colour, which holds a reflection of
        the phone when the camera is down at its level."""
        mb = bp.MeshBuilder()
        k = 1.0 / MM
        rows = [((-front, 0.0), (0.0, 1.0)), ((back, 0.0), (0.0, 1.0))]
        steps = 96
        for i in range(1, steps + 1):
            t = pi / 2 * i / steps
            rows.append(((back + radius * sin(t), radius * (1 - cos(t))), (-sin(t), cos(t))))
        rows.append(((back + radius, top), (-1.0, 0.0)))
        previous = None
        for (y, z), (ny, nz) in rows:
            pair = (mb.vert((-half_width * k, y * k, z * k), (0.0, ny, nz)),
                    mb.vert((half_width * k, y * k, z * k), (0.0, ny, nz)))
            if previous:
                mb.face(previous[0], previous[1], pair[1], pair[0])
            previous = pair
        holder = bpy.data.objects.new("SetRoot", None)
        self.set_collection.objects.link(holder)
        self.kit.append(holder)
        if gloss:
            mat = plain_material(f"BackdropGloss{gloss}", bp.hex_linear(BACKDROP_HEX), gloss, 0.5)
        else:
            mat = plain_material("Backdrop", bp.hex_linear(BACKDROP_HEX), 0.9, 0.15)
        ob = mb.to_object("Sweep", mat, holder)
        self.kit.append(ob)
        self.backdrop = ob
        return ob

    def set_lights(self, shadow_azimuth, overhead=0.9, wall=9.0, shadow=60.0, shadow_elevation=45.0):
        """Light the sweep: a broad overhead for the floor, a wash for the wall, and one
        smaller source that throws the phone's shadow away from shadow_azimuth. Their
        overall level is trimmed afterwards to bring the empty floor to the paper colour, so
        only the balance between them matters: it sets how deep the shadow is."""
        self.softbox("SetOverhead", 0, 90, 1.7, 2.6, 2.6, overhead, role="set", edge=(0.4, 0.4),
                     aim=(0, 0.2, 0), colour=SET_COLOUR)
        self.softbox("SetWall", 0, 28, 3.2, 3.4, 1.8, wall, role="set", edge=(0.35, 0.35),
                     aim=(0, 1.8, 0.6), colour=SET_COLOUR)
        self.softbox("SetShadow", shadow_azimuth, shadow_elevation, 1.8, 0.5, 0.5, shadow, role="set",
                     edge=(0.3, 0.3), aim=(0, 0, 0), colour=SET_COLOUR)

    def scale_set(self, gain):
        for ob in self.set_emitters:
            ob.data.materials[0].node_tree.nodes["Gain"].inputs[1].default_value *= gain


# --------------------------------------------------------------------------------------
# Shots. Each takes the studio and the phones, and returns its render settings.
# --------------------------------------------------------------------------------------

BLOCK = (92.0, 56.0, 104.0)            # the paper block the phone leans on (mm)


def shot_hero(st, phones):
    """Back three-quarter, lens corner nearest, leaning on the paper block: the gradient
    under its coat, one strip light down the glass and across the mark, the satin edge."""
    root = phones.get("Ripe")
    phones.show(root)
    st.phone = root
    st.frame(1600, 2000)
    st.pose(yaw=180 + 30, tilt=14)
    st.rest()
    st.sweep()
    st.lean_block(FRONT, BLOCK, side=0.004)
    # the shadow falls to the left and back: onto the block the phone leans on, and the floor
    st.set_lights(shadow_azimuth=-40, shadow_elevation=42)
    # and a second source from behind throws one toward the camera, which is what stands the
    # phone on the floor: dark where the bottom edge touches, soft further out
    st.softbox("SetBack", 155, 60, 1.8, 0.5, 0.5, 45.0, role="set", edge=(0.3, 0.3), aim=(0, 0, 0),
               colour=SET_COLOUR)
    st.camera(st.target, 0.80, elevation=7.0, lens=100, fstop=32)
    st.fit([root], fill_h=0.72, shift=(0.03, 0.0), focus=st.world_point((12.0, bp.BODY_D / 2, 20.0)))
    # phone lights: a key square on to the back, a low fill from the other side
    st.softbox("Key", -20, 50, 0.75, 0.55, 0.55, 8.5, edge=(0.4, 0.4))
    st.softbox("Fill", 30, 12, 1.2, 1.0, 1.2, 2.0, edge=(0.4, 0.4))
    # the coat looks into a black flag, so the colour under it stays clean, and one strip
    # in front of that flag runs the length of the glass; its edge crosses the mark
    st.card("BackFlag", (0.0, bp.BODY_D / 2, 0.0), BACK, 0.62, 1.1, 1.1, None)
    st.card("Sheen", (bp.MARK_X + 4.5, bp.BODY_D / 2, 0.0), BACK, 0.52, 0.014, 0.27, 26.0,
            edge=(0.14, 0.14), along=LONG)
    # near edge: a broad strip for the satin frame, a flag beyond it towards the front glass
    st.strip("EdgeStrip", 108, 0.45, 0.22, 0.7, 6.0, edge=(0.4, 0.15))
    st.flag("EdgeFlag", 152, 0.35, 0.25, 0.6)
    # far edge and top: the glass rolls away into a flag on one side and a soft sky above
    st.flag("FarFlag", -140, 0.45, 0.5, 0.7)
    st.softbox("Sky", -60, 74, 0.6, 0.7, 0.5, 2.5, role="reflect", edge=(0.3, 0.3))
    # the ring: a light just outside what the flat glass mirrors, past the phone's corner, so
    # the satin metal takes it softly and the cover glass does not show it at all
    st.card("RingLight", CAM_LOCAL, BACK, 0.30, 0.07, 0.11, 16.0, edge=(0.3, 0.12), along=CORNER,
            offset=(0.0, 0.095))
    # and one small clean window across the cover glass
    st.card("LensCard", CAM_LOCAL, BACK, 0.12, 0.009, 0.006, 6.0, edge=(0.1, 0.1), ramp=(0.45, 1.0),
            along="up", offset=(-0.004, 0.004))
    st.coating_light(towards=(4.0, -4.0))
    return dict(world=0.05, bounce=0.3, fade=0.10)


def shot_front(st, phones):
    """Front three-quarter, screen on, leaning on the block with the button edge nearest."""
    root = phones.get("Ripe", screen=True)
    screen_on(root)
    phones.show(root)
    st.phone = root
    st.frame(1600, 2000)
    st.pose(yaw=-32, tilt=-14)
    st.rest()
    st.sweep()
    st.lean_block(BACK, BLOCK, side=-0.008)
    st.set_lights(shadow_azimuth=40, shadow_elevation=42)
    st.softbox("SetBack", -155, 60, 1.8, 0.5, 0.5, 45.0, role="set", edge=(0.3, 0.3), aim=(0, 0, 0),
               colour=SET_COLOUR)
    st.camera(st.target, 0.80, elevation=7.0, lens=100, fstop=32)
    st.fit([root], fill_h=0.72, shift=(-0.03, 0.0), focus=st.world_point((14.0, -bp.BODY_D / 2, 20.0)))
    st.softbox("Key", 20, 50, 0.75, 0.55, 0.55, 8.5, edge=(0.4, 0.4))
    st.softbox("Fill", -30, 12, 1.2, 1.0, 1.2, 2.0, edge=(0.4, 0.4))
    # the screen looks into a flag; one soft window lies across its upper corner
    st.card("FrontFlag", (0.0, -bp.BODY_D / 2, 0.0), FRONT, 0.62, 1.1, 1.1, None)
    st.card("Window", (-6.0, -bp.BODY_D / 2, 46.0), FRONT, 0.52, 0.20, 0.16, 3.2, edge=(0.25, 0.22),
            offset=(0.0, 0.06), roll=18)
    st.strip("EdgeStrip", -108, 0.45, 0.22, 0.7, 6.0, edge=(0.4, 0.15))
    st.flag("EdgeFlag", -152, 0.35, 0.25, 0.6)
    st.flag("FarFlag", 140, 0.45, 0.5, 0.7)
    st.softbox("Sky", 60, 74, 0.6, 0.7, 0.5, 2.5, role="reflect", edge=(0.3, 0.3))
    return dict(world=0.05, bounce=0.3, fade=0.10, screen=root)


def shot_lens(st, phones):
    """Macro across the lens corner, the phone lying on its front: the ring's cut edge, the
    cover glass, the stepped barrel and the coated element under it."""
    root = phones.get("Ripe")
    phones.show(root)
    st.phone = root
    st.frame(1600, 1600)
    st.pose(yaw=-30, tilt=90)
    st.rest()
    st.sweep()
    st.set_lights(shadow_azimuth=150, shadow_elevation=40)
    ring = st.world_point(CAM_LOCAL)
    aim = st.world_point((bp.CAM_X - 3.0, bp.BODY_D / 2, bp.CAM_Z - 7.0))
    st.camera(aim, 0.225, elevation=36.0, lens=120, fstop=32, focus=ring)
    st.softbox("Key", 125, 56, 0.6, 0.5, 0.5, 9.5, aim=ring, edge=(0.4, 0.4))
    st.softbox("Fill", -30, 40, 1.0, 0.9, 0.9, 2.4, aim=ring, edge=(0.4, 0.4))
    st.card("BackFlag", CAM_LOCAL, BACK, 0.36, 0.6, 0.6, None)
    st.card("Sheen", (-2.0, bp.BODY_D / 2, 40.0), BACK, 0.12, 0.007, 0.30, 16.0, edge=(0.30, 0.1), along=LONG)
    # one upright window on the far side of the cover glass, clear of the aperture
    st.card("Window", CAM_LOCAL, BACK, 0.10, 0.0087, 0.0051, 6.0, edge=(0.06, 0.06), ramp=(0.45, 1.0),
            along="up", offset=(-0.0046, 0.0032))
    # and the coatings' own glint, low on the near side of the elements
    st.coating_light(towards=(5.0, -6.0), strength=0.25)
    # the two near edges: a strip each for the satin frame, sky for the glass rolling over
    st.strip("EdgeLeft", 62, 0.30, 0.12, 0.35, 5.0, edge=(0.4, 0.15))
    st.strip("EdgeRight", -118, 0.30, 0.14, 0.35, 5.0, edge=(0.4, 0.15))
    st.softbox("Sky", 180, 82, 0.5, 0.6, 0.4, 3.0, aim=ring, role="reflect", edge=(0.3, 0.3))
    return dict(world=0.05, ramp=0.12)


def shot_edge(st, phones):
    """Lying flat on a polished sheet, the camera at table height square to the button edge:
    the whole phone is one 5.4 mm line across the frame, with the ring its only bump."""
    root = phones.get("Ripe")
    phones.show(root)
    st.phone = root
    st.frame(2400, 1030)
    st.pose(yaw=-90, tilt=90)
    st.rest()
    st.sweep(back=1.4, gloss=0.10)
    st.set_lights(shadow_azimuth=150, shadow_elevation=50)
    near = st.world_point((bp.BODY_W / 2 - 2.5, 0.0, 0.0))
    # the camera sits at the height of the middle of the edge and looks dead level, so it
    # sees neither the back nor the front; wide open enough that the corners soften as they
    # turn away at both ends
    st.camera(st.target, 1.06, elevation=0.0, lens=200, fstop=8, focus=near)
    st.fit([root], fill_w=0.84, centre=(True, False), focus=near)
    # one long narrow strip overhead draws the rim along the roll of the back glass and
    # fires the ring's cut edge
    st.softbox("Rim", 0, 86, 0.5, 1.3, 0.11, 60.0, role="reflect", edge=(0.10, 0.3))
    # a broad light above the lens for the satin frame and the colour in the glass
    st.softbox("Front", 0, 30, 0.9, 1.5, 0.45, 3.5, edge=(0.3, 0.4))
    st.softbox("Fill", 0, 60, 1.0, 1.2, 0.8, 1.5, edge=(0.4, 0.4))
    # a grey card in front takes the white room off the middle of the frame, and one thin
    # line just above the lens axis draws the highlight along it
    st.softbox("FrontGrey", 0, 20, 1.5, 4.0, 1.0, 0.3, role="reflect", edge=(0.2, 0.3))
    st.softbox("RimLine", 0, 16, 1.2, 2.6, 0.05, 9.0, role="reflect", edge=(0.08, 0.3))
    return dict(world=0.05, ramp=(0.014, 0.05))


def shot_back_check(st, phones):
    """Straight-on orthographic back on flat even light, no set: a check against the bible
    (lens corner, mark position and which flank is bitten). Not a product picture."""
    root = phones.get("Ripe")
    phones.show(root)
    st.phone = root
    st.frame(1440, 2400)
    st.pose(yaw=180)
    st.camera(st.target, 1.2, ortho_scale=0.176)
    for name, az, el in (("Left", 45, 0), ("Right", -45, 0), ("Top", 0, 55), ("Bottom", 0, -55)):
        st.softbox(name, az, el, 1.4, 1.2, 1.4, 4.2, role="all", edge=(0.4, 0.4))
    st.card("MarkCard", MARK_LOCAL, BACK, 1.3, 0.05, 0.05, 3.5, edge=(0.1, 0.1), ramp=(0.35, 1.0), roll=30)
    return dict(world=0.35, grain=0.0, paper=False)


SHOTS = {
    "hero": shot_hero,
    "lens": shot_lens,
    "edge": shot_edge,
    "front": shot_front,
    "back_check": shot_back_check,
}


# --------------------------------------------------------------------------------------
# Output
# --------------------------------------------------------------------------------------

def _srgb_to_linear(a):
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


def _linear_to_srgb(a):
    a = np.clip(a, 0.0, 1.0)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)


def read_pixels(path):
    """Pixels exactly as stored in the file: display-encoded colour, straight alpha, row 0
    at the bottom."""
    img = bpy.data.images.load(path, check_existing=False)
    img.colorspace_settings.name = "Non-Color"
    img.alpha_mode = "CHANNEL_PACKED"
    w, h = img.size
    buf = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(buf)
    bpy.data.images.remove(img)
    return buf.reshape(h, w, 4)


def save_pixels(scene, px, path, quality=86, depth="8", grey=False):
    """Write display-encoded pixels (H x W x 3, or x 4 with straight alpha) as PNG, JPEG or
    WebP by extension, with no further view transform."""
    h, w, c = px.shape
    lin = _srgb_to_linear(np.clip(px[..., :3], 0.0, 1.0))
    alpha = np.clip(px[..., 3:4], 0.0, 1.0) if c == 4 else np.ones((h, w, 1))
    img = bpy.data.images.new("out", w, h, alpha=True, float_buffer=True)
    img.alpha_mode = "PREMUL"
    img.pixels.foreach_set(np.concatenate([lin * alpha, alpha], axis=2).astype(np.float32).ravel())
    file_format = {".png": "PNG", ".jpg": "JPEG", ".webp": "WEBP"}[os.path.splitext(path)[1].lower()]
    view, settings = scene.view_settings, scene.render.image_settings
    saved_view = (view.view_transform, view.look, view.exposure, view.gamma)
    saved_file = (settings.file_format, settings.color_mode, settings.color_depth, settings.quality)
    view.view_transform, view.look, view.exposure, view.gamma = "Standard", "None", 0.0, 1.0
    settings.file_format = file_format
    settings.color_mode = "BW" if grey else ("RGBA" if c == 4 else "RGB")
    settings.color_depth = depth if file_format == "PNG" else "8"
    settings.quality = quality
    img.save_render(path, scene=scene)
    view.view_transform, view.look, view.exposure, view.gamma = saved_view
    settings.file_format = saved_file[0]
    settings.color_mode, settings.color_depth, settings.quality = saved_file[1:]
    bpy.data.images.remove(img)


def area_resize(px, out_w, out_h):
    """Box-filter downscale in linear light; alpha is carried premultiplied."""
    h, w, c = px.shape
    data = _srgb_to_linear(np.clip(px[..., :3], 0.0, 1.0)).astype(np.float64)
    if c == 4:
        a = px[..., 3:4].astype(np.float64)
        data = np.concatenate([data * a, a], axis=2)

    def squeeze(arr, n_out, axis):
        n_in = arr.shape[axis]
        if n_in == n_out:
            return arr
        edges = np.linspace(0, n_in, n_out + 1)
        lo = np.floor(edges).astype(int)
        hi = np.minimum(lo + 1, n_in)
        shape = [1, 1, 1]
        shape[axis] = -1
        csum = np.concatenate([np.zeros_like(np.take(arr, [0], axis)), np.cumsum(arr, axis)], axis)
        at = np.take(csum, lo, axis) + (np.take(csum, hi, axis) - np.take(csum, lo, axis)) * (edges - lo).reshape(shape)
        return np.diff(at, axis=axis) / (n_in / n_out)

    data = squeeze(squeeze(data, out_h, 0), out_w, 1)
    if c == 4:
        a = np.clip(data[..., 3:4], 0.0, 1.0)
        rgb = np.where(a > 1e-6, data[..., :3] / np.maximum(a, 1e-6), 0.0)
        return np.concatenate([_linear_to_srgb(rgb), a], axis=2)
    return _linear_to_srgb(data)


def review_size(px, long_side=REVIEW_LONG_SIDE):
    h, w, _ = px.shape
    if max(h, w) <= long_side:
        return px
    k = long_side / max(h, w)
    return area_resize(px, round(w * k), round(h * k))


def grain(rgb, sigma, seed):
    """Fine monochrome film grain, a little softer in the highlights."""
    if sigma <= 0:
        return rgb
    rng = np.random.default_rng(seed)
    noise = rng.normal(0.0, sigma, rgb.shape[:2])[..., None]
    luma = rgb.mean(axis=2, keepdims=True)
    return np.clip(rgb + noise * (1.0 - 0.5 * luma), 0.0, 1.0)


def paper_edges(rgb, clear=EDGE_CLEAR, ramp=EDGE_RAMP):
    """Blend the frame's outer band to the paper colour: exactly paper for `clear` of the
    frame on each side, then a smooth fade into the picture over `ramp` more (one value, or
    one for the left and right sides and one for the top and bottom)."""
    h, w, _ = rgb.shape
    ramp_x, ramp_y = ramp if isinstance(ramp, tuple) else (ramp, ramp)

    def weight(n, ramp):
        t = (np.arange(n) + 0.5) / n
        x = np.clip((np.minimum(t, 1.0 - t) - clear - 0.004) / ramp, 0.0, 1.0)
        return x * x * (3 - 2 * x)

    wgt = (weight(h, ramp_y)[:, None] * weight(w, ramp_x)[None, :])[..., None]
    return PAPER + (rgb - PAPER) * wgt


def edge_report(path, label):
    """Read a written file back and print what the page will see at its corners and edges."""
    px = read_pixels(path)[..., :3]
    h, w, _ = px.shape
    my, mx = max(2, int(0.06 * h)), max(2, int(0.06 * w))
    band = np.concatenate([px[:my].reshape(-1, 3), px[-my:].reshape(-1, 3),
                           px[:, :mx].reshape(-1, 3), px[:, -mx:].reshape(-1, 3)])
    worst = float(np.abs(band - PAPER).max() * 255)
    corners = [tuple(int(round(float(v) * 255)) for v in px[j, i])
               for j, i in ((h - 1, 0), (h - 1, w - 1), (0, 0), (0, w - 1))]
    print(f"EDGES {label}: corners TL TR BL BR {corners}, worst deviation in the outer 6% {worst:.1f}, "
          f"{os.path.getsize(path) / 1024:.0f} KB")


def render_rgba(scene, path, depth="16", samples=None, percentage=None):
    """Render to an RGBA PNG and return its pixels and the seconds it took."""
    image = scene.render.image_settings
    image.file_format, image.color_mode, image.color_depth, image.compression = "PNG", "RGBA", depth, 30
    scene.render.filepath = path
    saved = (scene.cycles.samples, scene.render.resolution_percentage)
    if samples:
        scene.cycles.samples = samples
    if percentage:
        scene.render.resolution_percentage = percentage
    started = time.time()
    bpy.ops.render.render(write_still=True)
    scene.cycles.samples, scene.render.resolution_percentage = saved
    return read_pixels(path), time.time() - started


class hidden:
    """Keep these objects out of the renders made inside the block."""

    def __init__(self, objects):
        self.objects = [ob for ob in objects if not ob.hide_render]

    def __enter__(self):
        for ob in self.objects:
            ob.hide_render = True

    def __exit__(self, *exc):
        for ob in self.objects:
            ob.hide_render = False


def soften(a, radius):
    """Two passes of a box blur each way, edges held."""
    if radius < 1:
        return a
    out = a.astype(np.float64)
    for axis in (0, 1):
        n = out.shape[axis]
        for _ in range(2):
            pad = [(0, 0)] * out.ndim
            pad[axis] = (radius, radius)
            c = np.cumsum(np.pad(out, pad, mode="edge"), axis=axis)
            c = np.concatenate([np.zeros_like(np.take(c, [0], axis)), c], axis)
            out = (np.take(c, np.arange(n) + 2 * radius + 1, axis) - np.take(c, np.arange(n), axis)) / (2 * radius + 1)
    return out


def _neutral_inverse(c):
    """The scene-linear colour that Khronos PBR Neutral shows as display-linear c."""
    c = np.asarray(c, dtype=float)
    start, d, desaturation = 0.76, 0.24, 0.15
    new_peak = min(float(c.max()), 0.998)
    if new_peak >= start:
        peak = d * d / (1.0 - new_peak) - d + start
        g = 1.0 - 1.0 / (desaturation * (peak - new_peak) + 1.0)
        c = (c - g * new_peak) / (1.0 - g) * peak / new_peak
    return c + 0.04


def neutral_inverse_pixels(c):
    """_neutral_inverse for a whole picture: the scene-linear pixels that Khronos PBR
    Neutral shows as display-linear c (H x W x 3)."""
    c = np.clip(np.asarray(c, dtype=np.float64), 0.0, 0.97)
    start, d, desaturation = 0.76, 0.24, 0.15
    new_peak = np.maximum(c.max(axis=2, keepdims=True), 1e-6)
    peak = d * d / (1.0 - new_peak) - d + start
    g = 1.0 - 1.0 / (desaturation * (peak - new_peak) + 1.0)
    c = np.where(new_peak >= start, (c - g * new_peak) / (1.0 - g) * peak / new_peak, c)
    low = np.maximum(c.min(axis=2, keepdims=True), 0.0)
    return c + np.where(low < 0.04, np.sqrt(low / 6.25) - low, 0.04)


def screen_on(root, path=SCREEN_IMAGE):
    """Put the captured screen on this phone's display. The capture is the live page as a
    browser shows it, so its pixels go through the inverse of the view transform (and of
    the cover glass's loss): what the camera sees through the glass is the capture's own
    colour, with the scene's reflections over it."""
    name = "Screen" + os.path.basename(path)
    img = bpy.data.images.get(name)
    if img is None:
        px = read_pixels(path)
        h, w, _ = px.shape
        lin = neutral_inverse_pixels(_srgb_to_linear(np.clip(px[..., :3], 0.0, 1.0))) / SCREEN_GLASS
        img = bpy.data.images.new(name, w, h, alpha=False, float_buffer=True)
        img.colorspace_settings.name = "Non-Color"
        img.pixels.foreach_set(np.concatenate([lin, np.ones((h, w, 1))], axis=2).astype(np.float32).ravel())
        img.pack()
    for ob in root.children:
        if ob.name.split(".")[0] == "Display":
            nodes = ob.data.materials[0].node_tree.nodes
            for node in nodes:
                if node.type == "TEX_IMAGE":
                    node.image = img
                    node.interpolation = "Cubic"
                if node.type == "EMISSION":
                    node.inputs["Strength"].default_value = 1.0


def screen_report(studio, rgb, root, path=SCREEN_IMAGE):
    """Compare the rendered screen with the capture at a few points clear of the text."""
    src = read_pixels(path)
    h, w, _ = src.shape
    y = -bp.BODY_D / 2 + bp.DISPLAY_DEPTH
    dw, dh = bp.BODY_W - 2 * bp.DISPLAY_INSET, bp.BODY_H - 2 * bp.DISPLAY_INSET
    for u, v in ((0.5, 0.5), (0.3, 0.3), (0.7, 0.3), (0.25, 0.12), (0.75, 0.12)):
        world = np.array([studio.phone.matrix_world @ (Vector(((u - 0.5) * dw, y, (v - 0.5) * dh)) * MM)])
        fx, fy, _, _, _ = project(studio.scene, studio.cam, world)
        got = rgb[int(fy[0] * rgb.shape[0]), int(fx[0] * rgb.shape[1])] * 255
        want = src[int(v * h), int(u * w), :3] * 255
        print(f"SCREEN at ({u}, {v}): capture {[round(float(x)) for x in want]}, render {[round(float(x)) for x in got]}")


def subject(studio, phones):
    """Everything that stands on the set: the phones being rendered and the props."""
    return [ob for root in phones.roots.values() for ob in root.children if not ob.hide_render] + studio.props


def trim_set(scene, studio, phones, base):
    """Bring the empty floor under the phone to the paper colour by scaling the set lights
    together: render a small clean plate, read it where the phone stands, correct, repeat.
    Returns the scale it settled on."""
    spot = np.array([[studio.target.x, studio.target.y, 0.0]])
    x, y, _, _, _ = project(scene, studio.cam, spot)
    want = _neutral_inverse(_srgb_to_linear(PAPER))
    quarter = max(10, round(scene.render.resolution_percentage * 0.25))
    total = 1.0
    for _ in range(3):
        with hidden(subject(studio, phones)):
            px, _ = render_rgba(scene, base + "_probe.png", "8", samples=48, percentage=quarter)
        h, w, _ = px.shape
        j = int(np.clip(y[0], 0.12, 0.88) * h)
        i = int(np.clip(x[0], 0.12, 0.88) * w)
        r = max(2, round(0.04 * min(h, w)))
        got = np.median(px[j - r:j + r + 1, i - r:i + r + 1, :3].reshape(-1, 3), axis=0)
        gain = float(np.clip((want / _neutral_inverse(_srgb_to_linear(got))).mean(), 0.2, 5.0))
        print(f"SET floor reads {np.round(got * 255).astype(int).tolist()}, lights x {gain:.3f}")
        if abs(gain - 1.0) < 0.02:
            break
        studio.scale_set(gain)
        total *= gain
    os.remove(base + "_probe.png")
    return total


def inward(h, w, reach, clear=EDGE_CLEAR):
    """1 well inside the frame, falling smoothly to 0 over `reach` of it where the paper
    band begins."""
    def weight(n):
        t = (np.arange(n) + 0.5) / n
        x = np.clip((np.minimum(t, 1.0 - t) - clear) / reach, 0.0, 1.0)
        return x * x * (3 - 2 * x)

    return (weight(h)[:, None] * weight(w)[None, :])[..., None]


def compose(picture, plate, matte, settings=None):
    """The picture with its set divided by the clean plate: H x W x 3 display pixels in
    which the empty set is exactly the paper colour. From the shot's settings: contrast
    scales how strongly the shadows and reflections on the set show (1 is as rendered);
    bounce scales the colour the phone throws onto the set, leaving the neutral shadow
    under it whole; fade lets all of it die away over that much of the frame before the
    paper band, so nothing on the floor is ever cut by a straight edge."""
    settings = settings or {}
    m = matte[..., 3:4].astype(np.float64)
    ratio = picture[..., :3] / np.maximum(soften(plate[..., :3], 2), 0.04)
    bounce = settings.get("bounce", 1.0)
    if bounce != 1.0:
        shade = ratio.min(axis=2, keepdims=True)
        ratio = shade + (ratio - shade) * bounce
    ratio = 1.0 + (ratio - 1.0) * settings.get("contrast", 1.0)
    if settings.get("fade"):
        ratio = 1.0 + (ratio - 1.0) * inward(ratio.shape[0], ratio.shape[1], settings["fade"])
    ratio = np.clip(ratio, 0.0, 2.0)
    return np.clip(picture[..., :3] * m + PAPER * ratio * (1.0 - m), 0.0, 1.0)


def render_on_set(scene, studio, phones, base, settings=None):
    """The picture, the clean plate and the matte, rendered and combined. The scale the set
    lights were trimmed by is kept beside the passes, so the shot can be set up again
    exactly (render_site.py does, for the finishing passes)."""
    with open(base + "_set.txt", "w", encoding="utf-8") as fh:
        fh.write(f"{trim_set(scene, studio, phones, base):.6f}")
    things = subject(studio, phones)
    picture, seconds = render_rgba(scene, base + "_rgba.png")
    with hidden(things):
        plate, t = render_rgba(scene, base + "_plate.png")
    seconds += t
    with hidden([studio.backdrop]):
        matte, t = render_rgba(scene, base + "_matte.png", "8", samples=128)
    seconds += t
    return compose(picture, plate, matte, settings), seconds


def finish(rgb, settings, seed):
    """Grain, then the frame's outer band blended to the page."""
    rgb = grain(rgb, settings.get("grain", GRAIN), seed)
    if settings.get("paper", True):
        rgb = paper_edges(rgb, ramp=settings.get("ramp", EDGE_RAMP))
    return rgb


def render_shot(scene, studio, phones, name, scale, world, prefix="r2_", shot=None):
    """Set up one shot (one of SHOTS by name, or the function given) and render it. Returns
    the seconds, the finished picture and the shot's settings."""
    studio.clear()
    settings = (shot or SHOTS[name])(studio, phones)
    world[0].inputs["Strength"].default_value = settings["world"]
    world[1].inputs["Strength"].default_value = settings.get("room", ROOM)
    scene.render.resolution_percentage = round(scale * 100)
    base = os.path.join(PASS_DIR, f"{prefix}{name}")
    if studio.backdrop is not None:
        rgb, seconds = render_on_set(scene, studio, phones, base, settings)
    else:
        px, seconds = render_rgba(scene, base + "_rgba.png")
        rgb = px[..., :3] * px[..., 3:4] + PAPER * (1.0 - px[..., 3:4])
    if settings.get("screen") is not None:
        screen_report(studio, rgb, settings["screen"])
    rgb = finish(rgb, settings, seed=sum(map(ord, name)))
    review = os.path.join(REVIEW_DIR, f"{prefix}{name}.jpg")
    save_pixels(scene, review_size(rgb), review, quality=REVIEW_QUALITY)
    print(f"SHOT {name}: {seconds:.1f} s, {rgb.shape[1]}x{rgb.shape[0]}")
    if settings.get("paper", True):
        edge_report(review, name)
    return seconds, rgb, settings


def _arguments():
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--shots", default="hero,lens,edge,front")
    parser.add_argument("--scale", type=float, default=1.0)
    parser.add_argument("--samples", type=int, default=400)
    return parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])


def main():
    args = _arguments()
    os.makedirs(PASS_DIR, exist_ok=True)
    os.makedirs(REVIEW_DIR, exist_ok=True)
    bp.clear_scene()
    scene = bpy.context.scene
    device = setup_cycles(scene, args.samples)
    world = setup_world(scene)
    phones = Phones(scene)
    studio = Studio(scene, phones.get("Ripe"))
    if not bp.bible_check():
        raise SystemExit("the build has drifted from the bible")
    times = {}
    for name in args.shots.split(","):
        times[name.strip()] = render_shot(scene, studio, phones, name.strip(), args.scale, world)[0]
    print("DEVICE", device, "TIMES", {k: round(v, 1) for k, v in times.items()})


if __name__ == "__main__":
    main()
