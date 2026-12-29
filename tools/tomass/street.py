"""Animate the locked-off street extras and practical lights of the Priekule set."""
import bpy as b
from mathutils import Vector as V, Quaternion as Q

def reactions(scene):
    scene.frame_set(255)
    target=V((2.35,1,2.4))
    crowd=[o for o in scene.objects['Centre'].children_recursive
           if o.type=='MESH' and o.name.startswith('Stage ')]
    def centre(o):
        return o.matrix_world @ (sum(map(V,o.bound_box),V())/8)
    faces=sorted((o for o in crowd if 'seja' in o.name),key=lambda ob:ob.name)
    up=V((0,1,0))
    for o in crowd:
        origin=centre(o)
        i=min(range(len(faces)),key=lambda i:(centre(faces[i])-origin).length)
        face=centre(faces[i])
        if (face-origin).length>1.3:continue
        axis=(target-face).cross(up).normalized()
        pivot=face-up*.70
        turn=Q(axis,.172)
        # One deformation field per actor. Match the phone and head to the torso.
        if o.data.users>1:o.data=o.data.copy()
        o.shape_key_add(name='Basis')
        recoil=o.shape_key_add(name='Skatiens augšup')
        recoil.slider_min=-1
        inv=o.matrix_world.inverted()
        for v in recoil.data:
            p=o.matrix_world@v.co
            t=min(1.,max(0.,(p.y-pivot.y+.31)/.64))
            v.co=inv@p.lerp(pivot+turn@(p-pivot),t*t*(3.-2*t))
        delay=i%5
        for f,value in [(155,.64),(218+delay,.94),(242+delay,.0),(248+delay,-.29),
                        (252+delay,.32),(261+delay,-.21),(279+delay,.03),(312,-.11)]:
            recoil.value=value*(.70+.08*(i%4))
            recoil.keyframe_insert('value',frame=f)
    # Pick red lenses on the rear of the actual game car, excluding paint and reflectors.
    # Export numbering changes when the cabin is hidden. Test all painted Getz parts.
    for o in scene.objects['Centre'].children_recursive:
        if o.type!='MESH' or not o.name.startswith('GetzBody ') or not o.data.color_attributes:
            continue
        obj=o.data
        mask=obj.color_attributes.new(name='Stops',type='BYTE_COLOR',domain='CORNER')
        col=obj.color_attributes[0]
        has_lens=False
        for j,loop in enumerate(obj.loops):
            mask.data[j].color=(0,0,0,1)
            p=o.matrix_world@obj.vertices[loop.vertex_index].co
            if p.z<1.55 or not .55<p.y<1.04 or abs(p.x)<.50:continue
            r,g,blue,_=col.data[j].color
            if r>.14 and max(g,blue)<.065:
                mask.data[j].color=(1,.006,.001,1)
                has_lens=True
        if not has_lens:
            obj.color_attributes.remove(mask)
            continue
        m=o.active_material.copy()
        o.data.materials[0]=m
        t=m.node_tree
        src=t.nodes.new('ShaderNodeVertexColor')
        src.layer_name='Stops'
        bsdf=t.nodes['Principled BSDF']
        t.links.new(src.outputs['Color'],bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value=.71
    def practical(name,where,color,size,intensity):
        lamp=b.data.lights.new(name,'POINT')
        lamp.color=color
        lamp.shadow_soft_size=size
        ob=b.data.objects.new(name,lamp)
        ob.location=where
        scene.collection.objects.link(ob)
        for f,power in intensity:
            lamp.energy=power
            lamp.keyframe_insert('energy',frame=f)
    for sign in (-1,1):
        practical('Getz • gabarīti',(.62*sign,.74,1.91),(1,.013,.003),.14,[(1,0),(154,0),(155,3.8)])
    # A phone camera fires as he touches down.
    practical('Zibspuldze',(-5.72,1.34,2.24),(.64,.83,1),.072,
              [(1,0),(250,0),(251,21),(252,0)])
    practical('Veikala gaisma',(-4.75,2.36,-4.32),(1,.42,.133),.72,[(1,0),(154,0),(155,101)])
