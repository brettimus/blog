"""Run blender -b --factory-startup -P scripts/shelf.py from apps/blog."""
import bpy
import os
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
def finish(obj, radius):
    bpy.context.view_layer.objects.active = obj
    bevel = obj.modifiers.new("Soft edges", "BEVEL")
    bevel.width = radius
    bevel.segments = 6
    obj.modifiers.new("Normals", "WEIGHTED_NORMAL")
def plank(x,y,z,w,d,h):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x,-y,z))
    obj = bpy.context.object
    obj.dimensions = (w,d,h)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    finish(obj, .86)
for x in [-39,39]:
    plank(x,1.6,32,3.8,3,102)
    for z in [0,40,80]:
        profile = [(2,2),(31,2),(31,3.3),(25,3.8),(17,4.2),(12,4.9),(9,6),(7,7.5),(5.5,10),(4.5,14),(3,19),(2,19)]
        verts = [(x+dx,-y,z-h) for dx in [-1.6,1.6] for y,h in profile]
        n=len(profile)
        faces=[list(reversed(range(n))),list(range(n,n*2))]
        for i in range(n):
            j=(i+1)%n
            faces.append([i,j,j+n,i+n])
        mesh=bpy.data.meshes.new("Bracket")
        mesh.from_pydata(verts,[],faces)
        obj=bpy.data.objects.new("Bracket",mesh)
        bpy.context.collection.objects.link(obj)
        finish(obj,.55)
for z in [0,40,80]:
    plank(0,18,z-1,100,34,2)
bpy.ops.export_scene.gltf(filepath=os.path.abspath('public/shelf/pi.glb'),export_apply=True)
