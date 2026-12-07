# A contact sheet of KayKit Forest Nature pieces (1.3.0's look pass), rendered by Blender from the side, in rows: trees
# (Tree_1..7, Tree_Bare: variants A..), bushes, rocks, grass. One colourway per run.
#   blender -b -P tools/assets/preview-forest.py -- <colourway 1-8> <out.png>
import sys, math, os, bpy

argv = sys.argv[sys.argv.index('--') + 1:]
COLOR = int(argv[0]) if argv else 1
OUT = argv[1] if len(argv) > 1 else f'qa-output/m13/forest-c{COLOR}.png'
K = os.environ.get('KAYKIT_FOREST', 'C:/PROJECTS/ASSETS/3D/kaykit-complete/KayKit Forest Nature Pack 1.0/Assets/gltf')

ROWS = [
    [f'Tree_{n}_{v}' for n in range(1, 8) for v in 'A'] + ['Tree_Bare_1_A', 'Tree_Bare_2_A'],
    [f'Tree_{n}_{v}' for n in range(1, 8) for v in 'B'] + ['Tree_Bare_1_B', 'Tree_Bare_2_B'],
    [f'Bush_{n}_{v}' for n, vs in ((1, 'ACE'), (2, 'ACE'), (3, 'AC'), (4, 'ACE')) for v in vs],
    [f'Rock_{n}_{v}' for n in range(1, 7) for v in 'AC'],
    [f'Grass_{n}_{v}' for n in (1, 2) for v in 'ABCD'],
]

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
y = 0.0
placed = []
for r, row in enumerate(ROWS):
    x = 0.0
    tallest = 0.0
    for name in row:
        path = f'{K}/Color{COLOR}/{name}_Color{COLOR}.gltf'
        if not os.path.exists(path):
            continue
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=path)
        new = [o for o in bpy.data.objects if o not in before]
        roots = [o for o in new if o.parent is None]
        # Bounds of the new meshes.
        xs, ys, zs = [], [], []
        bpy.context.view_layer.update()
        for o in new:
            if o.type != 'MESH':
                continue
            for c in o.bound_box:
                w = o.matrix_world @ __import__('mathutils').Vector(c)
                xs.append(w.x); ys.append(w.y); zs.append(w.z)
        if not xs:
            continue
        width = max(xs) - min(xs)
        for o in roots:
            o.location.x += x - min(xs)
            o.location.z += y
        x += width + 0.3
        tallest = max(tallest, max(zs) - min(zs))
        placed.append(name)
    y += tallest + 0.6

cam_data = bpy.data.cameras.new('cam')
cam_data.type = 'ORTHO'
cam = bpy.data.objects.new('cam', cam_data)
scene.collection.objects.link(cam)
# Fit the sheet: frame everything from the front (looking along +y).
xs, zs = [], []
for o in bpy.data.objects:
    if o.type == 'MESH':
        for c in o.bound_box:
            w = o.matrix_world @ __import__('mathutils').Vector(c)
            xs.append(w.x); zs.append(w.z)
cx, cz = (min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2
span_x, span_z = max(xs) - min(xs), max(zs) - min(zs)
cam.location = (cx, -50, cz)
cam.rotation_euler = (math.pi / 2, 0, 0)
cam_data.ortho_scale = max(span_x, span_z * 1.6) * 1.05
scene.camera = cam
scene.render.resolution_x = 1600
scene.render.resolution_y = 1000
scene.render.engine = 'BLENDER_WORKBENCH'
scene.display.shading.light = 'STUDIO'
scene.display.shading.color_type = 'TEXTURE'
scene.world = bpy.data.worlds.new('w')
scene.render.film_transparent = False
scene.display.shading.background_type = 'VIEWPORT'
scene.render.filepath = os.path.abspath(OUT)
bpy.ops.render.render(write_still=True)
print('rows:', ROWS)
