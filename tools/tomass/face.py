"""Close-up sculpt, acting and skin shading in Tomass's head space (millimetres)."""
import bpy
import numpy as np


def points(block):
    a=np.empty((len(block.data),3),'f')
    block.data.foreach_get('co',a.ravel())
    return a

def paint(skin, cheeks, lips, flushed, jaw):
    # A stable tint in rest coordinates. Leave the hands and neck alone.
    color=skin.data.color_attributes.new(name='Asinsrite',type='FLOAT_COLOR',domain='POINT')
    tone=np.ones((len(lips),4),'f')
    tone[:,0]+=.09*flushed+.055*cheeks
    tone[:,1]-=.17*flushed+.12*cheeks+.25*lips
    tone[:,2]-=.12*flushed+.05*cheeks+.085*lips
    tone[:,:3]-=jaw[:,None]*np.array([.16,.11,.08])
    color.data.foreach_set('color',tone.ravel())
    tree=skin.active_material.node_tree
    add=tree.nodes.new
    link=tree.links.new
    p=tree.nodes['Principled BSDF']
    base=p.inputs['Base Color']
    tex=add('ShaderNodeVertexColor')
    tex.layer_name=color.name
    shade=add('ShaderNodeMixRGB')
    shade.blend_type='MULTIPLY'
    shade.inputs[0].default_value=1
    link(base.links[0].from_socket,shade.inputs[1])
    link(tex.outputs[0],shade.inputs[2])
    link(shade.outputs[0],base)
    # Freckle size and pores stay anchored through the UVs during a smile.
    uv=add('ShaderNodeTexCoord').outputs['UV']
    def field(scale,detail):
        n=add('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value=scale
        n.inputs['Detail'].default_value=detail
        link(uv,n.inputs[0])
        return n.outputs[0]
    def remap(a,b,x,y,value):
        n=add('ShaderNodeMapRange')
        for k,v in enumerate((a,b,x,y),1):n.inputs[k].default_value=v
        link(value,n.inputs[0])
        return n.outputs[0]
    flecks=add('ShaderNodeMixRGB')
    flecks.blend_type='MULTIPLY'
    flecks.inputs[2].default_value=(.54,.328,.221,1)
    link(remap(.655,.82,0,.68,field(255,1.5)),flecks.inputs[0])
    link(shade.outputs[0],flecks.inputs[1])
    link(flecks.outputs[0],base)
    link(remap(.27,.75,.32,.54,field(35,3.8)),p.inputs['Roughness'])
    pores=add('ShaderNodeBump')
    pores.inputs['Strength'].default_value=.49
    pores.inputs['Distance'].default_value=.00023
    link(field(1130,2.0),pores.inputs['Height'])
    link(p.inputs['Normal'].links[0].from_socket,pores.inputs['Normal'])
    link(pores.outputs[0],p.inputs['Normal'])
    p.inputs['Subsurface Weight'].default_value=.32
    p.inputs['Subsurface Scale'].default_value=.0046
    p.inputs['Coat Weight'].default_value=.09

def sculpt(scene,skin):
    rig=skin.parent
    basis=skin.data.shape_keys.key_blocks[0]
    mat=np.array(rig.data.bones['Head'].matrix_local)
    R=mat[:3,:3]
    x,y,z=((points(basis)-mat[:3,3])@R*1000).T
    # Positive x is the character's left. Soft masks exclude the back of the head.
    a=np.abs(x)
    front=np.clip((z-60)/47,0,1)*np.clip((85-a)/14,0,1)
    def g(h,v,w,t):
        return front*np.exp(-((a-h)/w)**2-((y-v)/t)**2)
    cheek=g(42,65,21,18)
    hollow=g(49,31,16,19)
    lip=g(0,22,25,6.6)
    chin=g(0,-10,25,15)
    jaw=g(40,1,18,18)
    brow=g(33,109,20,9)
    nose=g(0,54,11,8)
    wing=g(13,49,6,6)
    # A firmer angle at the mandible, a distinct zygomatic arch, less pinched lips.
    dx=np.tanh(x/9)*(3.1*jaw-1.6*hollow+1.25*cheek+1.18*wing+.75*lip)
    dx+=.94*g(0,58,14,24)-.55*chin
    dy=-1.42*chin+.61*cheek+.86*brow*np.tanh(x/22)-.5*wing
    dz=2.36*cheek-1.85*hollow+2.55*chin+1.16*brow+1.1*lip-.92*nose+1.22*wing
    dz+=.9*g(0,16,20,3.6)-.9*g(0,6,19,4.7)-.95*g(20+.48*(44-y),34,4,12)
    delta=np.stack([dx,dy,dz],axis=1)@R.T*.001
    for key in skin.data.shape_keys.key_blocks:
        key.data.foreach_set('co',(points(key)+delta).astype('f').ravel())
    skin.data.vertices.foreach_set('co',points(basis).ravel())
    skin.data.update()
    # Relaxed inhale at the door, lip compression before exit, uneven recovery smile.
    def beat(name,xyz,timeline):
        k=skin.shape_key_add(name=name,from_mix=False)
        disp=np.column_stack(xyz)@R.T*.001
        k.data.foreach_set('co',(points(basis)+disp).astype('f').ravel())
        for frame,value in timeline:
            k.value=value
            k.keyframe_insert('value',frame=frame)
        print(name,'peak (mm)',np.linalg.norm(disp,axis=1).max()*1000)
    corner=g(26,23,11,9)
    lift=(.24+.76*(x<0))*(corner+.46*g(31,40,16,17))
    beat('Smaids • kreisajā kadra pusē',(-1.3*lift,3.9*lift,-1.2*lift+1.6*cheek*lift),
         [(1,0),(44,.04),(53,.04),(62,.57),(71,.11),(83,0),(245,0),(273,.12),(285,.06),(299,.33),(306,.84),(312,.73)])
    pressure=g(0,23,30,8)
    beat('Sakniebtas lūpas',(-.75*pressure*np.tanh(x/10),-1.06*pressure*np.tanh((y-23)/2),1.22*pressure+.87*hollow),
         [(1,0),(42,.12),(51,.63),(59,.03),(70,.26),(84,0),(110,.04),(135,.32),(148,.11),(173,0),(212,.21),(242,.03),(251,0),(272,.06),(283,.58),(298,0),(312,0)])
    beat('Elpa • nāsis un vaigi',(1.72*wing*np.tanh(x/4),.84*wing+.39*cheek,.77*wing-1.77*hollow),
         [(1,.09),(44,.16),(50,.69),(55,.82),(64,.05),(82,.18),(119,.64),(139,.71),(159,.12),(178,1),(190,.33),(239,.08),(253,.94),(267,.31),(277,.72),(289,.1),(296,.46),(306,.09),(312,.14)])
    # Move the existing bridge and lenses a few millimetres clear of the nose.
    scene.objects['Atspīdums'].visible_glossy=False
    scene.objects['Kontūra • saule'].visible_glossy=False
    for o in rig.children:
        if o.parent_bone!='Head' or not o.active_material or o.location.z<.05:continue
        o.location.z+=.0065
        if abs(o.location.x)<.001:
            o.scale.x=.74 if o.location.y>.07 else .69
            o.location.z-=.00135
        if .025<abs(o.location.x)<.05 and o.scale.x>1:
            metal=o.active_material.node_tree.nodes['Principled BSDF']
            metal.inputs['Base Color'].default_value=(.165,.128,.081,1)
            metal.inputs['Metallic'].default_value=.92
            metal.inputs['Roughness'].default_value=.235
        if .025<o.scale.x<.04:
            lens=o.active_material.node_tree.nodes['Principled BSDF']
            lens.inputs['Base Color'].default_value=(.092,.083,.073,1)
            lens.inputs['Roughness'].default_value=.091
            lens.inputs['Coat Weight'].default_value=.28
    paint(skin,cheek,lip,np.minimum(1,.79*wing+.77*nose+.64*chin+.18*brow+.3*lip),np.minimum(1,jaw+hollow*.46))
    # Smooth the low-poly silhouette after armature deformation, keeping morph indices intact.
    sub=skin.modifiers.new('Portrets • gluda virsma','SUBSURF')
    sub.levels=1
    sub.render_levels=2
    sub.use_custom_normals=False
    for p in skin.data.polygons:p.use_smooth=True
    return mat
