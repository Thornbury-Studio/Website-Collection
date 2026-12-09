"""
Mango phone: procedural build from tools/PHONE-BIBLE.md.

    blender -b --factory-startup -P build_phone.py -- [--finish Ripe] [--quality hero|web]
                                                     [--blend out.blend] [--glb out.glb]

Units. The bible is in millimetres and so is every constant in this file. The scene is
real scale (1 Blender unit = 1 m): MM converts on the way into each mesh, so the body
comes out 0.152 m tall.

Axes. +X is the right-hand side seen from the front, +Z is the camera end, +Y is the
back (the front glass faces -Y). The origin is the centre of the body.

Method. Nothing is bevelled, subdivided or booleaned. Every surface is a sweep of a
2D profile around a 2D skeleton (the plan outline, a circle for lathed parts, a pill
for buttons and slots), and every vertex carries its exact analytic normal, so the
highlights are those of the true surface and not of the tessellation.
"""

import math
import os
import re
import sys
from math import acos, asin, atan, atan2, ceil, cos, hypot, pi, radians, sin, sqrt, tan

import bpy
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

MM = 0.001

# --------------------------------------------------------------------------------------
# Bible numbers (mm)
# --------------------------------------------------------------------------------------

BODY_H, BODY_W, BODY_D = 152.0, 71.6, 5.4
CORNER_R = 12.0                # nominal plan corner radius
CORNER_N = 2.5                 # superellipse exponent: curvature runs to zero at both ends
EDGE_DEPTH = 2.4               # the stone edge: half-ellipse BODY_D tall, this deep
FRAME_BAND = 2.6               # metal is the middle 2.6 of the edge curve
SEAM = 0.1                     # hairline between glass and frame

BACK_ROUGHNESS = 0.35          # the satin base under the coat
MARK_ROUGHNESS = 0.05

CAM_FROM_TOP = 19.5            # lens centre: top corner on the button side (bible revision 2)
CAM_FROM_SIDE = 19.5
RING_OD = 21.0
RING_HEIGHT = 1.5
RING_CHAMFER = 0.5
RING_DRAFT_DEG = 6.0
CAM_GLASS_D = 17.8
HALO_ID, HALO_OD = 15.2, 16.6
LENS_D = 10.5
APERTURE_D = 4.5

MARK_WIDTH = 8.0               # bible revision 4: the mark sits in the bottom-right corner
MARK_HEIGHT = 9.2              # seen from the back; the height follows from the drawing
MARK_FROM_RIGHT = 14.0         # its centre, in from the right long edge seen from the back
MARK_FROM_BOTTOM = 16.0        # and up from the bottom edge
MARK_PROUD = 0.01

DISPLAY_INSET = 1.5
SELFIE_D = 3.0
SELFIE_BELOW_ACTIVE_TOP = 5.6

BUTTON_HEIGHT = 1.7
BUTTON_PROUD = 0.35
VOLUME_LEN, VOLUME_FROM_TOP = 24.0, 46.0
POWER_LEN, POWER_FROM_TOP = 11.0, 70.0

USB_W, USB_H = 8.3, 2.5
SPEAKER_W, SPEAKER_H, SPEAKER_OFFSET = 10.0, 1.2, 16.0
MIC_D, MIC_BOTTOM_OFFSET, MIC_TOP_OFFSET = 0.9, -14.0, 12.0

ANTENNA_W = 0.8
ANTENNA_FROM_END = 14.0

# name: (gradient stops bottom-left -> top-right as (position, hex), frame hex)
FINISHES = {
    "Ripe": ([(0.00, "8FAE3A"), (0.18, "F5B11E"), (0.62, "F5B11E"), (1.00, "E4532B")], "CDB98A"),
    "Unripe": ([(0.00, "2F5D2A"), (0.50, "5E8A34"), (1.00, "A8C24A")], "9AA56A"),
    "Stone": ([(0.00, "EDE4D0"), (1.00, "EFE3CB")], "CFC6B4"),
    "Night": ([(0.00, "1B1512"), (0.50, "241A15"), (1.00, "4A2418")], "3A2F28"),
}
# The position runs along the back's corner-to-corner diagonal in its own 0..1 by 0..1 space
# (see gradient_t). Ripe reads "leaf (lowest 12%) -> gold -> blush (top 25%)": the colour is
# more leaf than gold only below about 0.09 and more blush than gold only above about 0.81,
# a soft corner each, and pure gold owns about two thirds of the back between them.

# --------------------------------------------------------------------------------------
# Build decisions the bible leaves open (mm)
# --------------------------------------------------------------------------------------

LIP = 0.40                     # how far each part turns inwards at a seam
CORE_INSET = 0.50              # dark inner body under the glass and behind the seams
DISPLAY_DEPTH = 0.45           # display plane below the front surface
MASK_INSET = 0.12              # black print on the underside of the front glass's curved edge
CAM_HOLE_R = 9.6               # opening in the back glass, hidden under the ring
COAT_ROUGHNESS = 0.10          # the clear coat: holds a strip light's shape, soft at its edges
COAT_IOR = 1.5
FRAME_ROUGHNESS = 0.25         # satin (bible revision 3)
FRAME_METALLIC = 0.8           # satin anodise: the metal, plus a little scatter in the dyed layer
ANODISE = {"Coat Weight": 1.0, "Coat Roughness": 0.22, "Coat IOR": 1.5}   # and its clear surface,
                               # which is what keeps the highlights white rather than gold
FRAME_HAZE = 0.12              # how far that scatter lifts the metal's colour towards white
BACK_SPECULAR = 0.1            # the satin base's own gloss, kept low so the coat's reflection leads
FRAME_ANISOTROPY = 0.55        # brushed look: the highlight stretches along the frame
RING_ROUGHNESS = 0.25          # satin ring; its 0.5 chamfer alone is diamond-cut and polished
RING_ANISOTROPY = 0.45
CHAMFER_ROUGHNESS = 0.04
BUTTON_ROUGHNESS = 0.28        # satin, as the bible asks
BUTTON_CHAMFER = 0.10          # each key's top edge is cut back and polished
BUTTON_EDGE_ROUGHNESS = 0.10
BUTTON_GAP = 0.14              # the dark slot each key sits in
FROST_GRAIN = 0.00011          # size in metres of the satin base's grain
FROST_TILT = 0.10              # how far that grain tips the base normal; 0 turns it off
COAT_SMUDGE = 0.12             # the coat's roughness wanders by this fraction over a centimetre or two
COAT_WAVE = 0.00025            # and its surface is this far (radians) from dead flat over about 30 mm
FRAME_GRAIN = (0.21, 0.30, 0.00025)   # the blasted metal: roughness from, to, and the grain's size (m)
HOLE_MARGIN = 0.25

WALLPAPER_IMAGE = None         # path to an image to use instead of the procedural wallpaper
WALLPAPER_SIZE = (1024, 2176)
DISPLAY_STRENGTH = 1.15
HALO_STRENGTH = 0.0            # set above zero to fire the halo flash

QUALITY = {
    "hero": dict(corner=72, straight=4.0, hole=0.6, edge_deg=2.5, lathe=256, arc_deg=9.0, bezier=28, pill=24, lens=48),
    "web": dict(corner=28, straight=12.0, hole=1.5, edge_deg=7.5, lathe=96, arc_deg=22.5, bezier=10, pill=12, lens=12),
}

HERE = os.path.dirname(os.path.abspath(__file__))
MARK_SVG = os.path.normpath(os.path.join(HERE, "..", "..", "img", "mark.svg"))

CORNER_EXT = CORNER_R * (1 - 1 / sqrt(2)) / (1 - 2 ** (-1 / CORNER_N))
CAM_X = BODY_W / 2 - CAM_FROM_SIDE     # +X is the button side: top-left seen from behind
CAM_Z = BODY_H / 2 - CAM_FROM_TOP
MARK_X = -(BODY_W / 2 - MARK_FROM_RIGHT)   # seen from behind, the viewer's right is -X
MARK_Z = -BODY_H / 2 + MARK_FROM_BOTTOM
SELFIE_Z = BODY_H / 2 - DISPLAY_INSET - SELFIE_BELOW_ACTIVE_TOP
THETA_FRAME = asin((FRAME_BAND / 2) / (BODY_D / 2))
THETA_GLASS = asin((FRAME_BAND / 2 + SEAM) / (BODY_D / 2))


# --------------------------------------------------------------------------------------
# Colour
# --------------------------------------------------------------------------------------

def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def linear_to_srgb(c):
    c = min(max(c, 0.0), 1.0)
    return c * 12.92 if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055


def hex_linear(h):
    h = h.lstrip("#")
    return tuple(srgb_to_linear(int(h[i:i + 2], 16) / 255.0) for i in (0, 2, 4))


def lighten(rgb, amount):
    return tuple(c + (1.0 - c) * amount for c in rgb)


def ramp_colour(stops, t):
    """The ColorRamp node's EASE interpolation, for baking the same gradient to pixels."""
    t = min(max(t, stops[0][0]), stops[-1][0])
    for (p0, c0), (p1, c1) in zip(stops, stops[1:]):
        if t <= p1:
            f = 0.0 if p1 == p0 else (t - p0) / (p1 - p0)
            f = f * f * (3 - 2 * f)
            return tuple(a + (b - a) * f for a, b in zip(c0, c1))
    return stops[-1][1]


def gradient_t(x, z):
    """Position along the back's diagonal in its own unit square: 0 at the bottom-left
    corner, 1 at the top-right, seen from behind (where the viewer's left is +X)."""
    return 0.5 + (-x / BODY_W + z / BODY_H) / 2


# --------------------------------------------------------------------------------------
# Mesh plumbing
# --------------------------------------------------------------------------------------

