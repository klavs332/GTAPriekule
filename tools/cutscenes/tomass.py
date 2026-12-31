"""Extract a neutral, editable character from the local Tomass 5 project."""
import sys
from pathlib import Path
import bpy
from mathutils import Matrix

path = Path(sys.argv[sys.argv.index('--')+1]).resolve()
if path.exists():
    raise FileExistsError(path)
scene = bpy.context.scene
if not scene.get('tomass_portrait'):
    raise ValueError('Nepieciešams Tomass 5 projekts')
scene.frame_set(312)
rig = scene.objects['tomass']
actor = bpy.data.collections.new('Tomass')
actor.asset_mark()
# Preserve the standing pose, but remove every action from the jump.
rig.parent = None
rig.matrix_world = Matrix.Identity(4)
for obj in [rig, *rig.children_recursive]:
    if obj.parent_bone == 'Spine2':
        continue
    if obj.animation_data:
        obj.animation_data_clear()
    if obj.type == 'MESH':
        if obj.active_material and obj.active_material.name == 'tomass clothes':
            for mod in list(obj.modifiers):
                if mod.type == 'NODES' and mod.name.startswith('Piespiest'):
                    obj.modifiers.remove(mod)
        keys = obj.data.shape_keys
        if keys:
            if keys.animation_data:
                keys.animation_data.action = None  # keep beard drivers
                for track in list(keys.animation_data.nla_tracks):
                    keys.animation_data.nla_tracks.remove(track)
            for key in list(keys.key_blocks)[1:]:
                if key.name == 'Wool • drape' or key.name.startswith('Flex •'):
                    continue
                key.value = 0.
    actor.objects.link(obj)
actor['modelis'] = 'Tomass 5'
path.parent.mkdir(parents=True, exist_ok=True)
# Save an ordinary .blend so the library can also be opened on its own.
studio = bpy.data.scenes.new('Aktieris')
studio.collection.children.link(actor)
bpy.context.window.scene = studio
for old in list(bpy.data.scenes):
    if old != studio:
        bpy.data.scenes.remove(old)
for obj in list(bpy.data.objects):
    if obj.name not in actor.objects:
        bpy.data.objects.remove(obj, do_unlink=True)
for old in list(bpy.data.collections):
    if old != actor:
        bpy.data.collections.remove(old)
for action in list(bpy.data.actions):
    bpy.data.actions.remove(action)
for data in (bpy.data.images, bpy.data.materials, bpy.data.worlds, bpy.data.sounds):
    for item in data:
        item.use_fake_user = False
bpy.data.orphans_purge(do_recursive=True)
studio.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=False)
print('Aktieris', path, len(actor.objects))
