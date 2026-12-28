# Oberpfalz Ride – baut Neumarkt i.d.OPf. als Blender-Szene aus echten Daten.
# Häuser: amtliches 3D-Modell LoD2 Bayern (echte Wände und Dächer, cm-genau).
# Boden: Luftbild DOP20 (game/src/luftbild.jpg). Straßen, Flächen, Gewässer, Bahn, Bäume: OpenStreetMap.
# Aufruf:
#   blender -b --python-exit-code 1 -P blender/build_neumarkt.py -- <city.json> <out.blend> <render-dir> [samples] [breite] [höhe]
import bpy, json, math, sys, os, time
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
DATA_JSON = argv[0] if len(argv) > 0 else '/tmp/neumarkt-blender/city.json'
OUT_BLEND = argv[1] if len(argv) > 1 else '/tmp/neumarkt-blender/neumarkt.blend'
RENDER_DIR = argv[2] if len(argv) > 2 else '/tmp/neumarkt-blender/renders'
SAMPLES = int(argv[3]) if len(argv) > 3 else 64
RES_X = int(argv[4]) if len(argv) > 4 else 1600
RES_Y = int(argv[5]) if len(argv) > 5 else 900
AERIAL_IMG = os.environ.get('AERIAL_IMG', '/workspace/chats/d10361718c120b9c82987fa0/game/src/luftbild.jpg')
ONLY = os.environ.get('ONLY', '')
t0 = time.time()


def log(*a):
    print('[neumarkt]', *a, flush=True)


def srgb_to_lin(v):
    v = v / 255.0
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def lin(rgb):
    return (srgb_to_lin(rgb[0]), srgb_to_lin(rgb[1]), srgb_to_lin(rgb[2]), 1.0)


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = 1.0
with open(DATA_JSON) as f:
    data = json.load(f)
log('Daten geladen:', len(data['buildings']), 'Häuser,', len(data['trees']), 'Bäume')


def coll(name):
    c = bpy.data.collections.new(name)
    scene.collection.children.link(c)
    return c


def mesh_object(name, verts, faces, colors, material, collection):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    if colors is not None:
        attr = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='CORNER')
        flat = []
        for f, col in zip(me.polygons, colors):
            for _ in range(f.loop_total):
                flat.extend(col)
        attr.data.foreach_set('color', flat)
    me.materials.append(material)
    ob = bpy.data.objects.new(name, me)
    collection.objects.link(ob)
    return ob


def new_mat(name, rough=0.85):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = 0.0
    return m


