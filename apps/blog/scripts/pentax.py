"""Rebuild the handgrip and focusing sleeve with blender -b -P scripts/pentax.py."""
import bpy
import os
from math import sin, cos, tau

bpy.ops.wm.read_factory_settings(use_empty=True)


def loft(name, steps, profile, point):
    # Work in the same cm and Y-up coordinates as the camera assembly.
    vertices, faces = [], []
    for row, section in enumerate(profile):
        for i in range(steps):
            x, y, z = point(section, i * tau / steps)
            vertices.append((x, -z, y))
            if row:
                a = (row - 1) * steps + i
                b = (row - 1) * steps + (i + 1) % steps
                faces.append((a, b, b + steps, a + steps))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    uv = mesh.uv_layers.new()
    for face in mesh.polygons:
        face.use_smooth = True
        for offset, index in enumerate(face.loop_indices):
            u = (face.index % steps + int(offset in (1, 2))) / steps
            v = (face.index // steps + int(offset > 1)) / (len(profile) - 1)
            uv.data[index].uv = (u, v)
    return obj


def grip_point(section, a):
    y, width, reach, center = section
    # The ridge at the front tapers into the thumb rest.
    return (center + width * cos(a), y, -3.32 + .15*y - reach * sin(a))


grip = loft("Walnut", 28, [
    (.28, 0, 0, 8.86), (.28, 1.65, 1.66, 8.86),
    (.48, 2, 2.06, 8.86), (1.1, 2.06, 2.35, 8.85),
    (1.7, 1.98, 1.94, 8.86), (2.1, 1.73, 1.7, 8.95),
    (2.9, 1.68, 2, 9.05), (3.7, 1.64, 1.65, 9.18),
    (4.7, 1.58, 1.95, 9.29), (5.6, 1.53, 1.6, 9.36),
    (6.6, 1.55, 1.98, 9.44), (7.4, 1.63, 1.88, 9.33),
    (7.92, 1.92, 2.42, 9.08), (8.6, 2.04, 2.58, 8.91),
    (9.16, 2.01, 2.35, 8.9), (9.5, 1.81, 2, 8.9),
    (9.58, 1.5, 1.55, 8.9), (9.58, 0, 0, 8.9),
], grip_point)
grip.modifiers.new("Carved edges", "SUBSURF").levels = 1


def focus_point(section, a):
    z, radius, depth = section
    r = radius + depth * cos(84 * a)
    return (-1.58 + r * cos(a), 4.7 + r * sin(a), z)


loft("Focus", 336, [
    (.68, 3.79, 0), (.7, 4.04, 0), (.8, 4.13, .06),
    (6.61, 4.13, .06), (6.72, 4.04, 0), (6.74, 3.79, 0),
], focus_point)
bpy.ops.export_scene.gltf(
    filepath=os.path.abspath(os.path.join(os.path.dirname(__file__), "../public/shelf/pentax.glb")),
    export_apply=True, export_materials='NONE',
)
