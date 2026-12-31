"""Grow combed, tapered Cycles strands from Tomass's rest-pose triangles."""
import bpy as b
from math import sin,cos,pi,exp,sqrt
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform
from random import Random
import numpy as np

def hair_material(name,color):
    m=b.data.materials.new(name)
    m.use_nodes=True
    t=m.node_tree
    hair=t.nodes.new('ShaderNodeBsdfHairPrincipled')
    hair.parametrization='COLOR'
    info=t.nodes.new('ShaderNodeHairInfo')
    tone=t.nodes.new('ShaderNodeValToRGB')
    for el,amount in zip(tone.color_ramp.elements,(.32,2.1)):
        el.color=(*(amount*c for c in color),1)
    t.links.new(info.outputs['Random'],tone.inputs[0])
    t.links.new(tone.outputs[0],hair.inputs['Color'])
    hair.inputs['Roughness'].default_value=.38
    hair.inputs['Random Roughness'].default_value=.21
    t.links.new(hair.outputs[0],t.nodes['Material Output'].inputs[0])
    return m

def strands(obj,material):
    # The render object must be CURVES in Cycles. The skinned control mesh
    # supplies the evaluated edges in the same armature coordinates.
    data=b.data.hair_curves.new(obj.name)
    hair=b.data.objects.new(obj.name+' • Cycles',data)
    b.context.scene.collection.objects.link(hair)
    hair.parent=obj.parent
    hair.matrix_parent_inverse=obj.matrix_parent_inverse.copy()
    hair.matrix_basis=obj.matrix_basis.copy()
    data.materials.append(material)
    obj.hide_render=True
    obj.hide_set(True)
    mod=hair.modifiers.new('Šķipsnas • Cycles','NODES')
    g=b.data.node_groups.new(obj.name,'GeometryNodeTree')
    mod.node_group=g
    for io in ('INPUT','OUTPUT'):
        g.interface.new_socket(name='Geometry',in_out=io,socket_type='NodeSocketGeometry')
    node=g.nodes.new
    link=g.links.new
    inp=node('GeometryNodeObjectInfo')
    inp.inputs['Object'].default_value=obj
    out=node('NodeGroupOutput')
    to_curve=node('GeometryNodeMeshToCurve')
    link(inp.outputs['Geometry'],to_curve.inputs[0])
    rad=node('GeometryNodeInputNamedAttribute')
    rad.data_type='FLOAT'
    rad.inputs['Name'].default_value='strand_radius'
    width=node('GeometryNodeSetCurveRadius')
    link(rad.outputs[0],width.inputs['Radius'])
    link(to_curve.outputs[0],width.inputs[0])
    mat=node('GeometryNodeSetMaterial')
    mat.inputs['Material'].default_value=material
    link(width.outputs[0],mat.inputs[0])
    link(mat.outputs[0],out.inputs[0])
    for i,n in enumerate((inp,to_curve,width,mat,out)):n.location=(220*i,60)
    rad.location=(210,-150)

def coords(key):
    a=np.empty((len(key.data),3),'f')
    key.data.foreach_get('co',a.ravel())
    return a