class Basis:
    """Local (u, v, w) to phone millimetres."""

    def __init__(self, origin, eu, ev, ew):
        self.o, self.eu, self.ev, self.ew = Vector(origin), Vector(eu), Vector(ev), Vector(ew)

    def pt(self, u, v, w):
        return self.o + self.eu * u + self.ev * v + self.ew * w

    def vec(self, u, v, w):
        return self.eu * u + self.ev * v + self.ew * w


PLAN = Basis((0, 0, 0), (1, 0, 0), (0, 0, 1), (0, 1, 0))


class MeshBuilder:
    """Collects vertices (mm) with their analytic normals, and faces."""

    def __init__(self):
        self.v, self.n, self.f = [], [], []

    def vert(self, p, n):
        self.v.append(Vector(p))
        self.n.append(Vector(n))
        return len(self.v) - 1

    def face(self, *idx):
        out = []
        for i in idx:
            if not out or out[-1] != i:
                out.append(i)
        if len(out) > 1 and out[0] == out[-1]:
            out.pop()
        if len(out) >= 3:
            self.f.append(out)

    def to_object(self, name, material, parent, origin=(0, 0, 0), uv=None):
        used = sorted({i for f in self.f for i in f})
        remap = {old: new for new, old in enumerate(used)}
        verts = [self.v[i] for i in used]
        norms = [self.n[i].normalized() for i in used]
        faces = []
        for f in self.f:
            idx = [remap[i] for i in f]
            newell = Vector((0, 0, 0))
            for k, i in enumerate(idx):
                a, b = verts[i], verts[idx[(k + 1) % len(idx)]]
                newell.x += (a.y - b.y) * (a.z + b.z)
                newell.y += (a.z - b.z) * (a.x + b.x)
                newell.z += (a.x - b.x) * (a.y + b.y)
            if newell.dot(sum((norms[i] for i in idx), Vector((0, 0, 0)))) < 0:
                idx.reverse()
            faces.append(idx)
        o = Vector(origin)
        me = bpy.data.meshes.new(name)
        me.from_pydata([tuple((p - o) * MM) for p in verts], [], faces)
        me.update()
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
        me.normals_split_custom_set_from_vertices([tuple(n) for n in norms])
        if uv is not None:
            layer = me.uv_layers.new(name="UVMap")
            for loop in me.loops:
                layer.data[loop.index].uv = uv(verts[loop.vertex_index])
        me.materials.append(material)
        ob = bpy.data.objects.new(name, me)
        ob.location = o * MM
        ob.parent = parent
        parent.users_collection[0].objects.link(ob)
        return ob


def sweep(mb, basis, skeleton, strips, closed=True, keep=None):
    """Sweep profile strips round a skeleton.

    skeleton: [(u, v, nu, nv)], points with their in-plane unit normals.
    strips:   [[(f, g, nf, ng)]], f is the offset along the skeleton normal, g the height
              along the basis w axis, (nf, ng) the surface normal in that section plane.
    Because every ring is a parallel offset of the skeleton, the 3D normal is exactly
    nf * skeleton normal + ng * w. Returns one index grid [skeleton][profile] per strip.
    """
    n = len(skeleton)
    is_point = all(abs(s[0] - skeleton[0][0]) < 1e-12 and abs(s[1] - skeleton[0][1]) < 1e-12
                   for s in skeleton)
    grids = []
    for strip in strips:
        poles = {}
        grid = []
        for (u, v, nu, nv) in skeleton:
            col = []
            for j, (f, g, nf, ng) in enumerate(strip):
                if is_point and abs(f) < 1e-9:
                    if j not in poles:
                        poles[j] = mb.vert(basis.pt(u, v, g), basis.vec(0, 0, 1 if ng >= 0 else -1))
                    col.append(poles[j])
                else:
                    col.append(mb.vert(basis.pt(u + f * nu, v + f * nv, g),
                                       basis.vec(nf * nu, nf * nv, ng)))
            grid.append(col)
        for i in (range(n) if closed else range(n - 1)):
            if keep is not None and not keep(i):
                continue
            i2 = (i + 1) % n
            for j in range(len(strip) - 1):
                mb.face(grid[i][j], grid[i2][j], grid[i2][j + 1], grid[i][j + 1])
        grids.append(grid)
    return grids


def fill_with_holes(mb, outer, holes=()):
    """Triangulate a flat region bounded by one outer loop and any holes.
    Loops are [(vertex index, u, v)] in the region's own 2D coordinates. The triangle
    areas are checked against the region's, so a bad fill cannot pass silently."""

    def area(loop):
        return abs(sum(a[1] * b[2] - b[1] * a[2] for a, b in zip(loop, loop[1:] + loop[:1]))) / 2

    loops = [list(outer)] + [list(h) for h in holes]
    flat = [p for loop in loops for p in loop]
    total = 0.0
    for tri in tessellate_polygon([[Vector((p[1], p[2], 0.0)) for p in loop] for loop in loops]):
        a, b, c = (flat[k] for k in tri)
        total += abs((b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1])) / 2
        mb.face(a[0], b[0], c[0])
    expected = area(loops[0]) - sum(area(h) for h in loops[1:])
    if abs(total - expected) > 1e-4 * expected:
        raise ValueError(f"fill_with_holes: filled {total:.4f}, region is {expected:.4f}")


def fillet_polyline(pts, radii, side, arc_deg):
    """A section polyline [(f, g)] with a fillet radius per vertex, as profile strips.
    side=+1 puts the surface normal to the left of travel, -1 to the right.
    A zero radius is a hard corner and starts a new strip."""
    pts = [Vector(p) for p in pts]
    dirs = [(pts[i + 1] - pts[i]).normalized() for i in range(len(pts) - 1)]

    def normal(d):
        return Vector((-d.y * side, d.x * side))

    def rot(v, a):
        return Vector((v.x * cos(a) - v.y * sin(a), v.x * sin(a) + v.y * cos(a)))

    strips = []
    cur = [(pts[0].x, pts[0].y, *normal(dirs[0]))]
    for i in range(1, len(pts) - 1):
        d1, d2, r = dirs[i - 1], dirs[i], radii[i]
        if r <= 0:
            cur.append((pts[i].x, pts[i].y, *normal(d1)))
            strips.append(cur)
            cur = [(pts[i].x, pts[i].y, *normal(d2))]
            continue
        turn = atan2(d1.x * d2.y - d1.y * d2.x, d1.dot(d2))
        start = pts[i] - d1 * (r * tan(abs(turn) / 2))
        centre = start + Vector((-d1.y, d1.x)) * (r if turn > 0 else -r)
        steps = max(2, ceil(abs(math.degrees(turn)) / arc_deg))
        for s in range(steps + 1):
            a = turn * s / steps
            p = centre + rot(start - centre, a)
            cur.append((p.x, p.y, *rot(normal(d1), a)))
    cur.append((pts[-1].x, pts[-1].y, *normal(dirs[-1])))
    strips.append(cur)
    return strips


def circle_skeleton(n):
    return [(0.0, 0.0, cos(2 * pi * k / n), sin(2 * pi * k / n)) for k in range(n)]


def pill_skeleton(half, n_end):
    if half <= 0:
        return circle_skeleton(2 * n_end)
    pts = [(half, 0.0, cos(a), sin(a)) for a in (-pi / 2 + pi * k / n_end for k in range(n_end + 1))]
    pts += [(-half, 0.0, cos(a), sin(a)) for a in (pi / 2 + pi * k / n_end for k in range(n_end + 1))]
    return pts


# --------------------------------------------------------------------------------------
# Plan outline and edge section
# --------------------------------------------------------------------------------------

def plan_outline(q, side_breaks=(), top_breaks=(), bottom_breaks=()):
    """The body silhouette, counter-clockwise seen from the front: [(x, z, nx, nz)].

    Straights with superellipse corners. Corners are sampled at equal steps of the
    normal angle so the highlight turns evenly. Breaks put a vertex at an exact place:
    side_breaks (label, side sign, z), top_breaks and bottom_breaks (label, x).
    Returns the points and {label: index}."""
    n, a = CORNER_N, CORNER_EXT
    cx, cz = BODY_W / 2 - a, BODY_H / 2 - a

    def unit_point(phi):
        if phi <= 1e-12:
            return 1.0, 0.0
        if phi >= pi / 2 - 1e-12:
            return 0.0, 1.0
        t = atan(tan(phi) ** (n / (2 * (n - 1))))
        return cos(t) ** (2 / n), sin(t) ** (2 / n)

    def phi_at_height(zl):
        return atan(tan(asin(zl ** (n / 2))) ** (2 * (n - 1) / n))

    pts, labels = [], {}

    def add(x, z, nx, nz, label=None):
        if label:
            labels[label] = len(pts)
        pts.append((x, z, nx, nz))

    def with_fill(items, half):
        """Add evenly spaced points along a straight, clear of the labelled breaks (which
        come in pairs bounding a hole or a hairline, and must stay neighbours)."""
        items = sorted(items)
        spans = [(items[k][0], items[k + 1][0]) for k in range(0, len(items) - 1, 2)]
        count = max(1, ceil(2 * half / q["straight"]))
        for k in range(1, count):
            t = -half + 2 * half * k / count
            if all(t < lo - 0.3 or t > hi + 0.3 for lo, hi in spans):
                items.append((t, None))
        for lo, hi in spans:
            inner = max(1, ceil((hi - lo) / q["hole"]))
            items += [(lo + (hi - lo) * k / inner, None) for k in range(1, inner)]
        return sorted(items)

    def straight_side(sx, ascending):
        items = with_fill([(z, lab) for lab, s, z in side_breaks if s == sx and abs(z) < cz], cz)
        for z, lab in (items if ascending else items[::-1]):
            add(sx * BODY_W / 2, z, sx, 0.0, lab)

    def straight_end(sz, breaks, ascending):
        items = with_fill([(x, lab) for lab, x in breaks], cx)
        for x, lab in (items if ascending else items[::-1]):
            add(x, sz * BODY_H / 2, 0.0, sz, lab)

    def corner(sx, sz, ascending):
        items = [(pi / 2 * k / q["corner"], None) for k in range(q["corner"] + 1)]
        for lab, s, z in side_breaks:
            if s == sx and z * sz > cz:
                items.append((phi_at_height((abs(z) - cz) / a), lab))
        for phi, lab in sorted(items, key=lambda it: it[0], reverse=not ascending):
            px, pz = unit_point(phi)
            add(sx * (cx + a * px), sz * (cz + a * pz), sx * cos(phi), sz * sin(phi), lab)

    straight_side(+1, True)
    corner(+1, +1, True)
    straight_end(+1, top_breaks, False)
    corner(-1, +1, False)
    straight_side(-1, False)
    corner(-1, -1, True)
    straight_end(-1, bottom_breaks, True)
    corner(+1, -1, False)
    return pts, labels


