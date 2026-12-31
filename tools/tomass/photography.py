"""Light the air-to-street edit in linear colour, with Y vertical."""
from pathlib import Path
import math
import bpy as b
from mathutils import Vector

def bitmap(nodes,path,raw=False):
    item=nodes.new('ShaderNodeTexImage')
    item.image=b.data.images.load(str(path.resolve()),check_existing=True)
    if raw:item.image.colorspace_settings.name='Non-Color'
    return item

def surface(m,d):
    if not m.use_nodes:return
    tree=m.node_tree
    nn=tree.nodes
    wire=tree.links.new
    p=nn.get('Principled BSDF')
    if not p:return
    def noise(scale,space):
        tex=nn.new('ShaderNodeTexNoise')
        tex.inputs['Scale'].default_value=scale
        tex.inputs['Detail'].default_value=3
        wire(nn.new('ShaderNodeTexCoord').outputs[space],tex.inputs[0])
        return tex.outputs[0]
    def bump(src,dist,strength):
        n=nn.new('ShaderNodeBump')
        n.inputs['Distance'].default_value=dist
        n.inputs['Strength'].default_value=strength
        wire(src,n.inputs['Height'])
        prev=p.inputs['Normal'].links
        if prev:wire(prev[0].from_socket,n.inputs['Normal'])
        wire(n.outputs['Normal'],p.inputs['Normal'])
    def tint(src,weight):
        value=p.inputs['Base Color']
        mix=nn.new('ShaderNodeMixRGB')
        mix.blend_type='MULTIPLY'
        mix.inputs[0].default_value=weight
        if value.links:wire(value.links[0].from_socket,mix.inputs[1])
        else:mix.inputs[1].default_value=value.default_value
        wire(src,mix.inputs[2])
        wire(mix.outputs[0],value)
    if m.name.startswith('tomass skin'):
        skin=bitmap(nn,d/'skin-detail.png',True)
        channels=nn.new('ShaderNodeSeparateColor')
        wire(skin.outputs[0],channels.inputs[0])
        bump(channels.outputs[0],.00057,.52)
        p.inputs['Roughness'].default_value=.445
        p.inputs['Subsurface Weight'].default_value=.22
        p.inputs['Subsurface Scale'].default_value=.003
        p.inputs['Subsurface Radius'].default_value=(1,.38,.18)
        p.inputs['Coat Weight'].default_value=.05
        p.inputs['Coat Roughness'].default_value=.39
    elif m.name.startswith('tomass clothes'):
        tex=bitmap(nn,d/'suit-detail.png',True)
        normal=nn.new('ShaderNodeNormalMap')
        normal.inputs['Strength'].default_value=.85
        wire(tex.outputs[0],normal.inputs['Color'])
        wire(normal.outputs[0],p.inputs['Normal'])
        bump(noise(1060,'Object'),.00028,.45)
        p.inputs['Sheen Weight'].default_value=.23
        p.inputs['Roughness'].default_value=.74
    elif m.name.startswith(('Neilons','NFS Priekule')):
        bump(noise(450,'Object'),.00022,.44)
        p.inputs['Sheen Weight'].default_value=.14
    elif m.name.startswith('Priekule zeme'):
        # Ground positions in the GLB have X and -Y along the road plane.
        tex=bitmap(nn,Path('data/materials/asphalt_01.jpg'))
        coord=nn.new('ShaderNodeTexCoord')
        v=nn.new('ShaderNodeVectorMath')
        v.operation='SCALE'
        v.inputs['Scale'].default_value=.35
        wire(coord.outputs['Object'],v.inputs[0])
        wire(v.outputs[0],tex.inputs[0])
        tint(tex.outputs[0],.62)
        bump(tex.outputs[0],.025,.87)
        bump(noise(192,'Object'),.0042,.87)
        patches=nn.new('ShaderNodeValToRGB')
        patches.color_ramp.elements[0].position=.39
        patches.color_ramp.elements[0].color=(.055,.055,.055,1)
        patches.color_ramp.elements[1].position=.58
        patches.color_ramp.elements[1].color=(.78,.78,.78,1)
        wire(noise(1.27,'Object'),patches.inputs[0])
        wire(patches.outputs[0],p.inputs['Coat Roughness'])
        p.inputs['Roughness'].default_value=.54
        p.inputs['Coat Weight'].default_value=.61
    elif m.name.startswith('GetzBody'):
        p.inputs['Coat Weight'].default_value=.91
        p.inputs['Coat Roughness'].default_value=.11
        p.inputs['Roughness'].default_value=.255
    elif m.name.startswith('Priekule ffffff'):
        tint(noise(4.5,'Object'),.37)
        bump(noise(19,'Object'),.008,.29)
    elif m.name.startswith('tomass hair'):
        p.inputs['Roughness'].default_value=.45
        p.inputs['Sheen Weight'].default_value=.235
    elif m.name.startswith('tomass shoes'):
        p.inputs['Coat Weight'].default_value=.4

