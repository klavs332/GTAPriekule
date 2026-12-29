"""Editable two-shot actor test. Nothing in this stage depends on the jump."""
import sys
from pathlib import Path
import bpy as b
from mathutils import Vector, Quaternion

library, output = (Path(arg).resolve() for arg in sys.argv[sys.argv.index('--')+1:])
if output.exists():
    raise FileExistsError(output)
b.ops.wm.read_factory_settings(use_empty=True)
s = b.context.scene
with b.data.libraries.load(str(library), link=False) as (src, dst):
    dst.collections = ['Tomass']
actor = dst.collections[0]
s.collection.children.link(actor)
rig = actor.objects['tomass']
assert not rig.parent and not rig.animation_data and 'ReleaseRing' not in actor.objects
assert len([o for o in actor.objects if o.type == 'CURVES']) == 2
assert not any(i.source == 'FILE' and not i.packed_file for i in b.data.images)
s.name = 'Vakars garāžā'
s.render.fps = 24
s.frame_start, s.frame_end = 1, 48
s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = 1920,1080,100
s.render.engine = 'CYCLES'
s.render.use_motion_blur = True
s.render.motion_blur_shutter = .31
s.cycles.max_bounces = 4
s.cycles.use_denoising = True
s.cycles.samples = 64
s.cycles.device = 'GPU'
s.view_settings.view_transform = 'AgX'
s.view_settings.look = 'AgX - Medium High Contrast'
s.world = b.data.worlds.new('Krēsla')
s.world.color = (.058,.084,.162)
stage = b.data.collections.new('Garāža')
s.collection.children.link(stage)

def place(name, data, pos):
    obj = b.data.objects.new(name, data)
    stage.objects.link(obj)
    obj.location = pos
    return obj

def aim(obj, point):
    obj.rotation_euler = (Vector(point)-obj.location).to_track_quat('-Z','Y').to_euler()

def lamp(name, pos, color, watts, w, h):
    src = b.data.lights.new(name,'AREA')
    src.shape,src.size,src.size_y = 'RECTANGLE', w,h
    src.color,src.energy = color,watts
    light = place(name,src,pos)
    aim(light,(0,0,1.49))
    if name in ('Logs','Atspīdums'):
        light.visible_glossy = False

lamp('Logs',(-1.36,-1.26,2.38),(1,.64,.41),72,1.55,1.15)
lamp('Kontūra',(.70,.72,2.07),(.42,.70,1),40,.28,1.38)
lamp('Atspīdums',(1.4,-1.7,1.40),(.65,.78,1),21,2.4,1.4)
lamp('Silta mala',(-1.25,1.54,1.65),(1,.25,.061),76,.2,1.2)

def finish(name, rgb, glow=0):
    m = b.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (*rgb,1)
    p.inputs['Metallic'].default_value = .43
    p.inputs['Roughness'].default_value = .34
    p.inputs['Emission Color'].default_value = (*rgb,1)
    p.inputs['Emission Strength'].default_value = glow
    return m

metal = finish('Tērauds',(.053,.081,.099))
dark = finish('Margas',(.014,.019,.027))
amber = finish('Dzintars',(1,.23,.041),7)
cyan = finish('Dienasgaisma',(.41,.78,1),4)

def panel(name, pos, size, material):
    b.ops.mesh.primitive_cube_add(size=1, location=pos)
    obj = b.context.object
    for collection in list(obj.users_collection):
        collection.objects.unlink(obj)
    stage.objects.link(obj)
    obj.name = name
    for v in obj.data.vertices:
        v.co = [a*k for a,k in zip(v.co,size)]
    obj.data.materials.append(material)
    mod = obj.modifiers.new('Mala','BEVEL')
    mod.width = .007
    mod.segments = 2
    return obj

panel('Grīda',(0,0,-.061),(20,20,.12),dark)
panel('Vārti',(0,2.4,1.76),(11,.14,4.4),metal)
for i in range(24):
    panel('Žalūzija',(0,2.294,i*.162),(10,.081,.148),metal).rotation_euler.x = -.105
for x in (-2.4,-1.03,1.43,2.4):
    panel('Balsts',(x,2.15,1.8),(.11,.18,4),dark)
    panel('Gaisma',(x,2.04,1.57),(.029,.032,1.6),amber if x<0 else cyan)
for i in range(3):
    panel('Atstarotājs',(-.77+i*.122,2.189,1.58),(.063,.039,.172),amber).rotation_euler.y = .32
panel('Sliede',(0,2.225,1.25),(8,.18,.045),dark)

def camera(name, first, last, start, end, focus, lens):
    cam = place(name,b.data.cameras.new(name),start)
    cam.data.lens = lens
    cam.data.dof.use_dof = True
    cam.data.dof.aperture_fstop = 2.8
    for f,pos in ((first,start),(last,end)):
        cam.location = pos
        aim(cam,focus)
        cam.data.dof.focus_distance = (cam.location-Vector((0,-.125,1.59))).length
        cam.data.dof.keyframe_insert('focus_distance',frame=f)
        cam.keyframe_insert('location',frame=f)
        cam.keyframe_insert('rotation_euler',frame=f)
    s.timeline_markers.new(name,frame=first).camera = cam
    return cam

s.camera = camera('Pusplāns',1,21,(-.85,-1.86,1.42),(-.49,-1.78,1.49),(.06,0,1.437),49)
camera('Tuvplāns',22,48,(.25,-1.23,1.60),(.114,-1.13,1.54),(-.023,-.095,1.588),59)

head = rig.pose.bones['Head']
chest = rig.pose.bones['Spine2']
rest = chest.rotation_quaternion.copy()
skin = next(o for o in rig.children if o.active_material and o.active_material.name=='tomass skin')
keys = skin.data.shape_keys.key_blocks
for f,turn,tilt,breath,smile in [(1,.54,.152,0,0),(11,.47,.18,.45,0),
        (18,.27,.097,.91,.01),(24,.09,.032,1,.05),(30,.131,-.016,.86,.12),
        (39,.075,-.04,.42,.86),(48,.112,-.012,.11,.73)]:
    head.rotation_quaternion = Quaternion((0,1,0),turn) @ Quaternion((1,0,0),tilt)
    head.keyframe_insert('rotation_quaternion', frame=f)
    chest.rotation_quaternion = rest @ Quaternion((1,0,0),-.023*breath)
    chest.keyframe_insert('rotation_quaternion', frame=f)
    for k,value in [('7',.36*smile),('13',.16+.1*smile),
                    ('Smaids • kreisajā kadra pusē',smile),('Elpa • nāsis un vaigi',breath)]:
        keys[k].value = value
        keys[k].keyframe_insert('value',frame=f)
s.frame_set(1)
b.ops.object.select_all(action='DESELECT')
b.context.view_layer.objects.active = rig
rig.select_set(True)
for screen in b.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            area.spaces.active.region_3d.view_perspective='CAMERA'
            area.spaces.active.overlay.show_overlays=False
output.parent.mkdir(parents=True,exist_ok=True)
b.ops.wm.save_as_mainfile(filepath=str(output), compress=False)