def edge_point(theta, inset=0.0):
    """The stone edge half-ellipse at parameter theta (-90 deg front face, +90 back
    face), optionally offset inwards along its normal: (f, g, nf, ng)."""
    c, s = cos(theta), sin(theta)
    nf, ng = c / EDGE_DEPTH, s / (BODY_D / 2)
    length = hypot(nf, ng)
    nf, ng = nf / length, ng / length
    return (-EDGE_DEPTH * (1 - c) - inset * nf, BODY_D / 2 * s - inset * ng, nf, ng)


def edge_strip(t0, t1, q, inset=0.0):
    steps = max(2, ceil(abs(math.degrees(t1 - t0)) / q["edge_deg"]))
    return [edge_point(t0 + (t1 - t0) * k / steps, inset) for k in range(steps + 1)]


def lip_strip(theta, facing):
    """The wall a part turns inwards at a seam. facing=+1 looks towards larger theta."""
    f, g, nf, ng = edge_point(theta)
    tf, tg = -EDGE_DEPTH * sin(theta), BODY_D / 2 * cos(theta)
    length = hypot(tf, tg)
    tf, tg = facing * tf / length, facing * tg / length
    return [(f, g, tf, tg), (f - LIP * nf, g - LIP * ng, tf, tg)]


def end_surface(x, y, sz):
    """Point and normal of the top (sz=+1) or bottom (sz=-1) edge over its straight run."""
    s = y / (BODY_D / 2)
    c = sqrt(1 - s * s)
    return (Vector((x, y, sz * (BODY_H / 2 - EDGE_DEPTH * (1 - c)))),
            Vector((0.0, s / (BODY_D / 2), sz * c / EDGE_DEPTH)).normalized())


def side_surface(y, z):
    """Point and normal of the right-hand (+X) edge over its straight run."""
    s = y / (BODY_D / 2)
    c = sqrt(1 - s * s)
    return (Vector((BODY_W / 2 - EDGE_DEPTH * (1 - c), y, z)),
            Vector((c / EDGE_DEPTH, s / (BODY_D / 2), 0.0)).normalized())


# --------------------------------------------------------------------------------------
# Materials
# --------------------------------------------------------------------------------------

