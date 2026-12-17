"""From apps/blog, use blender -b --factory-startup -P scripts/bake.py.
Optional -- /path/to/scene.glb uses full Three.js export instead of stand-ins.
Add 'reference' after GLB path for a studio render to /tmp/boots-reference.png.
"""
import os
import sys
import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
reference = 'reference' in args
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 96 if reference else 32
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4 if reference else 1
scene.cycles.use_adaptive_sampling = False
scene.render.resolution_x = scene.render.resolution_y = 1400 if reference else 1024
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB' if reference else 'BW'
scene.view_settings.view_transform = 'AgX' if reference else 'Standard'
scene.world = bpy.data.worlds.new("Sky")
scene.world.color = (.4, .44, .54) if reference else (1, 1, 1)
scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (*scene.world.color,1)
scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 1.03
model = args[0] if args else 'public/shelf/pi.glb'
bpy.ops.import_scene.gltf(filepath=os.path.abspath(model))

def matte(color):
    mat = bpy.data.materials.new('Matte')
    mat.diffuse_color = (*color, 1)
    mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*color,1)
    mat.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0
    return mat

if not args:
    # Approximate nearby objects if only the bare shelf is available.
    for x,y,z,w,h,d in [
        (-38,80,18,16,22,16),(-9,80,18,32,14,23),(27,80,18,34,13,22),
        (-1,40,17,36,26,17),(34,40,22,21,15,12),(-35,40,16,11,14,11),
        (-13,0,6,30,26,4),(30,0,16,18,21,3),(7,0,12,10,12,10),
        (-38,0,16,10,19,10),(-19,0,24,16,10,8),(6,0,28,12,7,5)
    ]:
        bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-z,y+h/2))
        bpy.context.object.dimensions = (w,d,h)

black = matte((0,0,0))
for obj in list(scene.objects):
    if obj.type == 'EMPTY':
        continue
    if obj.type != 'MESH' or max(obj.dimensions) > 160:
        bpy.data.objects.remove(obj,do_unlink=True)
        continue
    if not reference:
        obj.visible_camera = False
        obj.data.materials.clear()
        obj.data.materials.append(black)

bpy.ops.mesh.primitive_plane_add(size=204,location=(0,0,43),rotation=(1.570796327,0,0))
wall = bpy.context.object
wall.data.materials.append(matte((.86,.75,.62) if reference else (1,1,1)))
bpy.ops.object.camera_add(location=(0,-300,43),rotation=(1.570796327,0,0))
camera = scene.camera = bpy.context.object
camera.data.type = 'ORTHO'
camera.data.ortho_scale = 200
scene.render.filepath = os.path.abspath('public/shelf/ao.png')
if reference:
    camera.data.type = 'PERSP'
    camera.data.lens = 66
    bpy.ops.object.light_add(type='AREA',location=(-140,-110,148))
    window = bpy.context.object
    window.rotation_euler = (Vector((0,-15,43))-window.location).to_track_quat('-Z','Y').to_euler()
    window.data.shape = 'RECTANGLE'
    window.data.size = 128
    window.data.size_y = 158
    window.data.energy = 2600000
    window.data.color = (1,.81,.61)
    scene.render.filepath = '/tmp/boots-reference.png'
bpy.ops.render.render(write_still=True)

# Top-down indirect light for the three shelf boards. Each board is 100 x
# 34 cm, centered 18 cm in front of the wall. Only the receiver is visible
# to the camera. The complete scene still occludes the sky.
if not reference and args:
    wall.visible_camera = False
    camera.rotation_euler = (0, 0, 0)
    camera.data.ortho_scale = 100
    scene.render.resolution_x = 800
    scene.render.resolution_y = 272
    bpy.ops.mesh.primitive_plane_add(size=101)
    receiver = bpy.context.object
    receiver.data.materials.append(matte((1,1,1)))
    for height in (0,40,80):
        receiver.location = (0,-18,height + .025)
        camera.location = (0,-18,height + 160)
        scene.render.filepath = os.path.abspath(f'public/shelf/contact-{height}.png')
        bpy.ops.render.render(write_still=True)
