# Mango Umbra: phone bible v2 and render passes (Blender 5.x, Cycles/OptiX, headless).
# Usage: blender -b -P build_phone.py -- <outdir> <mode> [finish]
#   hero    top-down back view, passes for the WebGL relight: sun, shade, ground-sun, ground-sky
#   crop    the eclipse module alone at high resolution (sun, shade), for the push-in at totality
#   dark34  3/4 back product shot on the site's warm black
#   front   top-down front: body with a holdout where the screen is, plus a glare pass for the live UI
#   module  macro of the module in hard low sun
# All dimensions in millimetres; scene units are metres.
#
# v2 after critic round 0: separate metal frame with polished chamfers and antenna lines, satin glass back, seams
# between parts, and the camera module rebuilt as the diamond ring: a black glass moon inside a thin gold corona ring,
# the main lens set into the ring where the diamond appears.
import bpy, bmesh, math, sys, os
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'renders')
MODE = argv[1] if len(argv) > 1 else 'hero'
FINISH = argv[2] if len(argv) > 2 else 'umbra'
SAMPLES = int(os.environ.get('MANGO_SAMPLES', '384'))
os.makedirs(OUT, exist_ok=True)
MM = 0.001

# ---------------------------------------------------------------- phone bible
W, H, T = 71.2, 148.4, 7.9                   # body
R_CORNER, P_CORNER = 11.0, 2.7               # plan-view corner radius, superellipse power
MOD_C = Vector((0.0, H / 2 - 25.5))          # module centre
RING_IN, RING_OUT, RING_UP = 12.4, 14.4, 0.9 # gold corona ring
MOON_UP = 1.5                                # black glass moon, stands 0.6 mm proud of the ring
DIA_ANG, DIA_RAD = 40.0, 13.4                # the diamond: main lens centred on the ring at 40 degrees
DIA_C = MOD_C + Vector((math.cos(math.radians(DIA_ANG)), math.sin(math.radians(DIA_ANG)))) * DIA_RAD
DIA_R, DIA_UP = 6.4, 2.15                    # main lens housing radius, height above the back
WIDE_C, WIDE_R = MOD_C + Vector((-4.2, -3.4)), 4.3
FLASH_C, FLASH_R = MOD_C + Vector((5.6, -6.2)), 1.9
SENS_C, SENS_R = MOD_C + Vector((-8.4, 4.2)), 1.15
MIC_C = MOD_C + Vector((0.0, -17.2))
LOGO_C, LOGO_SIZE = Vector((0.0, -50.0)), 12.0   # the mark, polished into the satin back, low and small
BEZEL = 1.55                                 # black border around the display

FIN = {   # back glass, frame metal, antenna resin (linear)
    'noon':  dict(back=(0.70, 0.668, 0.60), frame=(0.80, 0.72, 0.58), ant=(0.60, 0.57, 0.52)),
    'dusk':  dict(back=(0.80, 0.33, 0.035), frame=(0.86, 0.55, 0.30), ant=(0.46, 0.22, 0.05)),
    'umbra': dict(back=(0.0105, 0.0092, 0.0082), frame=(0.17, 0.125, 0.09), ant=(0.034, 0.030, 0.027)),
}
GOLD = (0.88, 0.64, 0.34)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def link(obj):
    bpy.context.scene.collection.objects.link(obj)
    return obj