class Bundle:
    def __init__(self,n):
        self.n=n
        self.points=[]
        self.radii=[]
        self.roots=[]
        self.weights=[]
        self.drag=[]

    def add(self,points,radius,triangle=None,weights=None,drag=0):
        self.points.append(points)
        self.radii.append(radius)
        if triangle:
            self.roots.append(triangle)
            self.weights.append(weights)
        self.drag.append(drag)

    def build(self,skin,frame,name,color):
        count=len(self.points)
        print(name,count,'fibres',flush=True)
        n=self.n
        t=np.linspace(0,1,n)
        p=np.asarray(self.points)
        v=p.reshape(-1,3)*.001@frame[:3,:3].T+frame[:3,3]
        mesh=b.data.meshes.new(name)
        mesh.vertices.add(len(v))
        mesh.vertices.foreach_set('co',v.astype('f').ravel())
        pairs=np.arange(len(v)).reshape(-1,n)
        edges=np.stack((pairs[:,:-1],pairs[:,1:]),axis=-1).astype('i')
        mesh.edges.add(count*(n-1))
        mesh.edges.foreach_set('vertices',edges.ravel())
        mesh.update()
        rad=mesh.attributes.new('strand_radius','FLOAT','POINT')
        radius=np.asarray(self.radii)[:,None]*(1-.93*t**1.55)*.001
        rad.data.foreach_set('value',radius.astype('f').ravel())
        obj=b.data.objects.new(name,mesh)
        b.context.scene.collection.objects.link(obj)
        obj.parent=skin.parent
        obj.matrix_parent_inverse=skin.matrix_parent_inverse.copy()
        obj.matrix_basis=skin.matrix_basis.copy()
        obj.vertex_groups.new(name='Head').add(list(range(len(v))),1,'REPLACE')
        obj.modifiers.new('Galva','ARMATURE').object=skin.parent
        basis=obj.shape_key_add(name='Basis')
        if self.roots:
            keys=skin.data.shape_keys
            indices=np.array(self.roots)
            w=np.asarray(self.weights)
            base=coords(keys.key_blocks[0])
            # Follow the same barycentric root on the animated cheeks, chin and lips.
            for k in keys.key_blocks[1:]:
                delta=np.sum((coords(k)-base)[indices]*w[:,:,None],axis=1)
                if np.max(abs(delta))<.00012:continue
                blend=obj.shape_key_add(name=k.name,from_mix=False)
                blend.data.foreach_set('co',(v+np.repeat(delta,n,axis=0)).astype('f').ravel())
                blend.slider_min=-1
                driver=blend.driver_add('value').driver
                driver.type='AVERAGE'
                var=driver.variables.new()
                var.type='SINGLE_PROP'
                var.targets[0].id_type='KEY'
                var.targets[0].id=keys
                var.targets[0].data_path=k.path_from_id('value')
        else:
            # Tips lag behind the roots under load. Rest shape returns after the flare.
            for title,axis,beats in [
              ('Pretvējš',(.12,.52,-1.),[(1,0),(44,.32),(52,.53),(60,.42),(71,.71),(84,.48),(111,.86),(138,.97),(171,.9),(178,.31),(183,.59),(210,.21),(244,.09),(251,.64),(257,.07),(270,.16),(285,.05),(312,.12)]),
              ('Sānvējš',(.68,.27,-.23),[(1,.03),(44,.17),(49,.73),(55,.11),(62,.62),(69,.15),(85,.8),(117,.12),(130,.79),(155,.29),(170,.6),(181,.17),(231,.25),(257,.06),(276,.21),(312,.03)])]:
                key=obj.shape_key_add(name=title,from_mix=False)
                delta=np.asarray(self.drag)[:,None,None]*t[None,:,None]**1.66*np.array(axis)
                key.data.foreach_set('co',(v+delta.reshape(-1,3)*.001@frame[:3,:3].T).astype('f').ravel())
                for f,value in beats:
                    key.value=value
                    key.keyframe_insert('value',frame=f)
        strands(obj,hair_material(name,color))
        return obj