def attr_mat(name, rough=0.85):
    m = new_mat(name, rough)
    nt = m.node_tree
    at = nt.nodes.new('ShaderNodeAttribute')
    at.attribute_name = 'Col'
    nt.links.new(at.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
    return m


def simple_mat(name, rgb, rough=0.9):
    m = new_mat(name, rough)
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = lin(rgb)
    return m


# ── Materialien ──
mat_wall = attr_mat('Fassade (LoD2-Farbe)', 0.88)
mat_roof = attr_mat('Dach (DOP20-Farbe)', 0.78)
mat_ground = simple_mat('Boden', (62, 76, 48), 0.95)
mat_road = simple_mat('Straße', (92, 95, 99), 0.9)
mat_rail = simple_mat('Bahn', (74, 72, 68), 0.9)
mat_water = simple_mat('Wasser', (52, 92, 118), 0.25)
mat_tree = {
    'oak': simple_mat('Baum Eiche', (46, 78, 34), 0.9),
    'street': simple_mat('Baum Straße', (58, 92, 40), 0.9),
    'conifer': simple_mat('Baum Nadel', (32, 58, 34), 0.9),
}
AREA_COL = {
    'park': (64, 96, 50), 'forest': (46, 76, 40), 'green': (72, 104, 52), 'sport': (88, 112, 66),
    'cemetery': (70, 86, 62), 'field': (120, 128, 80), 'parking': (84, 86, 90), 'water': (52, 92, 118),
}
C_BUILD = coll('COL_Haeuser')
C_GROUND = coll('COL_Boden')
C_TREES = coll('COL_Baeume')
C_LIGHT = coll('COL_Licht_Kamera')


# ── Boden, Straßen, Flächen ──
def plane(name, x0, x1, y0, y1, z, mat, col):
    v = [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]
    return mesh_object(name, v, [(0, 1, 2, 3)], None, mat, col)


plane('Boden', -2500, 2500, -2500, 2500, -0.08, mat_ground, C_GROUND)

# Flächen (Park, Wald, Wasser, Parkplatz …) – liegen unter dem Luftbild und füllen den Rand.
av, af, ac = [], [], []
for a in data['areas']:
    p = a['p']
    if len(p) < 3:
        continue
    base = len(av)
    av.extend((q[0], -q[1], -0.04) for q in p)
    af.append(tuple(range(base, base + len(p))))
    ac.append(lin(AREA_COL.get(a['k'], (70, 96, 56))))
mesh_object('Flaechen', av, af, ac, attr_mat('Flaechen', 0.92), C_GROUND)
log('Flaechen:', len(af))

# Straßenbänder (nur außerhalb des Luftbilds sichtbar; innerhalb liegt das Luftbild obenauf).
rv, rf = [], []
for rd in data['roads']:
    p = rd['p']
    hw = max(1.5, rd['w'] * 0.5)
    for i in range(1, len(p)):
        ax, az = p[i - 1]
        bx, bz = p[i]
        dx, dz = bx - ax, bz - az
        l = math.hypot(dx, dz)
        if l < 0.5:
            continue
        nx, nz = -dz / l * hw, dx / l * hw
        base = len(rv)
        rv.extend([(ax + nx, -(az + nz), -0.02), (bx + nx, -(bz + nz), -0.02), (bx - nx, -(bz - nz), -0.02), (ax - nx, -(az - nz), -0.02)])
        rf.append((base, base + 1, base + 2, base + 3))
mesh_object('Strassen', rv, rf, None, mat_road, C_GROUND)

wv, wf = [], []
for w in data['waters']:
    p = w['p']
    hw = 6.0 if w['k'] == 'canal' else 8.0 if w['k'] == 'river' else 2.0
    for i in range(1, len(p)):
        ax, az = p[i - 1]
        bx, bz = p[i]
        dx, dz = bx - ax, bz - az
        l = math.hypot(dx, dz)
        if l < 0.2:
            continue
        nx, nz = -dz / l * hw, dx / l * hw
        base = len(wv)
        wv.extend([(ax + nx, -(az + nz), -0.015), (bx + nx, -(bz + nz), -0.015), (bx - nx, -(bz - nz), -0.015), (ax - nx, -(az - nz), -0.015)])
        wf.append((base, base + 1, base + 2, base + 3))
mesh_object('Gewaesser', wv, wf, None, mat_water, C_GROUND)

qv, qf = [], []
for rl in data['rails']:
    for i in range(1, len(rl)):
        ax, az = rl[i - 1]
        bx, bz = rl[i]
        dx, dz = bx - ax, bz - az
        l = math.hypot(dx, dz)
        if l < 0.2:
            continue
        nx, nz = -dz / l * 1.6, dx / l * 1.6
        base = len(qv)
        qv.extend([(ax + nx, -(az + nz), -0.012), (bx + nx, -(bz + nz), -0.012), (bx - nx, -(bz - nz), -0.012), (ax - nx, -(az - nz), -0.012)])
        qf.append((base, base + 1, base + 2, base + 3))
mesh_object('Bahn', qv, qf, None, mat_rail, C_GROUND)

# ── Luftbild DOP20 als Bodentextur (echtes Foto) ──
L = data['aerial']
a = L['x1'] - L['x0']
b = L['z1'] - L['z0']
av = [(L['x0'], -L['z0'], 0.05), (L['x1'], -L['z0'], 0.05), (L['x1'], -L['z1'], 0.05), (L['x0'], -L['z1'], 0.05)]
aerial_ob = mesh_object('Luftbild_DOP20', av, [(0, 1, 2, 3)], None, simple_mat('Luftbild', (255, 255, 255), 0.9), C_GROUND)
uv = aerial_ob.data.uv_layers.new(name='UVMap')
for li, co in zip(aerial_ob.data.polygons[0].loop_indices, [(0, 1), (1, 1), (1, 0), (0, 0)]):
    uv.data[li].uv = co
nt = aerial_ob.data.materials[0].node_tree
img = bpy.data.images.load(AERIAL_IMG)
tex = nt.nodes.new('ShaderNodeTexImage')
tex.image = img
# Luftbild etwas abdunkeln, damit es unter der Sonne nicht ausbrennt
mix = nt.nodes.new('ShaderNodeMixRGB')
mix.blend_type = 'MULTIPLY'
mix.inputs['Fac'].default_value = 1.0
mix.inputs['Color2'].default_value = (0.42, 0.45, 0.40, 1.0)
nt.links.new(tex.outputs['Color'], mix.inputs['Color1'])
nt.links.new(mix.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
log('Luftbild:', img.size[0], 'x', img.size[1], 'für', round(a), 'x', round(b), 'm')

# ── Häuser: Wände und Dächer aus LoD2 ──
wverts, wfaces, wcols = [], [], []
rverts, rfaces, rcols = [], [], []
for bl in data['buildings']:
    c = lin(bl['c'])
    for poly in bl['w']:
        if len(poly) < 3:
            continue
        base = len(wverts)
        wverts.extend((p[0], -p[2], p[1]) for p in poly)
        wfaces.append(tuple(range(base, base + len(poly))))
        wcols.append(c)
    c = lin(bl['rc'])
    for poly in bl['r']:
        if len(poly) < 3:
            continue
        base = len(rverts)
        rverts.extend((p[0], -p[2], p[1]) for p in poly)
        rfaces.append(tuple(range(base, base + len(poly))))
        rcols.append(c)
walls_ob = mesh_object('Hauswaende_LoD2', wverts, wfaces, wcols, mat_wall, C_BUILD)
roofs_ob = mesh_object('Hausdaecher_LoD2', rverts, rfaces, rcols, mat_roof, C_BUILD)
log('Haeuser:', len(wfaces), 'Wandflaechen,', len(rfaces), 'Dachflaechen')

# ── Bäume (echte OSM-Standorte) ──
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1.0, location=(0, 0, -100))
crown = bpy.context.object
crown.name = 'Baumkrone_Vorlage'
for m in mat_tree.values():
    crown.data.materials.append(m)
for p in crown.data.polygons:
    p.material_index = 0
for c in list(crown.users_collection):
    c.objects.unlink(crown)
C_TREES.objects.link(crown)
crown.hide_render = True
crown.hide_viewport = True
crown.location = (0, 0, -500)
for (x, z, kind, size) in data['trees']:
    s = size / 100.0
    ob = bpy.data.objects.new('Baum', crown.data)
    ob.location = (x, -z, 4.6 * s)
    r = 3.1 * s
    ob.scale = (r, r, r * 1.15)
    ob.material_slots[0].link = 'OBJECT'
    ob.material_slots[0].material = mat_tree.get(kind, mat_tree['street'])
    C_TREES.objects.link(ob)
log('Baeume:', len(C_TREES.objects) - 1)

# ── Licht und Himmel (Nachmittagssonne aus Südwesten) ──
world = bpy.data.worlds.new('Himmel')
world.use_nodes = True
bg = world.node_tree.nodes['Background']
bg.inputs['Color'].default_value = (0.38, 0.56, 0.86, 1.0)
bg.inputs['Strength'].default_value = 0.85
scene.world = world

sun_data = bpy.data.lights.new('Sonne', type='SUN')
sun_data.energy = 3.6
sun_data.color = (1.0, 0.92, 0.80)
sun_data.angle = math.radians(1.6)
sun = bpy.data.objects.new('Sonne', sun_data)
sun.rotation_euler = (math.radians(50), 0.0, math.radians(-38))
C_LIGHT.objects.link(sun)

# Zusätzliches weiches Licht von oben, damit Schattenseiten nicht schwarz werden.
fill_data = bpy.data.lights.new('Himmelsfuell', type='SUN')
fill_data.energy = 0.5
fill_data.color = (0.78, 0.86, 1.0)
fill_data.angle = math.radians(35)
fill = bpy.data.objects.new('Himmelsfuell', fill_data)
fill.rotation_euler = (math.radians(-20), math.radians(20), 0.0)
C_LIGHT.objects.link(fill)


def make_cam(name, gx, gz, h, tx, tz, th, lens=35.0):
    # Spiel-Koordinaten (x Ost, z Süd) → Blender (x, -z, Höhe)
    cam_data = bpy.data.cameras.new(name)
    cam_data.lens = lens
    cam_data.sensor_width = 36.0
    cam_data.clip_start = 0.3
    cam_data.clip_end = 8000.0
    cam = bpy.data.objects.new(name, cam_data)
    cam.location = (gx, -gz, h)
    d = Vector((tx, -tz, th)) - Vector((gx, -gz, h))
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    C_LIGHT.objects.link(cam)
    return cam


# Blickrichtungen (Spiel-Koordinaten: x Ost, z Süd; Altstadt = z −500, Start = 0,0)
SHOTS = [
    # Name, Kamera x, z, Höhe, Ziel x, z, Höhe, Brennweite
    ('01-altstadt-luftbild', 215, -300, 150, -15, -515, 12, 35.0),
    ('02-muenster-rathaus', -178, -352, 78, -22, -498, 20, 38.0),
    ('03-residenz-und-altstadt', 330, -380, 105, 55, -560, 12, 40.0),
    ('04-schuetzenstrasse', -35, 50, 30, 15, -150, 8, 35.0),
    ('05-gesamtstadt', 360, -40, 300, -40, -420, 0, 30.0),
    ('06-marktplatz', 78, -425, 42, -18, -502, 14, 35.0),
]
cams = {}
for s in SHOTS:
    cams[s[0]] = make_cam(*s)

# ── Render-Einstellungen ──
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = SAMPLES
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.04
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
scene.cycles.diffuse_bounces = 3
scene.cycles.glossy_bounces = 2
scene.cycles.transmission_bounces = 2
scene.cycles.volume_bounces = 0
scene.render.resolution_x = RES_X
scene.render.resolution_y = RES_Y
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.film_transparent = False
try:
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
except Exception as e:
    log('Looks:', e)
scene.view_settings.exposure = -0.45
os.makedirs(RENDER_DIR, exist_ok=True)
if OUT_BLEND and OUT_BLEND != '-':
    os.makedirs(os.path.dirname(OUT_BLEND) or '.', exist_ok=True)

scene.camera = cams[SHOTS[0][0]]
if OUT_BLEND and OUT_BLEND != '-':
    try:
        bpy.ops.file.pack_all()
    except Exception as e:
        log('pack:', e)
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
    log('Blend gespeichert:', OUT_BLEND, round(os.path.getsize(OUT_BLEND) / 1e6, 1), 'MB')
log('Aufbau fertig in', round(time.time() - t0, 1), 's')

for name, *_ in SHOTS:
    if ONLY and name not in ONLY.split(','):
        continue
    scene.camera = cams[name]
    scene.render.filepath = os.path.join(RENDER_DIR, name + '.png')
    t1 = time.time()
    bpy.ops.render.render(write_still=True)
    log('Render', name, 'in', round(time.time() - t1, 1), 's')
log('Fertig in', round(time.time() - t0, 1), 's')