def _material(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    return mat, nt, out


def _principled(name, base, roughness, metallic=0.0, **inputs):
    mat, nt, out = _material(name)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (*base, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    for key, value in inputs.items():
        bsdf.inputs[key].default_value = value
    nt.links.new(bsdf.outputs[0], out.inputs["Surface"])
    mat.diffuse_color = (*base, 1.0)
    mat.metallic, mat.roughness = metallic, roughness
    return mat, nt, bsdf


def _gradient_nodes(nt, stops):
    """Object coordinates -> diagonal position -> ColorRamp with the finish colours."""
    coord = nt.nodes.new("ShaderNodeTexCoord")
    dot = nt.nodes.new("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    dot.inputs[1].default_value = (-0.5 / (BODY_W * MM), 0.0, 0.5 / (BODY_H * MM))
    nt.links.new(coord.outputs["Object"], dot.inputs[0])
    add = nt.nodes.new("ShaderNodeMath")
    add.operation = "ADD"
    add.use_clamp = True
    add.inputs[1].default_value = 0.5
    nt.links.new(dot.outputs["Value"], add.inputs[0])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "EASE"
    elements = ramp.color_ramp.elements
    while len(elements) < len(stops):
        elements.new(0.5)
    for element, (pos, colour) in zip(elements, stops):
        element.position = pos
        element.color = (*colour, 1.0)
    nt.links.new(add.outputs[0], ramp.inputs[0])
    return ramp.outputs["Color"]


def _image_from_rows(name, width, height, pixel):
    img = bpy.data.images.new(name, width, height, alpha=False)
    buf = []
    for j in range(height):
        for i in range(width):
            buf.extend((*(linear_to_srgb(c) for c in pixel((i + 0.5) / width, (j + 0.5) / height)), 1.0))
    img.pixels.foreach_set(buf)
    img.pack()
    return img


def _thin_glass(name, ior, roughness):
    """Cover glass bonded to what lies under it: one reflecting surface, no refraction."""
    mat, nt, out = _material(name)
    fresnel = nt.nodes.new("ShaderNodeFresnel")
    fresnel.inputs["IOR"].default_value = ior
    clear = nt.nodes.new("ShaderNodeBsdfTransparent")
    gloss = nt.nodes.new("ShaderNodeBsdfGlossy")
    gloss.inputs["Roughness"].default_value = roughness
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(fresnel.outputs[0], mix.inputs[0])
    nt.links.new(clear.outputs[0], mix.inputs[1])
    nt.links.new(gloss.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    mat.diffuse_color = (0.02, 0.02, 0.02, 0.35)
    return mat


def _coated_lens(name, coat, ior, gain):
    """Refracting optical glass whose surface reflection carries the coating colour.
    Shadow rays pass straight through, so what sits behind the glass is lit directly
    instead of by noisy caustics."""
    mat, nt, out = _material(name)
    fresnel = nt.nodes.new("ShaderNodeFresnel")
    fresnel.inputs["IOR"].default_value = ior
    scale = nt.nodes.new("ShaderNodeMath")
    scale.operation = "MULTIPLY"
    scale.use_clamp = True
    scale.inputs[1].default_value = gain
    nt.links.new(fresnel.outputs[0], scale.inputs[0])
    refr = nt.nodes.new("ShaderNodeBsdfRefraction")
    refr.inputs["IOR"].default_value = ior
    refr.inputs["Roughness"].default_value = 0.0
    gloss = nt.nodes.new("ShaderNodeBsdfGlossy")
    gloss.inputs["Color"].default_value = (*coat, 1.0)
    gloss.inputs["Roughness"].default_value = 0.0
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(scale.outputs[0], mix.inputs[0])
    nt.links.new(refr.outputs[0], mix.inputs[1])
    nt.links.new(gloss.outputs[0], mix.inputs[2])
    # The coating's glint: a soft source that only the coatings see, so it can sit where no
    # card could without also showing in the cover glass. A shot aims it and turns it up
    # (nodes CoatLight, CoatSpot, CoatGain); left alone it adds nothing.
    geo = nt.nodes.new("ShaderNodeNewGeometry")

    def vector(operation, a, b):
        node = nt.nodes.new("ShaderNodeVectorMath")
        node.operation = operation
        nt.links.new(a, node.inputs[0])
        nt.links.new(b, node.inputs["Scale" if operation == "SCALE" else 1])
        return node.outputs["Value" if operation == "DOT_PRODUCT" else "Vector"]

    def times(a, b, name=None):
        node = nt.nodes.new("ShaderNodeMath")
        node.operation = "MULTIPLY"
        nt.links.new(a, node.inputs[0])
        if isinstance(b, float):
            node.inputs[1].default_value = b
        else:
            nt.links.new(b, node.inputs[1])
        if name:
            node.name = name
        return node.outputs[0]

    normal, incoming = geo.outputs["Normal"], geo.outputs["Incoming"]
    mirrored = vector("SUBTRACT", vector("SCALE", normal, times(vector("DOT_PRODUCT", normal, incoming), 2.0)),
                      incoming)
    light = nt.nodes.new("ShaderNodeCombineXYZ")
    light.name = "CoatLight"
    light.inputs[2].default_value = 1.0
    spot = nt.nodes.new("ShaderNodeMapRange")
    spot.name = "CoatSpot"
    spot.interpolation_type = "SMOOTHSTEP"
    spot.inputs["From Min"].default_value = 0.9945      # cos 6 degrees
    spot.inputs["From Max"].default_value = 0.9990      # cos 2.5 degrees
    nt.links.new(vector("DOT_PRODUCT", mirrored, light.outputs[0]), spot.inputs["Value"])
    front = nt.nodes.new("ShaderNodeMath")
    front.operation = "SUBTRACT"
    front.inputs[0].default_value = 1.0
    nt.links.new(geo.outputs["Backfacing"], front.inputs[1])
    glint = nt.nodes.new("ShaderNodeEmission")
    glint.inputs["Color"].default_value = (*coat, 1.0)
    nt.links.new(times(times(spot.outputs["Result"], 0.0, "CoatGain"), front.outputs[0]), glint.inputs["Strength"])
    lit = nt.nodes.new("ShaderNodeAddShader")
    nt.links.new(mix.outputs[0], lit.inputs[0])
    nt.links.new(glint.outputs[0], lit.inputs[1])
    mat.cycles.emission_sampling = "NONE"

    path = nt.nodes.new("ShaderNodeLightPath")
    clear = nt.nodes.new("ShaderNodeBsdfTransparent")
    clear.inputs["Color"].default_value = (0.92, 0.92, 0.92, 1.0)
    shadow = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(path.outputs["Is Shadow Ray"], shadow.inputs[0])
    nt.links.new(lit.outputs[0], shadow.inputs[1])
    nt.links.new(clear.outputs[0], shadow.inputs[2])
    nt.links.new(shadow.outputs[0], out.inputs["Surface"])
    mat.diffuse_color = (*coat, 0.4)
    return mat


# radius (1.0 at the screen's side edges) -> colour: the cut face of a mango, cream at the
# stone out to blush at the skin, then down to a deep red-brown in the corners
WALLPAPER_RAMP = [(0.00, "FFF0B8"), (0.30, "FFD24A"), (0.62, "F7A315"), (1.00, "E2531F"), (1.58, "7C2413")]


def wallpaper_pixels(width, height):
    """The procedural wallpaper as display-encoded RGB, height x width x 3, row 0 at the
    bottom. A radial wash through WALLPAPER_RAMP with faint fibres running out from the
    centre, as in the flesh of a cut mango. No text, no clock, no icons."""
    import numpy as np
    aspect = height / width
    x = (np.arange(width) + 0.5) / width * 2 - 1
    y = ((np.arange(height) + 0.5) / height * 2 - 1) * aspect
    gx, gy = np.meshgrid(x, y)
    dx, dy = gx, (gy - 0.10 * aspect) / 1.45
    r = np.hypot(dx, dy)
    theta = np.arctan2(dy, dx)

    stops = [(pos, np.array(hex_linear(h))) for pos, h in WALLPAPER_RAMP]
    rgb = np.empty((height, width, 3))
    rgb[:] = stops[-1][1]
    for (p0, c0), (p1, c1) in zip(stops[::-1][1:], stops[::-1]):
        f = np.clip((r - p0) / (p1 - p0), 0.0, 1.0)
        f = (f * f * (3 - 2 * f))[..., None]
        rgb = np.where((r < p1)[..., None], c0 + (c1 - c0) * f, rgb)

    rng = np.random.default_rng(20261205)

    def strands(count, turn):
        table = rng.random(count)
        u = ((theta + turn) / (2 * np.pi) + 0.5) * count
        i = np.floor(u).astype(int)
        f = u - i
        f = f * f * (3 - 2 * f)
        return table[i % count] * (1 - f) + table[(i + 1) % count] * f

    sway = 0.012 * np.sin(7.0 * r + 5.0 * strands(11, 0.0))
    fibre = 0.45 * strands(120, sway) + 0.35 * strands(310, sway) + 0.20 * strands(760, sway) - 0.5
    reach = np.clip((r - 0.10) / 0.55, 0.0, 1.0)
    reach = reach * reach * (3 - 2 * reach)
    rgb = rgb * (1.0 + 0.11 * (fibre * reach)[..., None])
    rgb = np.clip(rgb, 0.0, 1.0)
    return np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * rgb ** (1 / 2.4) - 0.055)


def _wallpaper_image(width, height):
    import numpy as np
    name = f"Wallpaper{width}"
    if name in bpy.data.images:
        return bpy.data.images[name]
    img = bpy.data.images.new(name, width, height, alpha=False)
    px = wallpaper_pixels(width, height)
    img.pixels.foreach_set(np.concatenate([px, np.ones((height, width, 1))], axis=2).astype(np.float32).ravel())
    img.pack()
    return img


def _outline_tangent(nt, bsdf):
    """Tangent along the body outline for a surface swept round it: the outline runs
    square to both the surface normal and the phone's thickness axis."""
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    local = nt.nodes.new("ShaderNodeVectorTransform")
    local.vector_type, local.convert_from, local.convert_to = "NORMAL", "WORLD", "OBJECT"
    cross = nt.nodes.new("ShaderNodeVectorMath")
    cross.operation = "CROSS_PRODUCT"
    cross.inputs[0].default_value = (0.0, 1.0, 0.0)
    unit = nt.nodes.new("ShaderNodeVectorMath")
    unit.operation = "NORMALIZE"
    world = nt.nodes.new("ShaderNodeVectorTransform")
    world.vector_type, world.convert_from, world.convert_to = "VECTOR", "OBJECT", "WORLD"
    nt.links.new(geo.outputs["Normal"], local.inputs[0])
    nt.links.new(local.outputs[0], cross.inputs[1])
    nt.links.new(cross.outputs["Vector"], unit.inputs[0])
    nt.links.new(unit.outputs["Vector"], world.inputs[0])
    nt.links.new(world.outputs[0], bsdf.inputs["Tangent"])


def _front_only(nt, emit, out):
    """Wire an emitter so only its front face glows; the panel's back is black, so the
    screen cannot be seen from behind through the edge of the front glass."""
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    dark = nt.nodes.new("ShaderNodeBsdfDiffuse")
    dark.inputs["Color"].default_value = (0.003, 0.003, 0.003, 1.0)
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(geo.outputs["Backfacing"], mix.inputs[0])
    nt.links.new(emit.outputs[0], mix.inputs[1])
    nt.links.new(dark.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])


def _noise(nt, scale, detail=0.0):
    coord = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = detail
    nt.links.new(coord.outputs["Object"], noise.inputs["Vector"])
    return noise


def _range(nt, socket, lo, hi):
    node = nt.nodes.new("ShaderNodeMapRange")
    node.inputs["From Min"].default_value = 0.25
    node.inputs["From Max"].default_value = 0.75
    node.inputs["To Min"].default_value = lo
    node.inputs["To Max"].default_value = hi
    nt.links.new(socket, node.inputs["Value"])
    return node.outputs["Result"]


def _imperfect_coat(nt, bsdf, roughness):
    """No sheet of glass is perfect: the coat's polish wanders a little from place to place,
    and its surface is a hair off flat, so a strip light's edge is not ruled with a pen."""
    smudge = _noise(nt, 1.0 / 0.014, 3.0)
    nt.links.new(_range(nt, smudge.outputs["Fac"], roughness * (1 - COAT_SMUDGE), roughness * (1 + COAT_SMUDGE)),
                 bsdf.inputs["Coat Roughness"])
    wave = _noise(nt, 1.0 / 0.030)
    centre = nt.nodes.new("ShaderNodeVectorMath")
    centre.operation = "SUBTRACT"
    centre.inputs[1].default_value = (0.5, 0.5, 0.5)
    tip = nt.nodes.new("ShaderNodeVectorMath")
    tip.operation = "SCALE"
    tip.inputs["Scale"].default_value = COAT_WAVE * 4.0     # the noise spans about a quarter either way
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    add = nt.nodes.new("ShaderNodeVectorMath")
    add.operation = "ADD"
    unit = nt.nodes.new("ShaderNodeVectorMath")
    unit.operation = "NORMALIZE"
    nt.links.new(wave.outputs["Color"], centre.inputs[0])
    nt.links.new(centre.outputs["Vector"], tip.inputs[0])
    nt.links.new(geo.outputs["Normal"], add.inputs[0])
    nt.links.new(tip.outputs["Vector"], add.inputs[1])
    nt.links.new(add.outputs["Vector"], unit.inputs[0])
    nt.links.new(unit.outputs["Vector"], bsdf.inputs["Coat Normal"])


def _grained(nt, bsdf):
    """Blasted, anodised metal is not one roughness: a fine grain keeps its sheen alive."""
    lo, hi, size = FRAME_GRAIN
    nt.links.new(_range(nt, _noise(nt, 1.0 / size, 1.0).outputs["Fac"], lo, hi), bsdf.inputs["Roughness"])


def make_materials(finish, target="cycles", screen=True):
    """target 'cycles' is the render look; 'gltf' swaps the procedural and mixed
    shaders for plain Principled ones that the glTF exporter can carry. screen=False
    leaves the display off: deep neutral black."""
    stops_hex, frame_hex = FINISHES[finish]
    stops = [(p, hex_linear(h)) for p, h in stops_hex]
    frame = hex_linear(frame_hex)
    metal = lighten(frame, FRAME_HAZE)
    m = {}

    # satin colour under a clear coat; the mark is the same glass polished, coat and all
    for key, rough, coat in (("BackGlass", BACK_ROUGHNESS, COAT_ROUGHNESS), ("Mark", MARK_ROUGHNESS, 0.02)):
        mat, nt, bsdf = _principled(key, stops[len(stops) // 2][1], rough, IOR=1.5, **{
            "Coat Weight": 1.0, "Coat Roughness": coat, "Coat IOR": COAT_IOR,
            "Specular IOR Level": BACK_SPECULAR if key == "BackGlass" else 0.5})
        if target == "gltf":
            tex = nt.nodes.new("ShaderNodeTexImage")
            if "GradientRamp" not in bpy.data.images:
                _image_from_rows("GradientRamp", 256, 4, lambda u, v: ramp_colour(stops, u))
            tex.image = bpy.data.images["GradientRamp"]
            tex.extension = "EXTEND"
            nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        else:
            nt.links.new(_gradient_nodes(nt, stops), bsdf.inputs["Base Color"])
            if key == "BackGlass":
                _imperfect_coat(nt, bsdf, coat)
            if key == "BackGlass" and FROST_TILT > 0:
                # the satin grain: the base's normal is tipped a hair by a fine noise, under a
                # coat that stays smooth. It is read as a vector, not through a bump node, so
                # there are no screen-space derivatives to alias into lines when the grain is
                # near a pixel in size.
                coord = nt.nodes.new("ShaderNodeTexCoord")
                turn = nt.nodes.new("ShaderNodeMapping")
                turn.inputs["Rotation"].default_value = (0.35, 0.60, 0.95)
                noise = nt.nodes.new("ShaderNodeTexNoise")
                noise.inputs["Scale"].default_value = 1.0 / FROST_GRAIN
                noise.inputs["Detail"].default_value = 2.0
                centre = nt.nodes.new("ShaderNodeVectorMath")
                centre.operation = "SUBTRACT"
                centre.inputs[1].default_value = (0.5, 0.5, 0.5)
                tip = nt.nodes.new("ShaderNodeVectorMath")
                tip.operation = "SCALE"
                tip.inputs["Scale"].default_value = FROST_TILT
                geo = nt.nodes.new("ShaderNodeNewGeometry")
                add = nt.nodes.new("ShaderNodeVectorMath")
                add.operation = "ADD"
                unit = nt.nodes.new("ShaderNodeVectorMath")
                unit.operation = "NORMALIZE"
                nt.links.new(coord.outputs["Object"], turn.inputs["Vector"])
                nt.links.new(turn.outputs["Vector"], noise.inputs["Vector"])
                nt.links.new(noise.outputs["Color"], centre.inputs[0])
                nt.links.new(centre.outputs["Vector"], tip.inputs[0])
                nt.links.new(geo.outputs["Normal"], add.inputs[0])
                nt.links.new(tip.outputs["Vector"], add.inputs[1])
                nt.links.new(add.outputs["Vector"], unit.inputs[0])
                nt.links.new(unit.outputs["Vector"], bsdf.inputs["Normal"])
        m[key] = mat

    if target == "gltf":
        m["Frame"] = _principled("Frame", metal, FRAME_ROUGHNESS, FRAME_METALLIC, **ANODISE)[0]
        m["CameraRing"] = _principled("CameraRing", metal, RING_ROUGHNESS, FRAME_METALLIC, **ANODISE)[0]
    else:
        m["Frame"], nt, bsdf = _principled("Frame", metal, FRAME_ROUGHNESS, FRAME_METALLIC, Anisotropic=FRAME_ANISOTROPY,
                                        **ANODISE)
        _outline_tangent(nt, bsdf)
        _grained(nt, bsdf)
        # the ring's faces are turned: the tangent runs round the axis
        ring, nt, bsdf = _principled("CameraRing", metal, RING_ROUGHNESS, FRAME_METALLIC, Anisotropic=RING_ANISOTROPY,
                                     **ANODISE)
        tangent = nt.nodes.new("ShaderNodeTangent")
        tangent.direction_type = "RADIAL"
        tangent.axis = "Y"
        nt.links.new(tangent.outputs[0], bsdf.inputs["Tangent"])
        _grained(nt, bsdf)
        m["CameraRing"] = ring
    m["RingChamfer"] = _principled("RingChamfer", lighten(frame, 0.10), CHAMFER_ROUGHNESS, 1.0)[0]
    m["Buttons"], nt, bsdf = _principled("Buttons", metal, BUTTON_ROUGHNESS, FRAME_METALLIC, **ANODISE)
    if target != "gltf":
        _grained(nt, bsdf)
    m["ButtonEdges"] = _principled("ButtonEdges", lighten(frame, 0.10), BUTTON_EDGE_ROUGHNESS, 1.0)[0]
    m["Antenna"] = _principled("Antenna", lighten(frame, 0.16), 0.34, 0.35)[0]
    m["Core"] = _principled("Core", (0.004, 0.004, 0.004), 0.6, **{"Specular IOR Level": 0.0})[0]
    m["Gap"] = _principled("Gap", (0.002, 0.002, 0.002), 0.8, **{"Specular IOR Level": 0.0})[0]
    m["Port"] = _principled("Port", (0.025, 0.024, 0.022), 0.45, 0.7)[0]
    m["PortTongue"] = _principled("PortTongue", (0.035, 0.035, 0.035), 0.4)[0]
    m["CameraBlack"] = _principled("CameraBlack", (0.004, 0.0035, 0.003), 0.5,
                                   **{"Specular IOR Level": 0.0})[0]
    m["HaloFlash"] = _principled(
        "HaloFlash", (0.74, 0.70, 0.63), 0.55,
        **{"Subsurface Weight": 0.6, "Subsurface Radius": (0.6, 0.5, 0.4), "Subsurface Scale": 0.0004,
           "Emission Color": (1.0, 0.86, 0.66, 1.0), "Emission Strength": HALO_STRENGTH})[0]
    barrel, nt, bsdf = _principled("LensBarrel", (0.012, 0.012, 0.011), 0.32, 0.0, Anisotropic=0.85,
                                   **{"Specular IOR Level": 0.8})
    tangent = nt.nodes.new("ShaderNodeTangent")
    tangent.direction_type = "RADIAL"
    tangent.axis = "Y"
    nt.links.new(tangent.outputs[0], bsdf.inputs["Tangent"])
    m["LensBarrel"] = barrel
    # the cut edge of each barrel step: bare dark metal that catches a thin line of light
    m["BarrelEdges"] = _principled("BarrelEdges", (0.26, 0.25, 0.23), 0.35, 0.4)[0]
    m["Sensor"] = _principled("Sensor", (0.010, 0.014, 0.008), 0.22,
                              **{"Specular Tint": (0.8, 1.0, 0.5, 1.0)})[0]
    m["SelfieLens"] = _principled("SelfieLens", (0.003, 0.003, 0.003), 0.03, IOR=1.6,
                                  **{"Specular Tint": (1.0, 0.72, 0.36, 1.0)})[0]

    if target == "gltf":
        m["FrontGlass"] = _principled("FrontGlass", (1.0, 1.0, 1.0), 0.02, IOR=1.5,
                                      **{"Transmission Weight": 1.0})[0]
        m["CameraGlass"] = _principled("CameraGlass", (1.0, 1.0, 1.0), 0.0, IOR=1.52,
                                       **{"Transmission Weight": 1.0})[0]
        m["Lens1"] = _principled("Lens1", (0.004, 0.004, 0.004), 0.02, IOR=1.7,
                                 **{"Specular Tint": (1.0, 0.62, 0.18, 1.0)})[0]
    else:
        m["FrontGlass"] = _thin_glass("FrontGlass", 1.5, 0.012)
        m["CameraGlass"] = _thin_glass("CameraGlass", 1.52, 0.0)
        # anti-reflection coatings: what little the glass reflects comes back amber or green
        m["Lens1"] = _coated_lens("Lens1", (1.00, 0.56, 0.13), 1.60, 0.32)
        m["Lens2"] = _coated_lens("Lens2", (0.40, 0.95, 0.26), 1.62, 0.60)
        m["Lens3"] = _coated_lens("Lens3", (1.00, 0.42, 0.08), 1.74, 0.50)

    disp, nt, out = _material("Display")
    if not screen:
        off = nt.nodes.new("ShaderNodeBsdfPrincipled")
        off.inputs["Base Color"].default_value = (0.004, 0.004, 0.004, 1.0)
        off.inputs["Roughness"].default_value = 0.4
        nt.links.new(off.outputs[0], out.inputs["Surface"])
    else:
        tex = nt.nodes.new("ShaderNodeTexImage")
        if WALLPAPER_IMAGE:
            tex.image = bpy.data.images.load(WALLPAPER_IMAGE)
        elif target == "gltf":
            tex.image = _wallpaper_image(WALLPAPER_SIZE[0] // 4, WALLPAPER_SIZE[1] // 4)
        else:
            tex.image = _wallpaper_image(*WALLPAPER_SIZE)
        tex.extension = "EXTEND"
        if target == "gltf":
            pb = nt.nodes.new("ShaderNodeBsdfPrincipled")
            pb.inputs["Base Color"].default_value = (0, 0, 0, 1)
            pb.inputs["Roughness"].default_value = 0.4
            pb.inputs["Emission Strength"].default_value = 1.0
            nt.links.new(tex.outputs["Color"], pb.inputs["Emission Color"])
            nt.links.new(pb.outputs[0], out.inputs["Surface"])
        else:
            emit = nt.nodes.new("ShaderNodeEmission")
            emit.inputs["Strength"].default_value = DISPLAY_STRENGTH
            nt.links.new(tex.outputs["Color"], emit.inputs["Color"])
            _front_only(nt, emit, out)
    m["Display"] = disp
    return m


# --------------------------------------------------------------------------------------
# Parts
# --------------------------------------------------------------------------------------

def _holes():
    """(name, end sign, x centre, width, height, depth) for the top and bottom openings."""
    return [
        ("usb", -1, 0.0, USB_W, USB_H, 4.2),
        ("speaker", -1, SPEAKER_OFFSET, SPEAKER_W, SPEAKER_H, 1.4),
        ("mic_bottom", -1, MIC_BOTTOM_OFFSET, MIC_D, MIC_D, 1.2),
        ("mic_top", +1, MIC_TOP_OFFSET, MIC_D, MIC_D, 1.2),
    ]


def build_body(root, mats, q):
    half_ant = ANTENNA_W / 2
    ant_z = BODY_H / 2 - ANTENNA_FROM_END
    side_breaks, ant_pairs = [], []
    for sx in (+1, -1):
        for sz in (+1, -1):
            a, b = f"ant{sx}{sz}a", f"ant{sx}{sz}b"
            side_breaks += [(a, sx, sz * (ant_z - half_ant)), (b, sx, sz * (ant_z + half_ant))]
            ant_pairs.append((a, b))
    end_breaks = {+1: [], -1: []}
    for name, sz, xc, w, h, depth in _holes():
        end_breaks[sz] += [(f"{name}a", xc - w / 2 - HOLE_MARGIN), (f"{name}b", xc + w / 2 + HOLE_MARGIN)]
    outline, labels = plan_outline(q, side_breaks, end_breaks[+1], end_breaks[-1])

    def segments(a, b):
        i0, i1 = sorted((labels[a], labels[b]))
        return set(range(i0, i1))

    ant_segs = set().union(*(segments(a, b) for a, b in ant_pairs))
    hole_segs = set().union(*(segments(f"{h[0]}a", f"{h[0]}b") for h in _holes()))

    # --- back glass: seam lip, the edge curve, then the flat with the camera opening
    mb = MeshBuilder()
    back_edge = edge_strip(THETA_GLASS, pi / 2, q)
    grids = sweep(mb, PLAN, outline, [lip_strip(THETA_GLASS, -1), back_edge])
    f_flat = back_edge[-1][0]
    outer = [(col[-1], x + f_flat * nx, z + f_flat * nz) for col, (x, z, nx, nz) in zip(grids[1], outline)]
    inner = []
    for k in range(q["lathe"]):
        a = 2 * pi * k / q["lathe"]
        u, v = CAM_X + CAM_HOLE_R * cos(a), CAM_Z + CAM_HOLE_R * sin(a)
        inner.append((mb.vert((u, BODY_D / 2, v), (0, 1, 0)), u, v))
    fill_with_holes(mb, outer, [inner])
    mb.to_object("BackGlass", mats["BackGlass"], root, uv=lambda p: (gradient_t(p.x, p.z), 0.5))

    # --- front glass: the flat, the edge curve, then the seam lip
    mb = MeshBuilder()
    grids = sweep(mb, PLAN, outline, [edge_strip(-pi / 2, -THETA_GLASS, q), lip_strip(-THETA_GLASS, +1)])
    mb.face(*[col[0] for col in grids[0]])
    mb.to_object("FrontGlass", mats["FrontGlass"], root)

    # --- frame and antenna hairlines: the same strip of the edge curve, split by run
    frame_strips = [lip_strip(-THETA_FRAME, -1), edge_strip(-THETA_FRAME, THETA_FRAME, q),
                    lip_strip(THETA_FRAME, +1)]
    mb = MeshBuilder()
    grids = sweep(mb, PLAN, outline, frame_strips, keep=lambda i: i not in ant_segs and i not in hole_segs)
    ports = MeshBuilder()
    for name, sz, xc, w, h, depth in _holes():
        _hole(mb, ports, grids, labels[f"{name}a"], labels[f"{name}b"], sz, xc, w, h, depth, q)
    mb.to_object("Frame", mats["Frame"], root)
    ports.to_object("PortAndHoles", mats["Port"], root)

    mb = MeshBuilder()
    sweep(mb, PLAN, outline, frame_strips, keep=lambda i: i in ant_segs)
    mb.to_object("AntennaLines", mats["Antenna"], root)

    # --- USB tongue
    mb = MeshBuilder()
    _box(mb, (0.0, 0.0, -BODY_H / 2 + 2.4), (USB_W - 1.9, 0.7, 3.2))
    mb.to_object("PortTongue", mats["PortTongue"], root)

    # --- dark core: the edge curve offset inwards, capped under the front glass
    mb = MeshBuilder()
    grids = sweep(mb, PLAN, outline, [edge_strip(-pi / 2, pi / 2, q, CORE_INSET)])
    mb.face(*[col[0] for col in grids[0]])
    mb.to_object("Core", mats["Core"], root)

    # --- the black print under the front glass's edge, from the frame in to the display, so
    #     nothing shows through the rim of the glass when the phone is seen from behind
    mb = MeshBuilder()
    theta_display = -acos(1.0 - DISPLAY_INSET / EDGE_DEPTH)
    sweep(mb, PLAN, outline, [edge_strip(theta_display, -THETA_GLASS, q, MASK_INSET)])
    mb.to_object("EdgeMask", mats["Core"], root)

    # --- display: the outline offset by the bezel, with the selfie pinhole
    mb = MeshBuilder()
    y = -BODY_D / 2 + DISPLAY_DEPTH
    outer = []
    for (x, z, nx, nz) in outline:
        u, v = x - DISPLAY_INSET * nx, z - DISPLAY_INSET * nz
        outer.append((mb.vert((u, y, v), (0, -1, 0)), u, v))
    inner = []
    n = max(24, q["lathe"] // 4)
    for k in range(n):
        a = 2 * pi * k / n
        u, v = SELFIE_D / 2 * cos(a), SELFIE_Z + SELFIE_D / 2 * sin(a)
        inner.append((mb.vert((u, y, v), (0, -1, 0)), u, v))
    fill_with_holes(mb, outer, [inner])
    dw, dh = BODY_W - 2 * DISPLAY_INSET, BODY_H - 2 * DISPLAY_INSET
    # the procedural wallpaper keeps its proportions; a given image is laid edge to edge
    crop = 1.0 if WALLPAPER_IMAGE else (dw / dh) * (WALLPAPER_SIZE[1] / WALLPAPER_SIZE[0])
    mb.to_object("Display", mats["Display"], root, uv=lambda p: (p.x / dw * crop + 0.5, p.z / dh + 0.5))

    # --- selfie lens in the pinhole
    basis = Basis((0, -BODY_D / 2, SELFIE_Z), (1, 0, 0), (0, 0, 1), (0, -1, 0))
    mb = MeshBuilder()
    sweep(mb, basis, circle_skeleton(n), [_cap(6.0, 1.1, -DISPLAY_DEPTH + 0.03, +1, +1, q)])
    mb.to_object("SelfieLens", mats["SelfieLens"], root, origin=basis.o)


def _hole(frame, ports, grids, ia, ib, sz, xc, w, h, depth, q):
    """Cut one opening in the top or bottom of the frame: re-mesh the frame strip between
    two outline breaks around the opening, and add the cavity behind it."""
    grid = grids[1]
    i0, i1 = sorted((ia, ib))
    last = len(grid[0]) - 1

    def dup(i, j):
        k = grid[i][j]
        return (frame.vert(frame.v[k], frame.n[k]), frame.v[k].x, frame.v[k].y)

    loop = [dup(i, 0) for i in range(i0, i1 + 1)]
    loop += [dup(i1, j) for j in range(1, last + 1)]
    loop += [dup(i, last) for i in range(i1 - 1, i0 - 1, -1)]
    loop += [dup(i0, j) for j in range(last - 1, 0, -1)]
    # the seam lips of this run, which the frame sweep skipped
    for lip in (grids[0], grids[2]):
        for i in range(i0, i1):
            frame.face(lip[i][0], lip[i + 1][0], lip[i + 1][1], lip[i][1])

    rim, wall_top, wall_bottom, floor = [], [], [], []
    for (u, v, nu, nv) in pill_skeleton((w - h) / 2, q["pill"]):
        x, y = xc + u + h / 2 * nu, v + h / 2 * nv
        p, n = end_surface(x, y, sz)
        rim.append((frame.vert(p, n), x, y))
        deep = Vector((x, y, sz * (BODY_H / 2 - depth)))
        wall_top.append(ports.vert(p, (-nu, -nv, 0)))
        wall_bottom.append(ports.vert(deep, (-nu, -nv, 0)))
        floor.append(ports.vert(deep, (0, 0, sz)))
    fill_with_holes(frame, loop, [rim])
    count = len(rim)
    for k in range(count):
        k2 = (k + 1) % count
        ports.face(wall_top[k], wall_top[k2], wall_bottom[k2], wall_bottom[k])
    ports.face(*floor)


def _box(mb, centre, size):
    c, s = Vector(centre), Vector(size) / 2
    for axis in range(3):
        for sign in (-1, 1):
            n = Vector((0, 0, 0))
            n[axis] = sign
            a, b = (axis + 1) % 3, (axis + 2) % 3
            quad = []
            for da, db in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                p = c.copy()
                p[axis] += sign * s[axis]
                p[a] += da * s[a]
                p[b] += db * s[b]
                quad.append(mb.vert(p, n))
            mb.face(*quad)


def _cap(radius, r_edge, h_vertex, bulge, facing, q, reverse=False):
    """A spherical cap as a lathe strip, from the axis out to r_edge.
    bulge=+1 puts the vertex at the highest point, -1 at the lowest.
    facing=+1 gives normals with a positive axial part, -1 negative."""
    steps = max(4, q["lens"])
    top = asin(r_edge / radius)
    strip = []
    for k in range(steps + 1):
        a = top * k / steps
        r, drop = radius * sin(a), radius * (1 - cos(a))
        nr, nh = sin(a) * bulge * facing, cos(a) * facing
        strip.append((r, h_vertex - bulge * drop, nr, nh))
    return strip[::-1] if reverse else strip


def _lens_element(mb, basis, skeleton, r_edge, front, back, q):
    """A closed glass element. front/back are (sphere radius, vertex height, bulge)."""
    f = _cap(front[0], r_edge, front[1], front[2], +1, q)
    b = _cap(back[0], r_edge, back[1], back[2], -1, q, reverse=True)
    wall = [(r_edge, f[-1][1], 1.0, 0.0), (r_edge, b[0][1], 1.0, 0.0)]
    sweep(mb, basis, skeleton, [f, wall, b])


def build_camera(root, mats, q, target):
    basis = Basis((CAM_X, BODY_D / 2, CAM_Z), (1, 0, 0), (0, 0, 1), (0, 1, 0))
    sk = circle_skeleton(q["lathe"])
    arc = q["arc_deg"]

    def lathe(name, mat, strips):
        mb = MeshBuilder()
        sweep(mb, basis, sk, strips)
        return mb.to_object(name, mats[mat], root, origin=basis.o)

    r_in, r_out, top = CAM_GLASS_D / 2, RING_OD / 2, RING_HEIGHT
    foot = r_out + (top - RING_CHAMFER + 0.2) * tan(radians(RING_DRAFT_DEG))
    # inner wall and satin top face; the chamfer, a hard-edged polished cone; the drafted wall
    face, chamfer, wall = fillet_polyline(
        [(r_in, top - 0.55), (r_in, top), (r_out - RING_CHAMFER, top), (r_out, top - RING_CHAMFER), (foot, -0.2)],
        [0, 0.03, 0, 0, 0], +1, arc)
    lathe("CameraRing", "CameraRing", [face, wall])
    lathe("RingChamfer", "RingChamfer", [chamfer])

    under = top - 0.48           # the printed underside of the cover glass
    lathe("CameraGlass", "CameraGlass", fillet_polyline(
        [(0.0, top), (r_in - 0.04, top), (r_in - 0.04, under)], [0, 0.05, 0], +1, arc))

    r_lens, r_h0, r_h1 = LENS_D / 2, HALO_ID / 2, HALO_OD / 2
    lathe("CameraBlack", "CameraBlack", [
        [(r_lens, under, 0.0, 1.0), (r_h0, under, 0.0, 1.0)],
        [(r_h1, under, 0.0, 1.0), (r_in, under, 0.0, 1.0)]])

    # halo flash: a shallow frosted channel between the two black bands
    half, dip = (r_h1 - r_h0) / 2, 0.18
    rho = (half * half + dip * dip) / (2 * dip)
    a0 = asin(half / rho)
    steps = max(6, q["lens"] // 3)
    lathe("HaloFlash", "HaloFlash", [[
        ((r_h0 + r_h1) / 2 + rho * sin(a), under - dip + rho * (1 - cos(a)), -sin(a), cos(a))
        for a in (-a0 + 2 * a0 * k / steps for k in range(steps + 1))]])

    if target == "gltf":
        # one dark glossy element stands in for the optics
        mb = MeshBuilder()
        sweep(mb, basis, sk, [_cap(18.0, r_lens, 0.97, +1, +1, q)])
        mb.to_object("Lens_1", mats["Lens1"], root, origin=basis.o)
        lathe("LensBarrel", "LensBarrel", fillet_polyline(
            [(r_lens + 0.05, under), (r_lens + 0.05, 0.2)], [0, 0], -1, arc))
        return

    # Optics, front to back: the 10.5 front element, gently curved so what lies behind it
    # stays crisp; a black barrel stepping down in three rings to the 4.5 aperture, each
    # step's cut edge left bright; then two small elements and the sensor in the dark.
    r_ap = APERTURE_D / 2
    cut = 0.07
    steps = [(4.50, -0.05, -0.75), (3.70, -0.75, -1.45), (2.95, -1.45, -2.10)]
    pts, radii = [(r_lens + 0.05, under)], [0]
    for r_step, ledge, floor in steps:
        pts += [(pts[-1][0], ledge), (r_step + cut, ledge), (r_step, ledge - cut)]
        radii += [0.04, 0, 0]
    pts += [(pts[-1][0], -2.10), (r_ap + cut, -2.10), (r_ap, -2.10 - cut), (r_ap, -2.32), (2.70, -2.45), (2.70, -4.50)]
    radii += [0.04, 0, 0, 0, 0.05, 0]
    strips = fillet_polyline(pts, radii, -1, arc)
    cut_edges = (1, 3, 5, 7)     # the strips between the hard corners that are the four cuts
    lathe("LensBarrel", "LensBarrel", [strip for k, strip in enumerate(strips) if k not in cut_edges])
    lathe("BarrelEdges", "BarrelEdges", [strips[k] for k in cut_edges])
    lathe("Sensor", "Sensor", [[(0.0, -4.50, 0.0, 1.0), (2.70, -4.50, 0.0, 1.0)]])

    elements = [
        ("Lens_1", "Lens1", r_lens, (40.0, 0.95, +1), (60.0, -0.10, -1)),
        ("Lens_2", "Lens2", 2.55, (4.6, -2.36, +1), (7.0, -3.20, +1)),
        ("Lens_3", "Lens3", 2.40, (6.5, -3.75, +1), (30.0, -4.35, -1)),
    ]
    for name, mat, r_edge, front, back in elements:
        mb = MeshBuilder()
        _lens_element(mb, basis, sk, r_edge, front, back, q)
        mb.to_object(name, mats[mat], root, origin=basis.o)


def read_mark_outline(q):
    """The mark's outline from the SVG path, in SVG units (x right, y down)."""
    with open(MARK_SVG, "r", encoding="utf-8") as fh:
        d = re.search(r'<path[^>]*\sd="([^"]+)"', fh.read()).group(1)
    tokens = re.findall(r"[MmCcLlZz]|-?\d*\.?\d+(?:[eE]-?\d+)?", d)
    pts, cur, cmd, i = [], Vector((0, 0)), None, 0

    def take(count):
        nonlocal i
        vals = [float(t) for t in tokens[i:i + count]]
        i += count
        return vals

    while i < len(tokens):
        if tokens[i].isalpha():
            cmd = tokens[i]
            i += 1
            continue
        if cmd in "MmLl":
            p = Vector(take(2))
            cur = cur + p if cmd.islower() else p
            pts.append(cur.copy())
            cmd = "l" if cmd == "m" else ("L" if cmd == "M" else cmd)
        elif cmd in "Cc":
            v = take(6)
            ctrl = [Vector(v[k:k + 2]) + (cur if cmd == "c" else Vector((0, 0))) for k in (0, 2, 4)]
            for s in range(1, q["bezier"] + 1):
                t = s / q["bezier"]
                pts.append(cur * (1 - t) ** 3 + ctrl[0] * 3 * t * (1 - t) ** 2
                           + ctrl[1] * 3 * t * t * (1 - t) + ctrl[2] * t ** 3)
            cur = ctrl[2]
        else:
            raise ValueError(f"unsupported path command {cmd}")
    if (pts[0] - pts[-1]).length < 1e-6:
        pts.pop()
    return pts


def build_mark(root, mats, q):
    """The bitten mango, inlaid a hair proud of the back. Seen from behind the phone the
    viewer's right is -X, so SVG x maps to -X and SVG y (down) to -Z: it reads exactly as
    drawn, the scoop on the left flank and the beak at the lower right."""
    pts = read_mark_outline(q)
    x0, x1 = min(p.x for p in pts), max(p.x for p in pts)
    y0, y1 = min(p.y for p in pts), max(p.y for p in pts)
    scale = MARK_WIDTH / (x1 - x0)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    mb = MeshBuilder()
    y = BODY_D / 2 + MARK_PROUD
    flat = [Vector((MARK_X - (p.x - cx) * scale, y, MARK_Z - (p.y - cy) * scale)) for p in pts]
    idx = [mb.vert(p, (0, 1, 0)) for p in flat]
    for tri in tessellate_polygon([[Vector((p.x, p.z, 0)) for p in flat]]):
        mb.face(*(idx[k] for k in tri))
    mb.to_object("Mark", mats["Mark"], root, uv=lambda p: (gradient_t(p.x, p.z), 0.5))


def build_buttons(root, mats, q):
    """Volume rocker and power key on the right-hand side: each a pill standing proud of
    the edge apex with its top edge cut back and polished, in a dark slot."""
    r = BUTTON_HEIGHT / 2
    buttons, edges, gaps = MeshBuilder(), MeshBuilder(), MeshBuilder()
    wall, chamfer, top = fillet_polyline(
        [(r, -0.7), (r, BUTTON_PROUD - BUTTON_CHAMFER), (r - BUTTON_CHAMFER, BUTTON_PROUD), (0.3, BUTTON_PROUD)],
        [0, 0, 0, 0], -1, q["arc_deg"])
    for length, from_top in ((VOLUME_LEN, VOLUME_FROM_TOP), (POWER_LEN, POWER_FROM_TOP)):
        zc = BODY_H / 2 - from_top
        half = (length - BUTTON_HEIGHT) / 2
        basis = Basis((BODY_W / 2, 0, zc), (0, 0, 1), (0, 1, 0), (1, 0, 0))
        skeleton = pill_skeleton(half, q["pill"])
        grids = sweep(buttons, basis, skeleton, [wall, top])
        buttons.face(*[col[-1] for col in grids[-1]])
        sweep(edges, basis, skeleton, [chamfer])

        rg = r + BUTTON_GAP
        rows = []
        steps = 2 * q["pill"]
        for k in range(steps + 1):
            a = -pi / 2 + pi * k / steps
            y, reach = rg * sin(a), half + rg * cos(a)
            p, n = side_surface(y, zc)
            p = p + n * 0.004
            rows.append((gaps.vert((p.x, p.y, zc - reach), n), gaps.vert((p.x, p.y, zc + reach), n)))
        for (a0, a1), (b0, b1) in zip(rows, rows[1:]):
            gaps.face(a0, a1, b1, b0)
    buttons.to_object("Buttons", mats["Buttons"], root)
    edges.to_object("ButtonEdges", mats["ButtonEdges"], root)
    gaps.to_object("ButtonGaps", mats["Gap"], root)


# --------------------------------------------------------------------------------------
# Assembly
# --------------------------------------------------------------------------------------

def clear_scene():
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    for blocks in (bpy.data.collections, bpy.data.meshes, bpy.data.materials, bpy.data.lights,
                   bpy.data.cameras, bpy.data.images, bpy.data.curves):
        for block in list(blocks):
            blocks.remove(block)


def build_phone(finish="Ripe", quality="hero", target="cycles", collection=None, screen=True):
    """Build the whole phone under one empty and return it. Change finish to get the
    other three colourways; nothing else needs to move. Pass a collection to put several
    phones in the same one; screen=False leaves the display off."""
    q = QUALITY[quality]
    root = bpy.data.objects.new("Phone", None)
    root.empty_display_size = 0.02
    if collection is None:
        collection = bpy.data.collections.new("Phone")
        bpy.context.scene.collection.children.link(collection)
    collection.objects.link(root)
    mats = make_materials(finish, target, screen)
    build_body(root, mats, q)
    build_camera(root, mats, q, target)
    build_mark(root, mats, q)
    build_buttons(root, mats, q)
    root["finish"] = finish
    return root


# --------------------------------------------------------------------------------------
# Bible check: measured from the built meshes, not from the constants
# --------------------------------------------------------------------------------------

def _verts_mm(name):
    ob = bpy.data.objects[name]
    return [(ob.matrix_world @ v.co) / MM for v in ob.data.vertices]


def bible_check():
    bpy.context.view_layer.update()
    rows = []

    def row(label, measured, expected, tol=0.02):
        rows.append((label, measured, expected, abs(measured - expected) <= tol))

    def bbox(points):
        return [min(p[k] for p in points) for k in range(3)], [max(p[k] for p in points) for k in range(3)]

    body = sum((_verts_mm(n) for n in ("BackGlass", "Frame", "FrontGlass", "AntennaLines")), [])
    lo, hi = bbox(body)
    row("body height", hi[2] - lo[2], BODY_H)
    row("body width", hi[0] - lo[0], BODY_W)
    row("body depth", hi[1] - lo[1], BODY_D)
    top, back = hi[2], hi[1]

    straight = BODY_H / 2 - CORNER_EXT + 0.01
    frame = [p for p in _verts_mm("Frame") if abs(p.z) < straight and p.x > BODY_W / 2 - 0.4]
    flo, fhi = bbox(frame)
    row("frame band height", fhi[1] - flo[1], FRAME_BAND)
    glass = [p for p in _verts_mm("BackGlass") if abs(p.z) < straight and p.x > 0]
    row("seam back glass to frame", min(p.y for p in glass if p.x > BODY_W / 2 - 0.5) - fhi[1], SEAM)
    row("edge depth (flat starts)", BODY_W / 2 - max(p.x for p in glass if p.y > back - 1e-4), EDGE_DEPTH)

    ring = _verts_mm("CameraRing")
    rlo, rhi = bbox(ring)
    row("camera centre from button side", hi[0] - (rlo[0] + rhi[0]) / 2, CAM_FROM_SIDE)
    row("camera centre from top", top - (rlo[2] + rhi[2]) / 2, CAM_FROM_TOP)
    row("ring proud of back", rhi[1] - back, RING_HEIGHT)
    cx, cz = (rlo[0] + rhi[0]) / 2, (rlo[2] + rhi[2]) / 2
    wall_top = [hypot(p.x - cx, p.z - cz) for p in ring if abs(p.y - back - (RING_HEIGHT - RING_CHAMFER)) < 0.03]
    row("ring outer diameter", 2 * max(wall_top), RING_OD, 0.05)
    row("ring margin to top edge", top - cz - RING_OD / 2, 9.0)
    row("ring margin to side edge", hi[0] - cx - RING_OD / 2, 9.0)
    flat_top = [hypot(p.x - cx, p.z - cz) for p in ring if p.y > back + RING_HEIGHT - 1e-4]
    row("ring chamfer", (RING_OD - 2 * max(flat_top)) / 2, RING_CHAMFER, 0.08)
    row("ring foot diameter (drafted)", rhi[0] - rlo[0], RING_OD + 2 * (RING_HEIGHT - RING_CHAMFER + 0.2)
        * tan(radians(RING_DRAFT_DEG)), 0.05)
    black = [hypot(p.x - cx, p.z - cz) for p in _verts_mm("CameraBlack")]
    row("black glass disc diameter", 2 * max(black), CAM_GLASS_D)
    glo, ghi = bbox(_verts_mm("CameraGlass"))
    row("cover glass flush with ring top", ghi[1] - back, RING_HEIGHT)
    halo = [hypot(p.x - cx, p.z - cz) for p in _verts_mm("HaloFlash")]
    row("halo inner diameter", 2 * min(halo), HALO_ID)
    row("halo outer diameter", 2 * max(halo), HALO_OD)
    llo, lhi = bbox(_verts_mm("Lens_1"))
    row("lens element diameter", lhi[0] - llo[0], LENS_D)
    if "Sensor" in bpy.data.objects:
        barrel = [hypot(p.x - cx, p.z - cz) for p in _verts_mm("LensBarrel")]
        row("inner aperture diameter", 2 * min(barrel), APERTURE_D)

    mlo, mhi = bbox(_verts_mm("Mark"))
    row("mark width", mhi[0] - mlo[0], MARK_WIDTH)
    row("mark centre from the right edge seen from behind", (mlo[0] + mhi[0]) / 2 + BODY_W / 2, MARK_FROM_RIGHT)
    row("mark centre from the bottom edge", (mlo[2] + mhi[2]) / 2 - (top - BODY_H), MARK_FROM_BOTTOM)
    row("mark proud of back", mhi[1] - back, MARK_PROUD, 0.002)
    row("mark height", mhi[2] - mlo[2], MARK_HEIGHT, 0.15)
    # seen from behind, the viewer's left is +X: the scooped flank has less of the mark on it
    mark = bpy.data.objects["Mark"].data
    mid = (mlo[0] + mhi[0]) / 2 * MM
    left = sum(p.area for p in mark.polygons if p.center.x > mid)
    right = sum(p.area for p in mark.polygons if p.center.x <= mid)
    row("mark scoop on the left seen from behind", 1.0 if left < right else 0.0, 1.0)

    dlo, dhi = bbox(_verts_mm("Display"))
    row("display inset left/right", (BODY_W - (dhi[0] - dlo[0])) / 2, DISPLAY_INSET)
    row("display inset top/bottom", (BODY_H - (dhi[2] - dlo[2])) / 2, DISPLAY_INSET)
    hole = [p for p in _verts_mm("Display") if hypot(p.x, p.z - SELFIE_Z) < SELFIE_D]
    hlo, hhi = bbox(hole)
    row("selfie pinhole diameter", hhi[0] - hlo[0], SELFIE_D)
    row("selfie centre below active top", dhi[2] - (hlo[2] + hhi[2]) / 2, SELFIE_BELOW_ACTIVE_TOP)

    buttons = _verts_mm("Buttons")
    for label, length, from_top in (("volume", VOLUME_LEN, VOLUME_FROM_TOP), ("power", POWER_LEN, POWER_FROM_TOP)):
        zc = top - from_top
        pts = [p for p in buttons if abs(p.z - zc) < length / 2 + 1]
        blo, bhi = bbox(pts)
        row(f"{label} length", bhi[2] - blo[2], length)
        row(f"{label} centre from top", top - (blo[2] + bhi[2]) / 2, from_top)
        row(f"{label} height", bhi[1] - blo[1], BUTTON_HEIGHT)
        row(f"{label} proud", bhi[0] - hi[0], BUTTON_PROUD)
        row(f"{label} on the camera's long edge", 1.0 if blo[0] > 0 and cx > 0 else 0.0, 1.0)

    ports = _verts_mm("PortAndHoles")
    for name, sz, xc, w, h, depth in _holes():
        pts = [p for p in ports if abs(p.x - xc) < w / 2 + 0.1 and p.z * sz > 0]
        plo, phi = bbox(pts)
        row(f"{name} width", phi[0] - plo[0], w)
        row(f"{name} height", phi[1] - plo[1], h)
        row(f"{name} centre x", (plo[0] + phi[0]) / 2, xc)

    ant = _verts_mm("AntennaLines")
    for sx in (+1, -1):
        for sz, label in ((+1, "top"), (-1, "bottom")):
            pts = [p for p in ant if p.x * sx > 0 and p.z * sz > 0]
            alo, ahi = bbox(pts)
            row(f"antenna {'right' if sx > 0 else 'left'} {label} width", ahi[2] - alo[2], ANTENNA_W)
            centre = (alo[2] + ahi[2]) / 2
            row(f"antenna {'right' if sx > 0 else 'left'} {label} from end",
                BODY_H / 2 - abs(centre), ANTENNA_FROM_END)

    print("\nBIBLE CHECK (mm)")
    for label, measured, expected, ok in rows:
        print(f"  {'ok  ' if ok else 'FAIL'} {label:<36} {measured:9.3f}  expected {expected:9.3f}")
    failed = [r for r in rows if not r[3]]
    print(f"  {len(rows) - len(failed)} of {len(rows)} match\n")
    return not failed


def export_glb(path):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", export_apply=True, export_yup=True,
        export_draco_mesh_compression_enable=False, export_normals=True, export_texcoords=True,
        export_materials="EXPORT", export_image_format="AUTO", export_cameras=False,
        export_lights=False, export_animations=False, use_selection=True)


def _arguments():
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--finish", default="Ripe", choices=sorted(FINISHES))
    parser.add_argument("--quality", default="hero", choices=sorted(QUALITY))
    parser.add_argument("--blend")
    parser.add_argument("--glb")
    return parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])


if __name__ == "__main__":
    args = _arguments()
    clear_scene()
    build_phone(args.finish, args.quality, "gltf" if args.glb else "cycles")
    ok = bible_check()
    if args.blend:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(args.blend))
    if args.glb:
        export_glb(os.path.abspath(args.glb))
        print(f"GLB {os.path.getsize(os.path.abspath(args.glb)) / 1e6:.2f} MB")
    if not ok:
        sys.exit(1)