def groom(scene,skin,frame):
    rng=Random(620)
    rand=rng.random
    uniform=rng.uniform
    for o in skin.parent.children_recursive:
        if o.active_material and o.active_material.name=='tomass hair':
            o.hide_render=True
            o.hide_set(True)
    points=(coords(skin.data.shape_keys.key_blocks[0])-frame[:3,3])@frame[:3,:3]*1000
    mesh=skin.data
    fs=[tuple(t.vertices) for t in mesh.loop_triangles if points[t.vertices[0],1]>-48 and abs(points[t.vertices[0],0])<100]
    vs=list(map(V,points))
    surface=BVHTree.FromPolygons(vs,fs,all_triangles=True)
    beard=Bundle(4)
    channels=(V((1,0,0)),V((0,1,0)),V((0,0,1)))
    def face(x,y,dx,dy,h,radius):
        p,n,j,_=surface.ray_cast(V((x,y,180)),V((0,0,-1)),107)
        if p is None or n.z<.14:return
        tri=fs[j]
        weights=barycentric_transform(p,*(vs[k] for k in tri),*channels)
        tangent=V((dx,dy,0))
        tangent-=n*tangent.dot(n)
        hairs=[p-n*.46,p+tangent*.29+n*(h*.62),p+tangent*.67+n*h,p+tangent+n*(h*.71)]
        beard.add(hairs,radius,tri,weights)
    for side in (-1,1):
        for i in range(1110):
            a=uniform(.17,33)
            x=a*side
            mid=36.4-.00925*a*a
            width=4.8*(1-(a/36)**2)
            y=mid+uniform(-.83,1.35)*width+rng.gauss(0,1.25)
            if rand()>.73-.58*exp(-(a/3.6)**2)-.18*(a/33)**3:continue
            face(x,y,side*uniform(.7,4.7),uniform(-4.2,-1.12),uniform(.54,1.62),uniform(.032,.061))
        for i in range(2100):
            a=uniform(.1,28)
            y=uniform(-24,10)
            if (a/26)**2+((y+13)/15)**2>uniform(.58,1.32) and not (a<8 and y<9 and rand()<.66):continue
            face(a*side,y,side*uniform(-2,1.2),uniform(-5.4,-1.4),uniform(.62,2.1),uniform(.032,.066))
        for i in range(1100):
            a=uniform(10,55)
            y=109+4.4*sin((a-14)*.084)+uniform(-4,3.7)
            face(a*side,y,side*uniform(2,5.5),uniform(-.8,2.8)-.066*(a-23),uniform(.6,1.9),uniform(.046,.089))
        for i in range(4250):
            a=uniform(.5,68)
            y=uniform(-23,52)
            if y>11+.009*a*a or (y>7 and a<31) or (a<23 and y<5):continue
            face(a*side,y,side*uniform(-.65,.45),uniform(-1.45,-.58),uniform(.26,.9),uniform(.026,.06))
    beard.build(skin,frame,'Tomass • bārda, uzacis un ūsas',(.014,.007,.004))
    crown=Bundle(9)
    origin=V((0,124,27))
    for k in range(10100):
        angle=uniform(-pi,pi)
        u=uniform(-.70,1)
        w=sqrt(1-u*u)
        vec=V((sin(angle)*w,u,cos(angle)*w))
        p,n,j,_=surface.ray_cast(origin+vec*162,-vec,125)
        if p is None:continue
        x,y,z=p
        a=abs(x)
        # Receding temples, close-cut sides and a higher sweep through the forelock.
        line=np.interp(z,[-80,-25,0,22,44,55,72,86,103,127],[61,83,115,113,84,86,123,136,157,157])
        line+=1.1*sin(.24*x)+2*sin(z*.078)+1.64*sin(x*.14)-2.5*exp(-((x+14)/8)**2)
        if y<line+uniform(-2.6,3.8) or (a>69 and y<119 and z<43):continue
        top=min(1,max(0,(y-124)/48))*min(1,max(0,(z+54)/82))
        fore=top*min(1,max(0,(z-40)/55))
        flow=V((.13+.88*top+.17*sin(x*.106),-.87+top*1.12,-.64-.68*top))
        flow-=n*flow.dot(n)
        flow.normalize()
        cross=flow.cross(n)
        length=(7+top*24+fore*10)*uniform(.74,1.18)
        high=(1.57+top*5.3+fore*(6.2+2.6*sin(.105*x+2.17)))*uniform(.62,1.3)
        wave=uniform(-.15,.15)+.15*sin(x*.22)+.081*cos(z*.14)
        count=7 if top>.28 else 4
        for child in range(count):
            off=uniform(-2.18,2.18)
            start=p+cross*off+flow*uniform(-3.2,3.2)
            l=length*uniform(.79,1.18)
            spread=wave+uniform(-.094,.094)
            h=high*uniform(.86,1.16)
            if rand()<.045:h+=uniform(2.4,7.6)
            def path(t):
                lift=h*(sin(2.35*t)+.21*t)-l*l*t*t/195-1.10*(1-t)**3
                return start+flow*(l*t)+cross*(spread*l*t*t-off*.84*t+sin(t*pi)*top*.86)+n*lift
            crown.add([path(i/8) for i in range(9)],uniform(.053,.108),drag=(1.45+fore*4.4+top*2.7)*uniform(.58,1.32))
    crown.build(skin,frame,'Tomass • vēja skarti mati',(.016,.009,.0065))