def light_set(scene,d,plane,cam,fill,sun):
    scene.view_settings.exposure=-.38
    scene.view_settings.look='AgX - Medium High Contrast'
    # Low sunset HDRI. Clamp the disc only on indirect rays and light the actors with an explicit sun.
    tree=scene.world.node_tree
    tree.nodes.clear()
    nn=tree.nodes
    wire=tree.links.new
    coord=nn.new('ShaderNodeTexCoord')
    rotate=nn.new('ShaderNodeVectorRotate')
    rotate.rotation_type='X_AXIS'
    rotate.inputs['Angle'].default_value=math.pi/2
    wire(coord.outputs['Generated'],rotate.inputs['Vector'])
    turn=nn.new('ShaderNodeVectorRotate')
    turn.rotation_type='Z_AXIS'
    for frame,angle in [(1,.22),(154,.22),(155,-2.61),(312,-2.61)]:
        turn.inputs['Angle'].default_value=angle
        turn.inputs['Angle'].keyframe_insert('default_value',frame=frame)
    wire(rotate.outputs[0],turn.inputs['Vector'])
    photo=nn.new('ShaderNodeTexEnvironment')
    photo.image=b.data.images.load(str(d/'qwantani_sunset_puresky_4k.hdr'))
    wire(turn.outputs[0],photo.inputs['Vector'])
    # Atmospheric sunset in reflections, camera and the diffuse hemisphere.
    lp=nn.new('ShaderNodeLightPath')
    clamp=nn.new('ShaderNodeVectorMath')
    clamp.operation='MINIMUM'
    clamp.inputs[1].default_value=(2.65,2.4,2.36)
    wire(photo.outputs[0],clamp.inputs[0])
    mix=nn.new('ShaderNodeMixRGB')
    wire(lp.outputs['Is Camera Ray'],mix.inputs[0])
    wire(clamp.outputs[0],mix.inputs[1])
    wire(photo.outputs[0],mix.inputs[2])
    sky=nn.new('ShaderNodeBackground')
    sky.inputs[1].default_value=.34
    wire(mix.outputs[0],sky.inputs[0])
    wire(sky.outputs[0],nn.new('ShaderNodeOutputWorld').inputs['Surface'])
    scene.world.cycles.sampling_method='MANUAL'
    scene.world.cycles.sample_map_resolution=512
    for frame in (1,154,155,312):
        direction=(-.65,-.31,-.76) if frame<155 else (.95,-.236,.31)
        sun.rotation_euler=Vector(direction).to_track_quat('-Z','Y').to_euler()
        sun.keyframe_insert('rotation_euler',frame=frame)
    sun.data.energy=6.75
    sun.data.angle=.045
    sun.data.color=(1,.515,.213)
    fill.data.size=2.1
    fill.data.energy=76
    fill.data.color=(.92,.94,1)
    # Grazing kicker to reveal the weave, outline the shoulders and lift moving hair.
    lamp=b.data.lights.new('Kontūra • saule','AREA')
    lamp.shape='RECTANGLE'
    lamp.size=1.5
    lamp.size_y=.54
    lamp.color=(1,.47,.19)
    rim=b.data.objects.new('Kontūra • saule',lamp)
    scene.collection.objects.link(rim)
    hero=scene.objects['Tomass • trajektorija']
    for f in range(1,313):
        scene.frame_set(f)
        where=hero.location.copy()
        toward=(cam.location-where).normalized()
        across=Vector((0,1,0)).cross(toward).normalized()
        rim.location=where-toward*1.35+across*1.13+Vector((0,1.35,0))
        rim.rotation_euler=(where-rim.location).to_track_quat('-Z','Y').to_euler()
        for attr in ['location','rotation_euler']:rim.keyframe_insert(attr,frame=f)
    for f,e in [(1,0),(41,0),(44,61),(77,73),(96,36),(112,69),(148,91),(155,0),(232,0),(242,106),(270,162),(312,113)]:
        lamp.energy=e
        lamp.keyframe_insert('energy',frame=f)
    for m in b.data.materials:surface(m,d)
    for o in plane.children_recursive:
        if o.name.startswith('Korpuss'):
            p=o.active_material.node_tree.nodes['Principled BSDF']
            p.inputs['Coat Weight'].default_value=.54
            p.inputs['Coat Roughness'].default_value=.21
    cam.data.dof.aperture_ratio=1.42
    cam.data.dof.aperture_blades=9
    scene.frame_set(53)