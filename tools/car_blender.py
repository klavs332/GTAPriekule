"""Build the editable E46 scene with Blender 4.5 or its standalone bpy package.
python tools/car_blender.py car.glb car.blend [--hdri tief_etz_4k.hdr]
In Blender use: blender -b --python tools/car_blender.py -- car.glb car.blend
"""
import argparse
import math
from pathlib import Path
import sys
import time
try:
    import resource
except ImportError:  # Windows Blender
    resource = None

import bpy
from mathutils import Vector


def node(tree, kind, x, y, label=""):
    n = tree.nodes.new("ShaderNode" + kind)
    n.location = x, y
    n.label = label
    return n


def finish(material):
    # Preserve the exported colours, UVs and image samplers. A very smooth
    # dielectric coating over a rougher metallic layer gives two highlight widths.
    role = material.name.split(".")[0]
    tree = material.node_tree
    if not tree:
        return
    bsdf = next((n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not bsdf:
        return
    settings = {
        'paint': {'Metallic': .54, 'Roughness': .265, 'Coat Weight': 1., 'Coat Roughness': .065},
        'chrome': {'Metallic': .98, 'Roughness': .15},
        'mirror': {'Metallic': 1., 'Roughness': .035},
        'wheel': {'Metallic': .78, 'Roughness': .27, 'Coat Weight': .36},
        'rotor': {'Metallic': .86, 'Roughness': .42},
        'caliper': {'Metallic': .63, 'Roughness': .39},
        'hardware': {'Metallic': .82, 'Roughness': .31},
        'tail': {'Coat Weight': .65, 'Coat Roughness': .1},
    }
    for key, value in settings.get(role, {}).items():
        bsdf.inputs[key].default_value = value
    if role in ('tyre', 'rearTyre', 'tread'):
        texture = next((n for n in tree.nodes if n.type == 'TEX_IMAGE'), None)
        if texture:
            bump = node(tree, 'Bump', bsdf.location.x - 260, bsdf.location.y - 390, 'Rubber relief')
            bump.inputs['Strength'].default_value = .73
            bump.inputs['Distance'].default_value = .0042 if role == 'tread' else .0012
            tree.links.new(texture.outputs['Color'], bump.inputs['Height'])
            tree.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    if role not in ('glass', 'clear'):
        return
    # Single-surface panes have no second interface to undo refraction.
    # Split the light into a tinted, straight-through ray and a Fresnel reflection.
    tree.nodes.clear()
    link = tree.links.new
    output = node(tree, 'OutputMaterial', 450, 0)
    mix = node(tree, 'MixShader', 220, 0)
    fresnel = node(tree, 'Fresnel', -50, 180)
    tint = node(tree, 'BsdfTransparent', -50, -30, 'Tint')
    shine = node(tree, 'BsdfAnisotropic', -50, -190, 'Reflection')
    shine.inputs['Roughness'].default_value = .035
    tint.inputs['Color'].default_value = (.31, .40, .43, 1) if role == 'glass' else (.96, .98, 1., 1)
    link(fresnel.outputs[0], mix.inputs[0])
    link(tint.outputs[0], mix.inputs[1])
    link(shine.outputs[0], mix.inputs[2])
    link(mix.outputs[0], output.inputs['Surface'])


def lamp_inserts(meshes):
    """Make the projector, fluted reflector and bezel separately editable.

    The game derives these boundaries from the lamp-local position in GLSL.
    In Blender the corresponding bands are material slots on the same rings.
    """
    def surface(name, color, metal, rough, coat=0):
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        mat.diffuse_color = (*color, 1)
        shader = mat.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value = mat.diffuse_color
        shader.inputs['Metallic'].default_value = metal
        shader.inputs['Roughness'].default_value = rough
        shader.inputs['Coat Weight'].default_value = coat
        return mat

    lens = surface("Projector glass", (.036, .064, .092), .44, .105, 1)
    bezel = surface("Headlight bezel", (.018, .022, .025), .18, .24)
    silver = surface("Reflector", (.74, .78, .82), .96, .12)
    satin = surface("Grille slats", (.115, .121, .128), .82, .31)
    for obj in meshes:
        if not obj.active_material:
            continue
        role = obj.active_material.name.split('.')[0]
        if role not in ('lamp', 'chrome'):
            continue
        mesh = obj.data
        slots = {m.name: i for i, m in enumerate(mesh.materials)}
        for face in mesh.polygons:
            x, forward, z = face.center
            x = abs(x - .00097)
            depth = 1.9715 - .205 * (z-.525) - .122 * x*x - forward
            if role == 'chrome' and .515 < z < .697 and x < .324 and forward > 1.84 and depth > .004:
                mat = satin
            elif role == 'lamp' and forward > 1.68:
                if z < .5:
                    mat = lens
                else:
                    outer = x > .524
                    u = .588 if outer else .46
                    r = math.hypot(x-u, (z-.622)/.9)
                    mat = lens if outer and r < .031 else bezel if r > .051 else silver
            else:
                continue
            if mat.name not in slots:
                slots[mat.name] = len(mesh.materials)
                mesh.materials.append(mat)
            face.material_index = slots[mat.name]


def lighting(scene, stage, hdri):
    world = bpy.data.worlds.new("Tief Etz" if hdri else "Daylight")
    scene.world = world
    world.use_nodes = True
    tree = world.node_tree
    background = tree.nodes['Background']
    background.inputs['Color'].default_value = (.55, .66, .84, 1)
    if hdri:
        coords = node(tree, 'TexCoord', -940, 0)
        mapping = node(tree, 'Mapping', -720, 0, 'Road orientation')
        # Match directionUV() in src/car-finish.js after the Y-up to Z-up rotation.
        mapping.inputs['Rotation'].default_value.z = (.5 - .216) * math.tau
        sky = node(tree, 'TexEnvironment', -490, 0)
        sky.image = bpy.data.images.load(str(hdri.resolve()))
        tree.links.new(coords.outputs['Generated'], mapping.inputs['Vector'])
        tree.links.new(mapping.outputs[0], sky.inputs['Vector'])
        tree.links.new(sky.outputs['Color'], background.inputs['Color'])
    light = bpy.data.lights.new("Soft sun", 'SUN')
    light.energy = 1.35 if hdri else 2.1
    light.color = (1, .9, .78)
    light.angle = math.radians(7)
    sun = bpy.data.objects.new(light.name, light)
    stage.objects.link(sun)
    sun.location = (7.1, 9, 7.3)
    sun.rotation_euler = (-sun.location).to_track_quat('-Z', 'Y').to_euler()


def road(stage, hdri):
    mesh = bpy.data.meshes.new("Road")
    span = 16 if hdri else 200
    mesh.from_pydata([(-span, -span, 0), (span, -span, 0), (span, span, 0),
                      (-span, span, 0)], [], [(0, 1, 2, 3)])
    stage.objects.link(bpy.data.objects.new(mesh.name, mesh))
    mat = bpy.data.materials.new("Asphalt")
    mat.use_nodes = True
    mesh.materials.append(mat)
    tree = mat.node_tree
    link = tree.links.new
    shader = tree.nodes['Principled BSDF']
    shader.inputs['Roughness'].default_value = .84
    coords = node(tree, 'TexCoord', -1320, 120)
    scale = node(tree, 'VectorMath', -1090, 120)
    scale.operation = 'SCALE'
    scale.inputs['Scale'].default_value = .53
    tex = node(tree, 'TexImage', -860, 120)
    tex.image = bpy.data.images.load(str(Path(__file__).resolve().parents[1] / 'data/materials/asphalt_01.jpg'))
    bump = node(tree, 'Bump', -470, -90)
    bump.inputs['Strength'].default_value = .28
    bump.inputs['Distance'].default_value = .004
    link(coords.outputs['Object'], scale.inputs[0])
    link(scale.outputs[0], tex.inputs['Vector'])
    link(tex.outputs['Color'], shader.inputs['Base Color'])
    link(tex.outputs['Color'], bump.inputs['Height'])
    link(bump.outputs[0], shader.inputs['Normal'])
    if hdri:
        # Fade the asphalt into the photographed road without a hard seam.
        radius = node(tree, 'VectorMath', -1060, -250)
        radius.operation = 'LENGTH'
        fade = node(tree, 'MapRange', -780, -330, 'Road edge in metres')
        fade.interpolation_type = 'SMOOTHERSTEP'
        for index, value in enumerate((5, 15, 1, 0), 1):
            fade.inputs[index].default_value = value
        link(coords.outputs['Object'], radius.inputs[0])
        link(radius.outputs['Value'], fade.inputs[0])
        link(fade.outputs[0], shader.inputs['Alpha'])


def camera(scene, stage, args):
    # glTF/Three (x,y,z) becomes Blender (x,-z,y). The nose points along +Y.
    # The showroom camera uses vertical FOV, independent of output aspect.
    data = bpy.data.cameras.new("E46 exterior")
    data.sensor_fit = 'VERTICAL'
    data.sensor_height = 24
    data.lens = 12 / math.tan(math.radians(args.fov / 2))
    data.clip_start = .04
    cam = bpy.data.objects.new(data.name, data)
    scene.camera = cam
    stage.objects.link(cam)
    a = math.radians(args.angle)
    cam.location = (math.sin(a)*args.distance, math.cos(a)*args.distance, args.height)
    centre = -1.95 * math.sin(2*a) / args.distance
    direction = Vector((centre*math.cos(a), -.105-centre*math.sin(a), .65)) - cam.location
    cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    data.dof.focus_distance = direction.length
    data.dof.aperture_fstop = 9
    data.dof.use_dof = True
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.region_3d.view_perspective = 'CAMERA'
            space.shading.color_type = 'MATERIAL'
            space.shading.show_cavity = True
            space.overlay.show_overlays = False


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('glb', type=Path)
    parser.add_argument('blend', type=Path)
    parser.add_argument('--hdri', type=Path)
    parser.add_argument('--angle', type=float, default=43)
    parser.add_argument('--distance', type=float, default=6.6)
    parser.add_argument('--height', type=float, default=1.08)
    parser.add_argument('--fov', type=float, default=26)
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:])
    start = time.monotonic()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.render.resolution_x, scene.render.resolution_y = 1440, 810
    scene.render.resolution_percentage = 100
    scene.render.fps = 30
    car = bpy.data.collections.new("BMW E46")
    scene.collection.children.link(car)
    bpy.context.view_layer.active_layer_collection = bpy.context.view_layer.layer_collection.children[car.name]
    bpy.ops.import_scene.gltf(filepath=str(args.glb.resolve()), import_pack_images=True,
                              import_shading='NORMALS', loglevel=40)
    meshes = [o for o in scene.objects if o.type == 'MESH']
    if not meshes:
        raise ValueError('No meshes in GLB')
    for obj in meshes:
        if obj.name.startswith(('Mesh', 'Object_', 'mesh_')) and obj.active_material:
            obj.name = obj.active_material.name
        obj.data.name = obj.name
    for mat in bpy.data.materials:
        finish(mat)
    lamp_inserts(meshes)
    stage = bpy.data.collections.new("Studio")
    scene.collection.children.link(stage)
    lighting(scene, stage, args.hdri)
    road(stage, args.hdri)
    camera(scene, stage, args)
    credits = bpy.data.texts.new("BMW E46 · Autori")
    credits.write("""Priekule pie stūres · BMW E46
Ricy (ngon_3d), BMW E46 MSport
https://sketchfab.com/3d-models/bmw-e46-msport-614c2f1660474178a1d4717b7492d1c7
CC BY 4.0  https://creativecommons.org/licenses/by/4.0/
Spēlei pārveidota ģeometrija, krāsojums, salona un virsbūves detaļas.
Blender materiāli aptuveni atveido spēles apgaismojumu un atspīdumus.

Asphalt 01 · Poly Haven · CC0  https://polyhaven.com/a/asphalt_01
""")
    if args.hdri:
        credits.write("Tief Etz · Adrian Kubasa · CC0  https://polyhaven.com/a/tief_etz\n")
    bpy.ops.object.select_all(action='DESELECT')
    body = next((o for o in meshes if o.name.startswith('body paint')), meshes[0])
    body.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(args.blend.resolve()), compress=True)
    print(f'{len(meshes)} meshes, {time.monotonic()-start:.1f} s')
    if resource:
        rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / (1024**2 if sys.platform == 'darwin' else 1024)
        print(f'peak RSS {rss:.0f} MiB')


if __name__ == '__main__':
    main()
