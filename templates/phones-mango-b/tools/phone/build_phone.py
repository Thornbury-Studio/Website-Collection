# Mango Umbra: phone bible geometry and render passes (Blender 5.x, Cycles/OptiX, headless).
# Usage: blender -b -P build_phone.py -- <outdir> <mode> [finish]
#   mode: hero      top-down back view, passes: sun, shade, ground-sun, ground-sky (for the WebGL relight)
#         studio34  3/4 back beauty shot on a seamless sweep (realism check)
#         front     top-down front view, screen black, plus screen mask
# All dimensions in millimetres; scene units are metres.
import bpy, bmesh, math, sys, os
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'renders')
MODE = argv[1] if len(argv) > 1 else 'hero'
FINISH = argv[2] if len(argv) > 2 else 'noon'
SAMPLES = int(os.environ.get('MANGO_SAMPLES', '384'))
os.makedirs(OUT, exist_ok=True)
MM = 0.001

# ---------------------------------------------------------------- phone bible
W, H, T = 71.2, 148.4, 7.9          # body
R_CORNER, P_CORNER = 11.0, 2.7      # plan-view corner radius, superellipse power
RF, RB = 0.75, 2.6                  # front edge round-over, back edge round-over (pebble back, crisp front)
BEZEL = 1.55
SUN_C = Vector((-2.2, H / 2 - 25.0)); SUN_R = 14.5; SUN_UP = 1.0
MOON_C = SUN_C + Vector((8.9, -6.9)); MOON_R = 9.4; MOON_UP = 1.75
MAIN_C = SUN_C + Vector((-4.6, 3.9)); MAIN_R = 6.2
WIDE_C = MOON_C.copy(); WIDE_R = 4.0
FLASH_C = SUN_C + Vector((-7.0, -8.0)); FLASH_R = 1.8
SENS_C = SUN_C + Vector((8.0, 7.6)); SENS_R = 1.2
MIC_C = SUN_C + Vector((3.2, 11.8))

FINISHES = {   # linear albedo, roughness
    'noon':  ((0.80, 0.75, 0.66), 0.34),   # warm white ceramic
    'dusk':  ((0.78, 0.36, 0.045), 0.36),  # saffron mango gold
    'umbra': ((0.030, 0.024, 0.020), 0.30) # warm black
}

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def link(obj):
    bpy.context.scene.collection.objects.link(obj)
    return obj

# ---------------------------------------------------------------- materials
def principled(name, color, rough, metal=0.0, coat=0.0, coat_rough=0.03, spec=0.5, trans=0.0, ior=1.5,
               film=0.0, emit=None, emit_strength=0.0):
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
    return m

def ceramic(name, color, rough):
    m = principled(name, color, rough, coat=0.22, coat_rough=0.08, spec=0.55)
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    # fine grain in roughness and a whisper of bump, so the surface is not CG-perfect
    tc = nt.nodes.new('ShaderNodeTexCoord')
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 2400.0; nz.inputs['Detail'].default_value = 4.0
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = rough - 0.05; mr.inputs['To Max'].default_value = rough + 0.05
    nt.links.new(nz.outputs['Fac'], mr.inputs['Value']); nt.links.new(mr.outputs['Result'], b.inputs['Roughness'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.035; bp.inputs['Distance'].default_value = 0.00002
    nt.links.new(nz.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

def lens_rings(name):
    # the stacked elements seen through the front glass: dark concentric rings with one bright annulus
    m = principled(name, (0.01, 0.01, 0.012), 0.35)
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sep.inputs['Vector'])
    ln = nt.nodes.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; nt.links.new(tc.outputs['Object'], ln.inputs[0])
    mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 1400.0
    nt.links.new(ln.outputs['Value'], mul.inputs[0])
    sn = nt.nodes.new('ShaderNodeMath'); sn.operation = 'SINE'; nt.links.new(mul.outputs[0], sn.inputs[0])
    cr = nt.nodes.new('ShaderNodeValToRGB')
    cr.color_ramp.elements[0].color = (0.004, 0.004, 0.005, 1); cr.color_ramp.elements[1].color = (0.05, 0.05, 0.06, 1)
    nt.links.new(sn.outputs[0], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], b.inputs['Base Color'])
    return m

METAL = {'noon': (0.80, 0.62, 0.38), 'dusk': (0.86, 0.60, 0.30), 'umbra': (0.62, 0.44, 0.24)}   # champagne / warm gold

LOGO_PNG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'raw', 'brand', 'mark_2048.png')
LOGO_C, LOGO_SIZE = Vector((0.0, -4.0)), 17.0   # mm, centre of the back; the mark is polished into matte ceramic