# ---------------------------------------------------------------- materials
def principled(name, color, rough, metal=0.0, coat=0.0, coat_rough=0.03, spec=0.5, trans=0.0, ior=1.5,
               film=0.0, emit=None, emit_strength=0.0, aniso=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    def s(k, v):
        if k in b.inputs: b.inputs[k].default_value = v
    s('Base Color', (*color, 1)); s('Roughness', rough); s('Metallic', metal)
    s('Coat Weight', coat); s('Coat Roughness', coat_rough); s('Specular IOR Level', spec)
    s('Transmission Weight', trans); s('IOR', ior)
    if film: s('Thin Film Thickness', film); s('Thin Film IOR', 1.38)
    if emit: s('Emission Color', (*emit, 1)); s('Emission Strength', emit_strength)
    if aniso:
        s('Anisotropic', aniso)
        tg = m.node_tree.nodes.new('ShaderNodeTangent'); tg.direction_type = 'RADIAL'; tg.axis = 'Z'
        m.node_tree.links.new(tg.outputs['Tangent'], b.inputs['Tangent'])
    return m

def grain(m, rough, amount=0.05, scale=2400.0, bump=0.035):
    """fine grain in roughness and a whisper of bump, so the surface is not CG-perfect"""
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = 4.0
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = rough - amount; mr.inputs['To Max'].default_value = rough + amount
    nt.links.new(nz.outputs['Fac'], mr.inputs['Value']); nt.links.new(mr.outputs['Result'], b.inputs['Roughness'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = 0.00002
    nt.links.new(nz.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

def satin_glass(name, color, rough=0.42):
    # etched glass: a satin base under a soft clear layer, so reflections are broad sheens, never mirror-sharp
    return grain(principled(name, color, rough, coat=0.4, coat_rough=0.2, spec=0.5), rough, 0.05)

def mathn(nt, op, a, b=None):
    n = nt.nodes.new('ShaderNodeMath'); n.operation = op
    for i, v in enumerate((a, b)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[i].default_value = v
        else: nt.links.new(v, n.inputs[i])
    return n.outputs[0]

def with_antenna(m, col):
    """resin antenna breaks through the frame: two on each long side, two on the top and bottom edges"""
    nt = m.node_tree; out = nt.nodes['Material Output']; b = nt.nodes['Principled BSDF']
    pl = nt.nodes.new('ShaderNodeBsdfPrincipled'); pl.inputs['Base Color'].default_value = (*col, 1); pl.inputs['Roughness'].default_value = 0.55
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sep.inputs[0])
    ax = mathn(nt, 'ABSOLUTE', sep.outputs['X']); ay = mathn(nt, 'ABSOLUTE', sep.outputs['Y'])
    m1 = mathn(nt, 'MULTIPLY', mathn(nt, 'LESS_THAN', mathn(nt, 'ABSOLUTE', mathn(nt, 'SUBTRACT', ay, (H / 2 - 17.0) * MM)), 0.42 * MM),
               mathn(nt, 'GREATER_THAN', ax, (W / 2 - 2.5) * MM))
    m2 = mathn(nt, 'MULTIPLY', mathn(nt, 'LESS_THAN', mathn(nt, 'ABSOLUTE', mathn(nt, 'SUBTRACT', ax, (W / 2 - 15.0) * MM)), 0.42 * MM),
               mathn(nt, 'GREATER_THAN', ay, (H / 2 - 2.5) * MM))
    mix = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(mathn(nt, 'MAXIMUM', m1, m2), mix.inputs['Fac'])
    nt.links.new(b.outputs['BSDF'], mix.inputs[1]); nt.links.new(pl.outputs['BSDF'], mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])
    return m

def cover_glass(name):
    """thin flat cover glass: passes light straight through, reflects with an anti-reflection tint (no refraction)"""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = nt.nodes['Principled BSDF']; out = nt.nodes['Material Output']
    b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Roughness'].default_value = 0.015
    if 'Thin Film Thickness' in b.inputs: b.inputs['Thin Film Thickness'].default_value = 300.0; b.inputs['Thin Film IOR'].default_value = 1.38
    b.inputs['Specular IOR Level'].default_value = 0.3
    tr = nt.nodes.new('ShaderNodeBsdfTransparent'); add = nt.nodes.new('ShaderNodeAddShader')
    nt.links.new(tr.outputs[0], add.inputs[0]); nt.links.new(b.outputs['BSDF'], add.inputs[1]); nt.links.new(add.outputs[0], out.inputs['Surface'])
    return m

def lens_rings(name):
    # the stacked elements seen through the glass: dark concentric rings with faint brighter annuli
    m = principled(name, (0.01, 0.01, 0.012), 0.3)
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    ln = nt.nodes.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; nt.links.new(tc.outputs['Object'], ln.inputs[0])
    mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 2600.0
    nt.links.new(ln.outputs['Value'], mul.inputs[0])
    sn = nt.nodes.new('ShaderNodeMath'); sn.operation = 'SINE'; nt.links.new(mul.outputs[0], sn.inputs[0])
    cr = nt.nodes.new('ShaderNodeValToRGB')
    cr.color_ramp.elements[0].color = (0.003, 0.003, 0.004, 1); cr.color_ramp.elements[1].color = (0.06, 0.06, 0.07, 1)
    nt.links.new(sn.outputs[0], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], b.inputs['Base Color'])
    return m

LOGO_PNG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'raw', 'brand', 'mark_2048.png')

def add_logo(m):
    if not os.path.exists(LOGO_PNG): print('NO LOGO', LOGO_PNG); return m
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Location'].default_value = (0.5 - LOGO_C.x / LOGO_SIZE, 0.5 - LOGO_C.y / LOGO_SIZE, 0)
    mp.inputs['Scale'].default_value = (1 / (LOGO_SIZE * MM), 1 / (LOGO_SIZE * MM), 1)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(LOGO_PNG); im.image.colorspace_settings.name = 'Non-Color'
    im.extension = 'CLIP'; im.interpolation = 'Cubic'; nt.links.new(mp.outputs['Vector'], im.inputs['Vector'])
    mk = im.outputs['Color']
    rough_src = b.inputs['Roughness'].links[0].from_socket
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'FLOAT'
    nt.links.new(mk, mix.inputs['Factor']); nt.links.new(rough_src, mix.inputs['A']); mix.inputs['B'].default_value = 0.06
    nt.links.new(mix.outputs['Result'], b.inputs['Roughness'])
    cmix = nt.nodes.new('ShaderNodeMix'); cmix.data_type = 'FLOAT'
    nt.links.new(mk, cmix.inputs['Factor']); cmix.inputs['A'].default_value = 0.16; cmix.inputs['B'].default_value = 0.02   # polished mark: sharp, no haze
    nt.links.new(cmix.outputs['Result'], b.inputs['Coat Roughness'])
    return m

def make_materials(finish):
    f = FIN[finish]; sr = 0.3 if finish == 'umbra' else 0.36
    gold_sun = principled('gold_sunray', GOLD, 0.24, metal=1.0, coat=0.3, coat_rough=0.02, aniso=0.85)
    return {
        'back': satin_glass('back_' + finish, f['back'], sr),
        # no mark on the back: the eclipse ring is the face of the phone
        'back_logo': add_logo(satin_glass('back_logo_' + finish, f['back'], sr)) if os.environ.get('MANGO_LOGO') else satin_glass('back_plain_' + finish, f['back'], sr),
        'glass_front': principled('front_glass', (0.004, 0.004, 0.005), 0.02, coat=1.0, coat_rough=0.01),
        'seam': principled('seam', (0.006, 0.005, 0.005), 0.7),
        'frame_pol': with_antenna(principled('frame_polish_' + finish, f['frame'], 0.07, metal=1.0), f['ant']),
        'frame_sat': with_antenna(principled('frame_satin_' + finish, f['frame'], 0.30, metal=1.0, aniso=0.55), f['ant']),
        'button': principled('button_' + finish, f['frame'], 0.30, metal=1.0, aniso=0.55),        # the same satin as the band it sits in
        'button_pol': principled('button_pol_' + finish, f['frame'], 0.08, metal=1.0),
        'gold_sun': gold_sun,
        'gold_pol': principled('gold_polish', GOLD, 0.06, metal=1.0),
        'moon_glass': principled('moon_glass', (0.006, 0.0055, 0.005), 0.05, coat=1.0, coat_rough=0.01, spec=0.5),
        'moon_wall': principled('moon_wall', (0.05, 0.045, 0.04), 0.18, metal=1.0),
        'gunmetal': principled('gunmetal', (0.11, 0.10, 0.095), 0.12, metal=1.0),
        'barrel': principled('lens_barrel', (0.012, 0.012, 0.013), 0.5),
        'rings': lens_rings('lens_rings'),
        'cover': cover_glass('cover_glass'),
        'element': principled('lens_element', (1, 1, 1), 0.0, trans=1.0, ior=1.62, spec=0.5, film=180.0),
        'aperture': principled('aperture', (0.004, 0.003, 0.006), 0.08, film=420.0),
        'flash': grain(principled('flash', (0.86, 0.80, 0.62), 0.35, spec=0.4), 0.35, 0.08, 9000.0, 0.2),
        'sensor': principled('sensor', (0.025, 0.025, 0.03), 0.1, coat=1.0),
        'hole': principled('hole', (0.0, 0.0, 0.0), 0.9),
        'holdout': holdout('screen_holdout'),
    }

def holdout(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    h = nt.nodes.new('ShaderNodeHoldout'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(h.outputs['Holdout'], o.inputs['Surface'])
    return m

# ---------------------------------------------------------------- geometry helpers
def outline(w, h, r, p, n=40):
    pts = []
    corners = [(w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)]
    for cx, cy, a0 in corners:
        for i in range(n):
            a = math.radians(a0 + 90.0 * i / n)
            ca, sa = math.cos(a), math.sin(a)
            pts.append(Vector((cx + math.copysign(abs(ca) ** (2 / p), ca) * r, cy + math.copysign(abs(sa) ** (2 / p), sa) * r)))
    return pts

def vertex_normals_2d(pts):
    n = len(pts); out = []
    for i in range(n):
        a, b = pts[i - 1], pts[(i + 1) % n]
        t = (b - a).normalized()
        out.append(Vector((t.y, -t.x)))   # outward for counter-clockwise outline
    return out

def finish_mesh(me, sharp_deg=32.0):
    me.shade_smooth()
    try: me.set_sharp_from_angle(angle=math.radians(sharp_deg))
    except Exception: pass

SLOTS = ['back', 'back_logo', 'glass_front', 'seam', 'frame_pol', 'frame_sat']
BACK, LOGO, GLASS, SEAM, POL, SAT = range(6)

def body_profile():
    """(inset, z, slot of the band from this point to the next), front glass (z=0) to back glass (z=T)"""
    p = []
    for i in range(7):                                        # front glass 2.5D edge
        a = math.radians(90 * i / 6); p.append((0.55 + 0.40 * math.cos(a), 0.32 * math.sin(a), GLASS))
    p[-1] = (p[-1][0], p[-1][1], SEAM)
    p += [(0.66, 0.38, SEAM), (0.55, 0.44, POL), (0.12, 0.80, POL), (0.0, 1.0, SAT),     # seam, polished chamfer, satin side
          (0.0, T - 1.0, POL), (0.12, T - 0.80, POL), (0.55, T - 0.44, SEAM), (0.66, T - 0.38, SEAM)]
    for i in range(7):                                        # back glass edge
        a = math.radians(90 - 90 * i / 6); p.append((0.55 + 0.40 * math.cos(a), T - 0.32 * math.sin(a), BACK))
    return p

def lathe_body(M):
    pts = outline(W, H, R_CORNER, P_CORNER); nrm = vertex_normals_2d(pts)
    bm = bmesh.new(); rings = []; prof = body_profile()
    for (inset, z, _) in prof:
        rings.append([bm.verts.new(((p - nr * inset).x * MM, (p - nr * inset).y * MM, z * MM)) for p, nr in zip(pts, nrm)])
    n = len(pts)
    for k in range(len(rings) - 1):
        for i in range(n):
            f = bm.faces.new((rings[k][i], rings[k][(i + 1) % n], rings[k + 1][(i + 1) % n], rings[k + 1][i]))
            f.material_index = prof[k][2]
    front = bm.faces.new(list(reversed(rings[0]))); front.material_index = GLASS
    back = bm.faces.new(rings[-1]); back.material_index = LOGO
    bmesh.ops.triangulate(bm, faces=[front, back])
    me = bpy.data.meshes.new('body'); bm.to_mesh(me); bm.free()
    for s in SLOTS: me.materials.append(M[s])
    finish_mesh(me, 28.0)
    return link(bpy.data.objects.new('body', me))

def lathe_round(name, center, prof, mats, seg=192, sharp=32.0):
    """circular lathe. prof: (radius, z, slot); slot None on the last point. Optional cap on the last ring when it is r>0."""
    bm = bmesh.new(); rings = []
    for (r, z, _) in prof:
        rings.append([bm.verts.new(((center.x + r * math.cos(2 * math.pi * i / seg)) * MM,
                                    (center.y + r * math.sin(2 * math.pi * i / seg)) * MM, z * MM)) for i in range(seg)])
    for k in range(len(rings) - 1):
        for i in range(seg):
            f = bm.faces.new((rings[k][i], rings[k][(i + 1) % seg], rings[k + 1][(i + 1) % seg], rings[k + 1][i]))
            f.material_index = prof[k][2]
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    finish_mesh(me, sharp)
    me.transform(Matrix.Translation((-center.x * MM, -center.y * MM, 0)))
    ob = link(bpy.data.objects.new(name, me)); ob.location = (center.x * MM, center.y * MM, 0)
    return ob

def disc(name, center, r, z0, z1, ch, mats, seg=192, top_slot=1):
    """solid disc with a chamfer on its top edge and a flat cap. mats: (wall, top)"""
    prof = [(r, z0, 0), (r, z1 - ch, 0)] + ([(r - ch, z1, top_slot)] if ch > 0 else [])
    bm = bmesh.new(); rings = []
    for (rr, z, _) in prof:
        rings.append([bm.verts.new(((center.x + rr * math.cos(2 * math.pi * i / seg)) * MM,
                                    (center.y + rr * math.sin(2 * math.pi * i / seg)) * MM, z * MM)) for i in range(seg)])
    for k in range(len(rings) - 1):
        for i in range(seg):
            f = bm.faces.new((rings[k][i], rings[k][(i + 1) % seg], rings[k + 1][(i + 1) % seg], rings[k + 1][i]))
            f.material_index = prof[k][2]
    cap = bm.faces.new(rings[-1]); cap.material_index = top_slot
    bmesh.ops.triangulate(bm, faces=[cap])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.materials.append(mats[0]); me.materials.append(mats[1])
    finish_mesh(me, 32.0)
    me.transform(Matrix.Translation((-center.x * MM, -center.y * MM, 0)))
    ob = link(bpy.data.objects.new(name, me)); ob.location = (center.x * MM, center.y * MM, 0)
    return ob

def annulus(name, center, r_out, r_in, z0, z1, ch, mats):
    """ring with chamfered outer and inner top edges. mats: (walls and chamfers, flat top)"""
    prof = [(r_out, z0, 0), (r_out, z1 - ch, 0), (r_out - ch, z1, 1), (r_in + ch, z1, 0), (r_in, z1 - ch, 0), (r_in, z0, None)]
    return lathe_round(name, center, prof, mats)

def element(name, center, r, zc, squash, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=r * MM, location=(center.x * MM, center.y * MM, zc * MM))
    g = bpy.context.active_object; g.name = name; g.scale = (1, 1, squash); g.data.materials.append(mat)
    for p in g.data.polygons: p.use_smooth = True
    return g

def lens(name, center, R, zb, up, M, bezel, depth=1.0):
    """bezel ring rising to zb+up, a recessed black barrel with fine grooves, flat cover glass with AR tint,
    and under it a domed element, the ring stack and the aperture. depth scales how far the stack sinks."""
    zt = zb + up; k = depth
    annulus(name + '_bezel', center, R, R - 0.95, zb - 0.3, zt, 0.22, (M[bezel], M[bezel]))
    annulus(name + '_barrel', center, R - 0.95, R - 1.75, zb - 0.3, zt - 0.5 * k, 0.05, (M['barrel'], M['rings']))
    disc(name + '_cover', center, R - 0.95, zt - 0.42 * k, zt - 0.34 * k, 0.0, (M['cover'], M['cover']))
    disc(name + '_stack', center, R - 1.75, zb - 0.3, zt - 1.45 * k, 0.0, (M['rings'], M['rings']))
    element(name + '_el', center, R - 2.0, zt - 1.3 * k, 0.26, M['element'])
    disc(name + '_ap', center, (R - 2.0) * 0.40, zb - 0.3, zt - 1.62 * k, 0.0, (M['aperture'], M['aperture']))

def cut(ob, center, r):
    """drill a clean round hole through a part (where a lens sits in it)"""
    bpy.ops.mesh.primitive_cylinder_add(vertices=192, radius=r * MM, depth=0.02, location=(center.x * MM, center.y * MM, T * MM))
    c = bpy.context.active_object
    mod = ob.modifiers.new('cut', 'BOOLEAN'); mod.operation = 'DIFFERENCE'; mod.object = c
    try: mod.solver = 'EXACT'
    except Exception: pass
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(c, do_unlink=True)

def module(M):
    z = T
    ring = annulus('ring', MOD_C, RING_OUT, RING_IN - 0.3, z - 0.3, z + RING_UP, 0.2, (M['gold_pol'], M['gold_sun']))
    moon = disc('moon', MOD_C, RING_IN, z - 0.3, z + MOON_UP, 0.28, (M['moon_wall'], M['moon_glass']))
    cut(ring, DIA_C, DIA_R - 0.1); cut(moon, DIA_C, DIA_R - 0.1); cut(moon, WIDE_C, WIDE_R - 0.1)
    lens('main', DIA_C, DIA_R, z, DIA_UP, M, 'gold_pol')
    lens('wide', WIDE_C, WIDE_R, z + MOON_UP - 0.25, 0.27, M, 'gunmetal', depth=0.8)
    disc('flash', FLASH_C, FLASH_R, z + MOON_UP - 0.2, z + MOON_UP + 0.03, 0.03, (M['gunmetal'], M['flash']))
    disc('sensor', SENS_C, SENS_R, z + MOON_UP - 0.2, z + MOON_UP + 0.03, 0.03, (M['gunmetal'], M['sensor']))
    disc('mic', MIC_C, 0.45, z - 0.2, z + 0.005, 0.0, (M['hole'], M['hole']), seg=32)

def side_button(name, x_side, y, length, M, proud=0.42, height=2.5, mat='button'):
    """a real phone key: a pill seen from the side (round ends, radius half its height), standing a fraction of a
    millimetre proud of the flat satin band, with a small rounded edge where its face meets its sides. v3: the v2 keys
    were boxes 0.6 mm proud with square ends, and a round 4.2 mm stud for the shutter, which read as toy parts."""
    sgn = 1 if x_side > 0 else -1
    r = height / 2; n = 16; pts = []
    for i in range(n + 1):                                   # top end, then bottom end: a stadium in the y-z plane
        a = math.pi * i / n; pts.append((length / 2 - r + r * math.sin(a), r * math.cos(a)))
    for i in range(n + 1):
        a = math.pi * i / n; pts.append((-(length / 2 - r) - r * math.sin(a), -r * math.cos(a)))
    bm = bmesh.new()
    inner, outer = sgn * (W / 2 - 0.5), sgn * (W / 2 + proud)
    vin = [bm.verts.new((inner * MM, (y + py) * MM, (T / 2 + pz) * MM)) for py, pz in pts]
    vout = [bm.verts.new((outer * MM, (y + py) * MM, (T / 2 + pz) * MM)) for py, pz in pts]
    k = len(pts)
    for i in range(k):
        j = (i + 1) % k
        bm.faces.new((vin[i], vin[j], vout[j], vout[i]) if sgn > 0 else (vin[j], vin[i], vout[i], vout[j]))
    bm.faces.new(vout if sgn > 0 else list(reversed(vout))); bm.faces.new(list(reversed(vin)) if sgn > 0 else vin)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = link(bpy.data.objects.new(name, me))
    bv = ob.modifiers.new('bevel', 'BEVEL'); bv.width = min(0.2, proud * 0.45) * MM; bv.segments = 5; bv.limit_method = 'ANGLE'; bv.angle_limit = math.radians(40)
    ob.data.materials.append(M[mat])
    for p in ob.data.polygons: p.use_smooth = True
    finish_mesh(me, 40.0)
    return ob

def build_phone(M):
    body = lathe_body(M)
    module(M)
    side_button('power', 1, 22.0, 15.0, M)
    side_button('shutter', 1, -32.0, 9.0, M, proud=0.12, mat='button_pol')   # a near-flush camera key, polished, not a stud
    side_button('vol_up', -1, 30.0, 10.5, M)
    side_button('vol_dn', -1, 17.5, 10.5, M)
    return body

# ---------------------------------------------------------------- scene
def setup_render(res_x, res_y, transparent=True, view='Standard'):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'
    try: prefs.refresh_devices()
    except Exception: prefs.get_devices()
    for d in prefs.devices: d.use = (d.type == 'OPTIX')
    sc.cycles.device = 'GPU'
    sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True
    try: sc.cycles.denoiser = 'OPTIX'
    except Exception: pass
    sc.cycles.max_bounces = 12; sc.cycles.glossy_bounces = 8; sc.cycles.transmission_bounces = 10; sc.cycles.transparent_max_bounces = 16
    sc.render.resolution_x, sc.render.resolution_y = res_x, res_y
    sc.render.film_transparent = transparent
    try: sc.view_settings.view_transform = view
    except Exception: sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'None'; sc.view_settings.exposure = float(os.environ.get('MANGO_EXP', '0')) if view != 'Standard' else 0.0
    sc.render.resolution_percentage = int(os.environ.get('MANGO_PCT', '100'))
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    sc.render.image_settings.color_depth = '8'
    return sc

def world(strength, color=(1.0, 0.96, 0.9)):
    w = bpy.data.worlds.new('world'); bpy.context.scene.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (*color, 1); bg.inputs['Strength'].default_value = strength
    return w

def sun(energy, tilt_deg=7.0, az_deg=135.0):
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = energy; l.angle = math.radians(0.53)
    l.color = (1.0, 0.97, 0.92)
    ob = link(bpy.data.objects.new('sun', l))
    ob.rotation_euler = (math.radians(tilt_deg), 0, math.radians(az_deg))
    return ob

def ground(color=(0.8, 0.8, 0.8)):
    bpy.ops.mesh.primitive_plane_add(size=2.0, location=(0, 0, 0))
    g = bpy.context.active_object; g.name = 'ground'
    g.data.materials.append(principled('ground', color, 0.85, spec=0.2))
    return g

def ortho_top(scale_mm, x=0.0, y=0.0):
    cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = scale_mm * MM
    cam.clip_start = 0.01; cam.clip_end = 5
    ob = link(bpy.data.objects.new('cam', cam)); ob.location = (x * MM, y * MM, 1.0)
    bpy.context.scene.camera = ob
    return ob

def area(name, loc, size, size_y, energy, target, col=(1, 0.96, 0.91), cam=False):
    l = bpy.data.lights.new(name, 'AREA'); l.shape = 'RECTANGLE'; l.size = size; l.size_y = size_y; l.energy = energy; l.color = col
    ob = link(bpy.data.objects.new(name, l)); ob.location = loc
    ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); ob.visible_camera = cam
    return ob

def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print('WROTE', path)

def phone_objects():
    return [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.name not in ('ground', 'sweep')]

def sweep(color, rough=0.8):
    bm = bmesh.new(); prof = [(-1.2, 0.0), (0.12, 0.0)]
    for i in range(1, 13):
        a = math.radians(90 * i / 12); prof.append((0.12 + 0.3 * math.sin(a), 0.3 - 0.3 * math.cos(a)))
    prof.append((0.42, 1.5))
    rows = [[bm.verts.new((x, y, z)) for (y, z) in prof] for x in (-1.5, 1.5)]
    for i in range(len(prof) - 1): bm.faces.new((rows[0][i], rows[0][i + 1], rows[1][i + 1], rows[1][i]))
    me = bpy.data.meshes.new('sweep'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    sw = link(bpy.data.objects.new('sweep', me)); sw.data.materials.append(principled('sweep', color, rough, spec=0.15 if rough > 0.5 else 0.3))
    return sw

# ---------------------------------------------------------------- modes
HERO_FRAME = 178.0   # mm tall, 1120 x 1800

def canopy_world(strength):
    """open sky for light, but glossy rays see the canopy overhead: dark leaves with a few gaps, as under a real tree"""
    w = world(strength); nt = w.node_tree; bg = nt.nodes['Background']
    lp = nt.nodes.new('ShaderNodeLightPath')
    mix = nt.nodes.new('ShaderNodeMixRGB'); mix.inputs['Color1'].default_value = (1.0, 0.96, 0.9, 1)
    mix.inputs['Color2'].default_value = (0.11, 0.10, 0.07, 1)
    nt.links.new(lp.outputs['Is Glossy Ray'], mix.inputs['Fac']); nt.links.new(mix.outputs['Color'], bg.inputs['Color'])
    return w

def hero_lights():
    w = canopy_world(0.30); s = sun(1.6, tilt_deg=14.0)
    return w, s

def mode_hero():
    reset(); M = make_materials(FINISH); build_phone(M)
    for o in phone_objects(): o.location.z += 0.0001
    g = ground()
    ortho_top(HERO_FRAME)
    sc = setup_render(1120, 1800, transparent=True)
    w, s = hero_lights()
    g.visible_camera = False
    render(os.path.join(OUT, f'hero_{FINISH}_sun.png'))
    s.hide_render = True
    render(os.path.join(OUT, f'hero_{FINISH}_shade.png'))
    g.visible_camera = True
    for o in phone_objects(): o.visible_camera = False
    sc.render.film_transparent = False; sc.render.image_settings.color_mode = 'RGB'
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.0; s.hide_render = False
    render(os.path.join(OUT, f'hero_{FINISH}_gsun.png'))
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.30; s.hide_render = True
    render(os.path.join(OUT, f'hero_{FINISH}_gsky.png'))

CROP_FRAME = 48.0    # mm square around the module, 1440 x 1440 (30 px/mm)
CROP_C = MOD_C + Vector((2.6, 2.4))

def mode_crop():
    reset(); M = make_materials(FINISH); build_phone(M)
    g = ground(); g.visible_camera = False
    ortho_top(CROP_FRAME, CROP_C.x, CROP_C.y)
    setup_render(1440, 1440, transparent=True)
    w, s = hero_lights()
    render(os.path.join(OUT, f'crop_{FINISH}_sun.png'))
    s.hide_render = True
    render(os.path.join(OUT, f'crop_{FINISH}_shade.png'))

BEAUTY = 'Khronos PBR Neutral'   # product view transform: keeps the finish colours, rolls off only the highlights

def studio(tgt, cam_loc, n, up, k=1.0):
    """product light: an overhead strip and a strip grazing the long edge for the rails, a close soft key to one side
    so the back falls from bright to dark, and a panel high in the mirror direction that lays a graded sheen down it"""
    tgt = Vector(tgt); v = (tgt - Vector(cam_loc)).normalized(); r = v - 2 * v.dot(n) * n
    e = lambda key, d: float(os.environ.get(key, d)) * k
    area('top', tuple(tgt + Vector((0.0, 0.10, 0.45))), 0.8, 0.12, e('MANGO_TOP', 4.5), tuple(tgt))
    area('edge', tuple(tgt + Vector((-0.36, 0.32, 0.05))), 0.06, 1.2, e('MANGO_EDGE', 4.0), tuple(tgt))
    area('kick', tuple(tgt + Vector((0.42, 0.14, 0.12))), 0.05, 1.0, e('MANGO_KICK', 2.4), tuple(tgt))
    area('key', tuple(tgt + Vector((-0.22, -0.18, 0.24))), 0.2, 0.2, e('MANGO_KEY', 2.2), tuple(tgt))
    area('panel', tuple(tgt + r * 0.6 + up * float(os.environ.get('MANGO_PANEL_UP', -0.07))), 1.0, 0.11, e('MANGO_PANEL', 4.0), tuple(tgt))

def mode_dark34():
    reset(); M = make_materials(FINISH); build_phone(M)
    root = bpy.data.objects.new('root', None); link(root)
    for o in phone_objects(): o.parent = root
    root.rotation_euler = (math.radians(78), 0, math.radians(28))
    root.location = (0, 0, (H / 2) * MM * 0.98)
    sw = sweep((0.006, 0.0045, 0.0035), 0.32)
    sw.visible_camera = False                # the sweep stays in every reflection but not in the picture:
    world(0.02, (1.0, 0.95, 0.9))            # the phone is cut out, so the page's own ground shows round it
    tgt = (0, 0, 0.075)
    cam = bpy.data.cameras.new('cam'); cam.lens = 105; cam.sensor_width = 36
    cam.dof.use_dof = True; cam.dof.aperture_fstop = 8
    co = link(bpy.data.objects.new('cam', cam)); co.location = (0.088, -0.55, 0.16)
    d = Vector(tgt) - co.location
    co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); cam.dof.focus_distance = d.length
    bpy.context.scene.camera = co
    bpy.context.view_layer.update()
    R = root.matrix_world.to_3x3()
    studio(tgt, co.location, (R @ Vector((0, 0, 1))).normalized(), (R @ Vector((0, 1, 0))).normalized(), 0.75 if FINISH == 'umbra' else 1.0)
    setup_render(1600, 1800, transparent=True, view=BEAUTY)
    render(os.path.join(OUT, f'dark34_{FINISH}.png'))
INSET = 0.95 + BEZEL                         # flat glass edge + black border
SCREEN_W, SCREEN_H, SCREEN_R = W - 2 * INSET, H - 2 * INSET, R_CORNER - INSET
FRONT_CAM, FRONT_CAM_R = Vector((0.0, H / 2 - INSET - 5.4)), 1.55
FRONT_FRAME = 168.0   # mm, render height; width 84 mm at 1000 x 2000

def flat_face(name, pts_mm, z_mm, mat, flip=False):
    bm = bmesh.new(); vs = [bm.verts.new((p.x * MM, p.y * MM, z_mm * MM)) for p in pts_mm]
    f = bm.faces.new(list(reversed(vs)) if flip else vs); bmesh.ops.triangulate(bm, faces=[f])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(mat)
    return link(bpy.data.objects.new(name, me))

def mode_front():
    reset(); M = make_materials(FINISH); build_phone(M)
    hold = flat_face('screen_hold', outline(SCREEN_W, SCREEN_H, SCREEN_R, P_CORNER), -0.004, M['holdout'], flip=True)
    cam = disc('front_cam', FRONT_CAM, FRONT_CAM_R, 0.008, 0.02, 0.0, (M['sensor'], M['sensor']), seg=64); cam.scale.z = -1
    flat_face('earpiece', [p + Vector((0, H / 2 - 0.95 - BEZEL * 0.5)) for p in outline(11.0, 0.55, 0.27, 2.0, n=8)],
              -0.006, principled('earpiece', (0.035, 0.032, 0.03), 0.6), flip=True)
    root = bpy.data.objects.new('root', None); link(root)
    for o in phone_objects(): o.parent = root
    root.rotation_euler = (0, math.pi, 0); root.location = (0, 0, T * MM)
    ortho_top(FRONT_FRAME)
    sc = setup_render(1000, 2000, transparent=True)
    w = world(0.55, (1.0, 0.97, 0.93))
    so = area('band', (-0.17, 0.0, 0.6), 0.30, 1.2, 0.9, (-0.17, 0.0, 0.0)); so.rotation_euler = (0, 0, math.radians(-30)); so.hide_render = True
    ko = area('key', (-0.35, 0.3, 0.4), 0.5, 0.5, 8.0, (0, 0, 0))
    area('rimR', (0.3, -0.1, 0.12), 0.05, 0.9, 2.0, (0, 0, 0))
    render(os.path.join(OUT, f'front_{FINISH}_body.png'))
    hold.hide_render = True; so.hide_render = False; ko.hide_render = True
    for o in bpy.context.scene.objects:
        if o.type == 'LIGHT' and o.name.startswith('rim'): o.hide_render = True
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.0
    sc.render.film_transparent = False; sc.render.image_settings.color_mode = 'RGB'
    render(os.path.join(OUT, f'front_{FINISH}_glare.png'))

def mode_module():
    """Macro of the eclipse module in the dark: the phone lies on a warm black surface, one low warm key raking
    across the ring, a strip behind for the rim of the ring and the lens bezel, the glass kept dark."""
    reset(); M = make_materials(FINISH); build_phone(M)
    g = ground((0.012, 0.009, 0.007)); g.scale = (0.6, 0.6, 1)
    world(0.012, (1.0, 0.94, 0.86))
    env = lambda k, v: float(os.environ.get(k, v))
    tgt = Vector((MOD_C.x * MM + 0.003, MOD_C.y * MM - 0.002, (T + 1.0) * MM))
    el = math.radians(env('MANGO_EL', 30)); hd = Vector((0.55, -1.0, 0)).normalized(); dist = env('MANGO_DIST', 0.125)
    cam = bpy.data.cameras.new('cam'); cam.lens = env('MANGO_LENS', 105); cam.sensor_width = 36
    cam.dof.use_dof = True; cam.dof.aperture_fstop = env('MANGO_FSTOP', 8)
    co = link(bpy.data.objects.new('cam', cam)); co.location = tgt + (hd * math.cos(el) + Vector((0, 0, math.sin(el)))) * dist
    d = tgt - co.location; co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); cam.dof.focus_distance = d.length
    side = Vector((-hd.y, hd.x, 0))
    area('key', tuple(tgt + side * -0.32 + hd * 0.05 + Vector((0, 0, 0.11))), 0.16, 0.5, env('MANGO_KEY', 2.6), tuple(tgt), (1.0, 0.86, 0.68))
    area('rim', tuple(tgt - hd * 0.30 + side * 0.08 + Vector((0, 0, 0.07))), 0.5, 0.025, env('MANGO_RIM', 2.2), tuple(tgt), (1.0, 0.93, 0.84))
    rl = tgt + (Vector((-hd.x, -hd.y, 0)) * math.cos(el) + Vector((0, 0, math.sin(el)))) * 0.5   # mirror of the camera: a dim card for the glass
    area('card', tuple(rl + side * 0.12), 0.6, 0.12, env('MANGO_CARD', 0.35), tuple(tgt), (1, 0.95, 0.9))
    bpy.context.scene.camera = co
    setup_render(1800, 1200, transparent=False)
    render(os.path.join(OUT, f'module_{FINISH}.png'))

def mode_trio():
    """All three finishes standing on the warm black sweep, for the design page."""
    reset()
    for fin, (x, y), rz in (('noon', (-0.092, 0.05), 14), ('umbra', (0.0, 0.0), 26), ('dusk', (0.094, 0.055), 38)):
        before = set(bpy.data.objects)
        build_phone(make_materials(fin))
        root = bpy.data.objects.new('root_' + fin, None); link(root)
        for o in bpy.data.objects:
            if o not in before and o.type == 'MESH': o.parent = root
        root.rotation_euler = (math.radians(78), 0, math.radians(rz)); root.location = (x, y, (H / 2) * MM * 0.98)
    sweep((0.006, 0.0045, 0.0035), 0.32)
    world(0.02, (1.0, 0.95, 0.9))
    tgt = (0, 0.02, 0.075)
    cam = bpy.data.cameras.new('cam'); cam.lens = 70; cam.sensor_width = 36
    cam.dof.use_dof = True; cam.dof.aperture_fstop = 11
    co = link(bpy.data.objects.new('cam', cam)); co.location = (0.06, -0.62, 0.17)
    d = Vector(tgt) - co.location
    co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); cam.dof.focus_distance = d.length
    bpy.context.scene.camera = co
    bpy.context.view_layer.update()
    R = bpy.data.objects['root_umbra'].matrix_world.to_3x3()
    studio(tgt, co.location, (R @ Vector((0, 0, 1))).normalized(), (R @ Vector((0, 1, 0))).normalized(), 1.4)
    setup_render(2400, 1500, transparent=False, view=BEAUTY)
    render(os.path.join(OUT, 'trio.png'))

if __name__ == '__main__':
    {'hero': mode_hero, 'crop': mode_crop, 'dark34': mode_dark34, 'front': mode_front, 'module': mode_module, 'trio': mode_trio}[MODE]()
