"""Prepare an independent Blender project from the packed Tomass edit."""
from pathlib import Path
import os, runpy
import bpy as b

scene = b.context.scene
folder = Path(os.environ.get('TOMASS_DIR', '.work/t3')).resolve()
folder.mkdir(exist_ok=True, parents=True)
profile = os.environ.get('PROFILE', 'final')
destination = folder / ('Tomass-' + profile + '.blend')
if destination == Path(b.data.filepath).resolve():
    raise ValueError('Choose a different destination to preserve the input')
if 'tomass_optimized' in scene:
    raise ValueError('Use the original packed edit as input')
assert scene.frame_end == 312 and scene.render.fps == 24
assert scene.objects.get('Spārns') and scene.objects.get('Centre')
assert scene.sequence_editor and scene.sequence_editor.strips[0].sound.packed_file

# Before the cut to the town the cloud deck separates both sets. Hide individual
# renderable children, since setting hide_render on an Empty does not hide them.
def reveal(obj, frame):
    if obj.hide_render:
        return
    if obj.animation_data and obj.animation_data.action:
        if any(fc.data_path == 'hide_render' for fc in obj.animation_data.action.fcurves):
            raise ValueError('Existing visibility keys: ' + obj.name)
    for f, state in ((1, True), (frame, False)):
        obj.hide_render = state
        obj.keyframe_insert('hide_render', frame=f)
    for fc in obj.animation_data.action.fcurves:
        if fc.data_path == 'hide_render':
            for key in fc.keyframe_points:
                key.interpolation = 'CONSTANT'

for o in scene.objects['Centre'].children_recursive:
    if o.type == 'MESH':
        reveal(o, 155)
for o in scene.objects:
    if o.name.split('.')[0] == 'Putekļi':
        reveal(o, 155)

# This backdrop never lights the scene. Avoid adding its 259 200 triangles
# to the mesh-light sampling distribution.
cloud = scene.objects['Mākoņu grēda']
assert not any((cloud.visible_diffuse, cloud.visible_glossy, cloud.visible_shadow))
cloud.active_material.cycles.emission_sampling = 'NONE'
scene['tomass_optimized'] = True
runpy.run_path(str(Path(__file__).with_name('profiles.py')))['configure'](scene, profile)
scene.render.filepath = '//'+profile+'/'
scene.frame_set(196)
b.ops.wm.save_as_mainfile(filepath=str(destination), compress=False)