def add_logo(m):
    if not os.path.exists(LOGO_PNG): print('NO LOGO', LOGO_PNG); return m
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Location'].default_value = (0.5 - LOGO_C.x / LOGO_SIZE, 0.5 - LOGO_C.y / LOGO_SIZE, 0)
    mp.inputs['Scale'].default_value = (1 / (LOGO_SIZE * MM), 1 / (LOGO_SIZE * MM), 1)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(LOGO_PNG); im.image.colorspace_settings.name = 'Non-Color'
    im.extension = 'CLIP'; im.interpolation = 'Cubic'; nt.links.new(mp.outputs['Vector'], im.inputs['Vector'])
    # only on the back plane (object z near the back), never on the sides or front
    sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sep.inputs['Vector'])
    gt = nt.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = (T - 0.3) * MM
    nt.links.new(sep.outputs['Z'], gt.inputs[0])
    mk = nt.nodes.new('ShaderNodeMath'); mk.operation = 'MULTIPLY'; nt.links.new(im.outputs['Color'], mk.inputs[0]); nt.links.new(gt.outputs[0], mk.inputs[1])
    # roughness: existing grain -> polished inside the mark
    rough_src = b.inputs['Roughness'].links[0].from_socket
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'FLOAT'
    nt.links.new(mk.outputs[0], mix.inputs['Factor']); nt.links.new(rough_src, mix.inputs['A']); mix.inputs['B'].default_value = 0.07
    nt.links.new(mix.outputs['Result'], b.inputs['Roughness'])
    # a 0.03 mm deboss so the edge of the mark catches light
    bp2 = nt.nodes.new('ShaderNodeBump'); bp2.inputs['Strength'].default_value = 0.6; bp2.inputs['Distance'].default_value = 0.00003; bp2.invert = True
    nt.links.new(mk.outputs[0], bp2.inputs['Height'])
    old = b.inputs['Normal'].links[0].from_node
    nt.links.new(old.outputs['Normal'], bp2.inputs['Normal']); nt.links.new(bp2.outputs['Normal'], b.inputs['Normal'])
    # a hair darker and warmer, the way polished ceramic reads against its own satin
    col = b.inputs['Base Color'].default_value[:]
    cm = nt.nodes.new('ShaderNodeMix'); cm.data_type = 'RGBA'; nt.links.new(mk.outputs[0], cm.inputs['Factor'])
    cm.inputs['A'].default_value = col; cm.inputs['B'].default_value = (col[0] * 0.86, col[1] * 0.82, col[2] * 0.76, 1)
    nt.links.new(cm.outputs['Result'], b.inputs['Base Color'])
    return m
def make_materials(finish):
    col, rough = FINISHES[finish]
    return {
        'body': ceramic('ceramic_' + finish, col, rough),
        'body_logo': add_logo(ceramic('ceramic_logo_' + finish, col, rough)),
        'glass_front': principled('front_glass', (0.004, 0.004, 0.005), 0.02, coat=1.0, coat_rough=0.01),
        'sun_glass': principled('sun_glass', (0.006, 0.005, 0.005), 0.04, coat=0.7, coat_rough=0.015, spec=0.5),
        'ring': principled('ring_metal', METAL[finish], 0.22, metal=1.0),
        'sun_metal': principled('sun_metal', METAL[finish], 0.14, metal=1.0, coat=0.5, coat_rough=0.02),
        'moon_ring': principled('moon_ring', (0.05, 0.045, 0.04), 0.25, metal=1.0),
        'barrel': principled('lens_barrel', (0.015, 0.015, 0.016), 0.45),
        'rings': lens_rings('lens_rings'),
        'lens_glass': principled('lens_glass', (1, 1, 1), 0.0, trans=1.0, ior=1.52, spec=0.5),
        'flash': principled('flash', (0.85, 0.80, 0.66), 0.38, spec=0.4),
        'sensor': principled('sensor', (0.03, 0.03, 0.035), 0.12, coat=1.0),
        'hole': principled('hole', (0.0, 0.0, 0.0), 0.9),
        'screen': principled('screen', (0.0, 0.0, 0.0), 0.02, coat=1.0, emit=(1, 1, 1), emit_strength=0.0),
    }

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

