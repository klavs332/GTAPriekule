"""Check the packed character, drivers and motion after reopening the project."""
import bpy
import numpy as np

scene = bpy.context.scene
rig = scene.objects['tomass']
assert scene.get('tomass_portrait') and len(scene.timeline_markers) == 12
assert scene.sequence_editor.strips[0].sound.packed_file
assert scene.render.fps == 24 and scene.frame_end == 312
assert (scene.render.resolution_x, scene.render.resolution_y) == (1920,1080)


def actor_material(name):
    return next(o for o in rig.children if o.active_material and o.active_material.name == name)


def positions(block):
    a = np.empty((len(block.data),3),'f')
    block.data.foreach_get('co',a.ravel())
    return a


def delta(blocks):
    base = positions(blocks[0])
    return np.array([positions(k)-base for k in blocks[1:]])


def offsets(blocks, changes):
    return np.einsum('i,ijk->jk', np.array([k.value for k in blocks[1:]]), changes)


skin = actor_material('tomass skin')
coat = actor_material('tomass clothes')
face_keys = skin.data.shape_keys.key_blocks
coat_keys = list(coat.data.shape_keys.key_blocks)
suit = [coat_keys[0]] + coat_keys[-7:]
assert suit[-1].name == 'Cloth • wake'
suit_changes = delta(suit)
for name in ('Sakniebtas lūpas', 'Elpa • nāsis un vaigi', 'Smaids • kreisajā kadra pusē'):
    move = positions(face_keys[name])-positions(face_keys[0])
    assert np.count_nonzero(np.linalg.norm(move,axis=1) > .00025) > 15, name
fibres = [o for o in rig.children if o.type == 'CURVES']
assert len(fibres)==2
for o in fibres:
    info = next(n for n in o.modifiers[-1].node_group.nodes if n.type == 'OBJECT_INFO')
    controls = info.inputs['Object'].default_value
    count = len(controls.data.vertices)-len(controls.data.edges)
    print(o.name,count,'fibres')
    assert count>5000 and not o.hide_render and controls.hide_render
    if 'bārda' in controls.name:
        beard = controls.data.shape_keys
    else:
        crown = list(controls.data.shape_keys.key_blocks)
assert all(f.driver.is_valid for f in beard.animation_data.drivers)
wind = delta(crown)
assert np.abs(wind[:,::9]).max()<1.e-6, 'Detached hair roots'
cloth_travel = []
hair_travel = []
values = []
# The forward face of each vertical shoulder strap is negative local Y.
straps = [o for o in rig.children if o.parent_bone=='Spine2' and abs(o.location.z-.168)<.0005]
assert len(straps)==2
parts = np.empty(len(coat.data.vertices),'f')
coat.data.attributes['Suit pattern'].data.foreach_get('value',parts)
jacket = np.rint(parts)==2
coords = np.empty((len(parts),3),'f')
for f in (1,44,53,63,76,92,131,149,154,155,177,232,248,255,269,290,306,312):
    scene.frame_set(f)
    for k in list(beard.key_blocks)[1:]:
        assert abs(k.value-face_keys[k.name].value)<1.e-4, (f,k.name)
    movement = offsets(suit, suit_changes)
    cloth_travel.append(np.max(np.linalg.norm(movement,axis=1))*1000)
    hair_travel.append(np.max(np.linalg.norm(offsets(crown,wind),axis=1))*1000)
    values.append([k.value for k in suit[1:]])
    garment = coat.evaluated_get(bpy.context.evaluated_depsgraph_get())
    garment.data.vertices.foreach_get('co',coords.ravel())
    for strap in straps:
        t = np.array(strap.matrix_world.inverted() @ garment.matrix_world)
        x,y,z = (coords[jacket]@t[:3,:3].T+t[:3,3]).T
        w,h,l = np.array(strap.bound_box).max(0)
        under = (abs(x)<w-.003)&(abs(z)<l-.004)
        assert not np.any(under & (y < -h-.0005)), ('Jacket outside harness',f,strap.name)
assert (np.ptp(values,axis=0)>.05).all()
assert 10 < max(cloth_travel) < 150
assert 2 < max(hair_travel) < 25
print('Dynamic offsets in sampled frames, mm',round(max(cloth_travel),2),round(max(hair_travel),2))
print('Portrait OK')