def lathe_body(profile, name, mat_for_ring):
    """profile: list of (inset_mm, z_mm) from the front centre outward and up to the back centre."""
    pts = outline(W, H, R_CORNER, P_CORNER)
    nrm = vertex_normals_2d(pts)
    bm = bmesh.new()
    rings = []
    for (inset, z) in profile:
        ring = [bm.verts.new(((p - nr * inset).x * MM, (p - nr * inset).y * MM, z * MM)) for p, nr in zip(pts, nrm)]
        rings.append(ring)
    n = len(pts)
    for k in range(len(rings) - 1):
        for i in range(n):
            f = bm.faces.new((rings[k][i], rings[k][(i + 1) % n], rings[k + 1][(i + 1) % n], rings[k + 1][i]))
            f.material_index = mat_for_ring(k)
    front = bm.faces.new(list(reversed(rings[0]))); front.material_index = 1
    back = bm.faces.new(rings[-1]); back.material_index = 0
    bmesh.ops.triangulate(bm, faces=[front, back])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for poly in me.polygons: poly.use_smooth = True
    ob = bpy.data.objects.new(name, me); return link(ob)

def body_profile():
    prof = [(RF, 0.0)]
    steps = 10
    for i in range(1, steps + 1):                 # front round-over
        a = math.radians(90.0 * i / steps)
        prof.append((RF - RF * math.sin(a), RF - RF * math.cos(a)))
    prof.append((0.0, T - RB))                    # straight side wall
    steps = 18
    for i in range(1, steps + 1):                 # back pebble round-over
        a = math.radians(90.0 * i / steps)
        prof.append((RB - RB * math.cos(a), T - RB + RB * math.sin(a)))
    return prof

def disc(name, center, r, z0, z1, top_round, mats, seg=160, ring_w=0.0):
    """A raised disc with a rounded top edge. mats: (wall_and_ring_mat, top_mat). Optional flat metal ring on top."""
    bm = bmesh.new(); prof = [(0.0, z0), (0.0, z1 - top_round)]
    for i in range(1, 7):
        a = math.radians(90 * i / 6)
        prof.append((top_round - top_round * math.cos(a), z1 - top_round + top_round * math.sin(a)))
    if ring_w: prof.append((top_round + ring_w, z1))
    rings = []
    for (inset, z) in prof:
        rr = r - inset
        rings.append([bm.verts.new(((center.x + rr * math.cos(2 * math.pi * i / seg)) * MM,
                                    (center.y + rr * math.sin(2 * math.pi * i / seg)) * MM, z * MM)) for i in range(seg)])
    for k in range(len(rings) - 1):
        for i in range(seg):
            f = bm.faces.new((rings[k][i], rings[k][(i + 1) % seg], rings[k + 1][(i + 1) % seg], rings[k + 1][i]))
            f.material_index = 0
    cap = bm.faces.new(rings[-1]); cap.material_index = 1
    bmesh.ops.triangulate(bm, faces=[cap])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    for p in me.polygons:
        if p.material_index == 1: p.use_smooth = False
    me.materials.append(mats[0]); me.materials.append(mats[1])
    return link(bpy.data.objects.new(name, me))

def lens(name, center, r, ztop, M):
    """metal ring + black barrel + ring stack + domed glass. ztop = surface the lens sits in."""
    disc(name + '_ring', center, r, ztop - 0.2, ztop + 0.15, 0.12, (M['ring'], M['ring']))
    disc(name + '_barrel', center, r - 0.6, ztop - 0.2, ztop + 0.18, 0.04, (M['barrel'], M['barrel']))
    disc(name + '_stack', center, r - 1.1, ztop - 0.2, ztop + 0.20, 0.02, (M['rings'], M['rings']))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=(r - 0.9) * MM,
                                         location=(center.x * MM, center.y * MM, (ztop + 0.2) * MM))
    g = bpy.context.active_object; g.name = name + '_glass'
    g.scale = (1, 1, 0.16); g.data.materials.append(M['lens_glass'])
    for p in g.data.polygons: p.use_smooth = True
    return g

def side_button(name, x_side, y, length, M, round_btn=False):
    sgn = 1 if x_side > 0 else -1
    depth, height = 0.55, 2.6 if not round_btn else 5.8
    if round_btn:
        bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=2.1 * MM, depth=depth * 2 * MM,
                                            location=(sgn * (W / 2) * MM, y * MM, ((RF + T - RB) / 2) * MM), rotation=(0, math.pi / 2, 0))
    else:
        bpy.ops.mesh.primitive_cube_add(size=1, location=(sgn * (W / 2) * MM, y * MM, ((RF + T - RB) / 2) * MM))
        bpy.context.active_object.scale = (depth * 2 * MM, length * MM, height * MM)
        bpy.ops.object.transform_apply(scale=True)
    ob = bpy.context.active_object; ob.name = name
    bv = ob.modifiers.new('bevel', 'BEVEL'); bv.width = 0.45 * MM; bv.segments = 5; bv.limit_method = 'ANGLE'
    ob.data.materials.append(M['body'])
    for p in ob.data.polygons: p.use_smooth = True
    return ob

def build_phone(M):
    prof = body_profile()
    body = lathe_body(prof, 'body', lambda k: 0)
    body.data.materials.append(M['body_logo']); body.data.materials.append(M['glass_front'])
    # front glass seam: the flat front face is glass (material 1 set in lathe_body)
    z = T
    disc('sun', SUN_C, SUN_R, z - 0.3, z + SUN_UP, 0.32, (M['ring'], M['sun_metal']), ring_w=0.0)
    disc('moon', MOON_C, MOON_R, z - 0.3, z + MOON_UP, 0.45, (M['moon_ring'], M['sun_glass']), ring_w=0.35)
    lens('main', MAIN_C, MAIN_R, z + SUN_UP, M)
    lens('wide', WIDE_C, WIDE_R, z + MOON_UP, M)
    disc('flash', FLASH_C, FLASH_R, z + SUN_UP - 0.2, z + SUN_UP + 0.05, 0.05, (M['ring'], M['flash']))
    disc('sensor', SENS_C, SENS_R, z + SUN_UP - 0.2, z + SUN_UP + 0.04, 0.04, (M['ring'], M['sensor']))
    disc('mic', MIC_C, 0.45, z + SUN_UP - 0.2, z + SUN_UP + 0.01, 0.01, (M['hole'], M['hole']), seg=32)
    side_button('power', 1, 22.0, 17.0, M)
    side_button('shutter', 1, -30.0, 0, M, round_btn=True)
    side_button('vol_up', -1, 30.0, 10.0, M)
    side_button('vol_dn', -1, 17.0, 10.0, M)
    # screen (inside the front glass, used only for the emissive / mask passes)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, -0.01 * MM))
    scr = bpy.context.active_object; scr.name = 'screen'
    scr.scale = ((W - 2 * BEZEL - 2 * RF) * MM, (H - 2 * BEZEL - 2 * RF) * MM, 1); scr.rotation_euler = (math.pi, 0, 0)
    scr.data.materials.append(M['screen'])
    return body

# ---------------------------------------------------------------- scene
def setup_render(res_x, res_y, transparent=True):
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
    sc.cycles.max_bounces = 12; sc.cycles.glossy_bounces = 6; sc.cycles.transmission_bounces = 8
    sc.render.resolution_x, sc.render.resolution_y = res_x, res_y; sc.render.resolution_percentage = 100
    sc.render.film_transparent = transparent
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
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

def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print('WROTE', path)

def phone_objects():
    return [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.name != 'ground' and o.name != 'sweep']

# ---------------------------------------------------------------- modes
def mode_hero():
    reset(); M = make_materials(FINISH); build_phone(M)
    for o in phone_objects():
        o.location.z += 0.0001
        if o.name == 'screen': o.hide_render = True
    g = ground()
    ortho_top(178.0)
    sc = setup_render(1120, 1800, transparent=True)
    w = world(0.30); s = sun(1.6, tilt_deg=14.0)
    # pass 1/2: phone only (ground invisible to camera but still bounces and occludes)
    g.visible_camera = False
    render(os.path.join(OUT, f'hero_{FINISH}_sun.png'))
    s.hide_render = True
    render(os.path.join(OUT, f'hero_{FINISH}_shade.png'))
    # pass 3/4: ground shading only, phone invisible to camera but casting shadows
    g.visible_camera = True
    for o in phone_objects(): o.visible_camera = False
    sc.render.film_transparent = False; sc.render.image_settings.color_mode = 'RGB'
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.0; s.hide_render = False
    render(os.path.join(OUT, f'hero_{FINISH}_gsun.png'))
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.30; s.hide_render = True
    render(os.path.join(OUT, f'hero_{FINISH}_gsky.png'))

def mode_studio34():
    reset(); M = make_materials(FINISH); build_phone(M)
    # stand the phone on its bottom edge leaning back, back facing camera, rotated to show the module and the side
    root = bpy.data.objects.new('root', None); link(root)
    for o in phone_objects(): o.parent = root
    bpy.data.objects['screen'].hide_render = True
    root.rotation_euler = (math.radians(78), 0, math.radians(25))
    root.location = (0, 0, (H / 2) * MM * 0.98)
    # seamless sweep
    bm = bmesh.new(); prof = [(-1.2, 0.0), (0.12, 0.0)]
    for i in range(1, 13):
        a = math.radians(90 * i / 12); prof.append((0.12 + 0.3 * math.sin(a), 0.3 - 0.3 * math.cos(a)))
    prof.append((0.42, 1.5))
    rows = [[bm.verts.new((x, y, z)) for (y, z) in prof] for x in (-1.5, 1.5)]
    for i in range(len(prof) - 1): bm.faces.new((rows[0][i], rows[0][i + 1], rows[1][i + 1], rows[1][i]))
    me = bpy.data.meshes.new('sweep'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    sw = link(bpy.data.objects.new('sweep', me))
    sw.data.materials.append(principled('sweep', (0.50, 0.45, 0.39), 0.92, spec=0.1))
    world(0.12, (1.0, 0.97, 0.93))
    strip = bpy.data.lights.new('strip', 'AREA'); strip.shape = 'RECTANGLE'; strip.size = 0.04; strip.size_y = 0.9; strip.energy = 3.0
    so = link(bpy.data.objects.new('strip', strip)); so.location = (-0.28, 0.25, 0.2); so.rotation_euler = (math.radians(70), 0, math.radians(-135))
    for (loc, rot, size, en) in [((0.30, -0.10, 0.70), (math.radians(30), 0, math.radians(70)), 0.6, 5.0),
                                 ((-0.45, -0.15, 0.30), (math.radians(65), 0, math.radians(-70)), 0.5, 1.6),
                                 ((0.0, 0.45, 0.55), (math.radians(-40), 0, 0), 0.7, 2.4)]:
        l = bpy.data.lights.new('soft', 'AREA'); l.size = size; l.energy = en; l.color = (1, 0.97, 0.93)
        ob = link(bpy.data.objects.new('soft', l)); ob.location = loc; ob.rotation_euler = rot
    cam = bpy.data.cameras.new('cam'); cam.lens = 105; cam.sensor_width = 36
    cam.dof.use_dof = True; cam.dof.aperture_fstop = 5.6
    co = link(bpy.data.objects.new('cam', cam)); co.location = (0.10, -0.62, 0.16)
    tgt = Vector((0, 0, 0.074)); d = tgt - co.location
    co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); cam.dof.focus_distance = d.length
    bpy.context.scene.camera = co
    setup_render(1600, 1600, transparent=False)
    render(os.path.join(OUT, f'studio34_{FINISH}.png'))

if __name__ == '__main__':
    {'hero': mode_hero, 'studio34': mode_studio34}[MODE]()
