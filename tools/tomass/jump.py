"""Tomasa lēciens. Metres, Y up. 24 fps. Build with Blender 4.5 LTS."""
import bpy as b, os, math, json, numpy as np
from pathlib import Path
from math import sin,cos,pi,exp
from mathutils import Vector as V, Quaternion as Q, Matrix as M
D=Path(os.getenv('TOMASS_DIR','.work/t1')).resolve()
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.fps=24
s.frame_start,s.frame_end=1,312
s.render.engine='CYCLES'
s.cycles.samples=20
s.cycles.device='GPU'
s.cycles.max_bounces=4
s.cycles.diffuse_bounces=1
s.cycles.glossy_bounces=2
s.cycles.transparent_max_bounces=7
s.cycles.sample_clamp_indirect=3
s.render.resolution_x,s.render.resolution_y=1280,720
s.render.resolution_percentage=100
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.render.use_motion_blur=True
s.render.motion_blur_shutter=.36
s.render.film_transparent=False
def obj(name,data=None,parent=None):
    o=b.data.objects.new(name,data)
    s.collection.objects.link(o)
    o.parent=parent
    return o
def mesh(name,verts,faces,parent=None):
    m=b.data.meshes.new(name)
    m.from_pydata(verts,[],faces)
    m.update()
    return obj(name,m,parent)
def load(name,parent=None):
    existing=set(b.data.objects)
    b.ops.import_scene.gltf(filepath=str(D/(name+'.glb')),import_pack_images=True,merge_vertices=False)
    group=obj(name,None,parent)
    group.rotation_euler.x=-pi/2
    new=set(b.data.objects)-existing-{group}
    for o in new:
        if not o.parent:o.parent=group
    return new
def paint(name,col,rough=.52):
    m=b.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*col,1)
    p.inputs['Roughness'].default_value=rough
    return m
def key(o,k,v,f):
    setattr(o,k,v)
    o.keyframe_insert(k,frame=f)
def ease(f,a,c):
    u=max(0,min(1,(f-a)/(c-a)))
    return u*u*(3-2*u)
def bell(f,a,c):return exp(-((f-a)/c)**2)
def rot(y,x=0,z=0):return Q((0,1,0),y)@Q((1,0,0),x)@Q((0,0,1),z)
def light(name,kind,color,energy):
    o=obj(name,b.data.lights.new(name,kind))
    o.data.color=color
    o.data.energy=energy
    return o
cam=s.camera=obj('Kamera',b.data.cameras.new('35 mm'))
cam.data.clip_start=.025
cam.data.clip_end=16000
cam.rotation_mode='QUATERNION'
cam.data.dof.use_dof=True
sun=light('Vakara saule','SUN',(1,.655,.32),7.3)
sun.data.angle=.065
sun.rotation_euler=V((-.12,-.66,-.91)).to_track_quat('-Z','Y').to_euler()
fill=light('Atspīdums','AREA',(1,.79,.51),31)
fill.data.shape='DISK'
fill.data.size=2.7
s.world=b.data.worlds.new('Kurzeme')
s.world.use_nodes=True
# A rolling layer with geometric parallax, lit from its precomputed optical depth.
def deck():
    H=np.load(D/'height.npy')
    n=361
    x=np.arange(n)*len(H)//(n-1)%len(H)
    h=H[x[:,None],x]
    verts=[((i/(n-1)-.5)*4550,509+169*h[j,i],(j/(n-1)-.5)*4550) for j in range(n) for i in range(n)]
    o=mesh('Mākoņu grēda',verts,[(i,i+n,i+n+1,i+1) for i in range(n*(n-1)) if (i+1)%n])
    uv=o.data.uv_layers.new()
    a=np.arange(n*n)
    uv.data.foreach_set('uv',np.stack([a%n,a//n],axis=-1)[[l.vertex_index for l in o.data.loops]].astype('f').ravel()/(n-1))
    m=paint('Sudraba mala',(.8,.7,.6))
    m.cycles.emission_sampling='NONE'
    t=m.node_tree
    e=t.nodes.new('ShaderNodeEmission')
    tex=t.nodes.new('ShaderNodeTexImage')
    tex.image=b.data.images.load(str(D/'Slanis.exr'))
    t.links.new(tex.outputs[0],e.inputs[0])
    e.inputs[1].default_value=.44
    t.links.new(e.outputs[0],t.nodes['Material Output'].inputs[0])
    o.data.materials.append(m)
    o.visible_diffuse=o.visible_glossy=o.visible_shadow=False
    key(o,'hide_render',False,1)
    key(o,'hide_render',True,155)
deck()
plane=obj('BT • Rīga — Priekule')
for part in load('Jet',plane):
    if part.name.startswith('Livery'):part.visible_shadow=False
# Sill and backlit exit. The practical light fades with distance from the door.
def box(name,loc,dimensions,mat,parent):
    b.ops.mesh.primitive_cube_add(size=1)
    o=b.context.object
    o.name=name
    o.parent=parent
    o.location=loc
    o.scale=dimensions
    o.data.materials.append(mat)
    return o
wall=paint('Salons',(.003,.004,.007))
# The exit is cut into the airframe in airframe.js.
box('Slieksnis',(-2.083,-1.068,11),(.624,.062,1.145),wall,plane)
red=paint('Signāls',(.45,.013,.002))
pr=red.node_tree.nodes['Principled BSDF']
pr.inputs['Emission Color'].default_value=(1,.038,.002,1)
pr.inputs['Emission Strength'].default_value=4
steel=paint('Rokturis',(.089,.075,.06))
for side in [-1,1]:
    box('Atbalsts',(-2.086,.352,11+side*.51),(.04,.65,.04),steel,plane)
    for dy in [-.298,.298]:
        box('Kronšteins',(-2,.352+dy,11+side*.51),(.18,.044,.044),steel,plane)
box('Izeja',(-1.927,.947,11),(.02,.042,.765),red,plane)
lamp=light('Avārijas gaisma','POINT',(1,.048,.009),19)
lamp.parent=plane
lamp.location=(-2.07,.972,11.31)
lamp.data.shadow_soft_size=.142
for f,value in [(1,5),(44,12),(50,45),(62,8),(74,42),(89,0)]:key(lamp.data,'energy',value,f)
pilot=obj('Tomass • trajektorija')
pilot.rotation_mode='QUATERNION'
pivot=obj('Smaguma centrs',None,pilot)
pivot.location.y=-.95
actor=load('Tomass',pivot)
for a in b.data.actions:
    for fc in a.fcurves:
        for pt in fc.keyframe_points:pt.co.x+=1
anchors=json.loads((D/'anchors.json').read_text())
for o in load('Centre'):
    if o.name.startswith(('Stage tomass','Stage Aina','Priekule Priekule · krauķi')):
        b.data.objects.remove(o,do_unlink=True)
        continue
    if o.type=='MESH' and o.data.shape_keys:
        o.shape_key_clear()
    if o.name.startswith('Tree'):
        centre=sum((V(p) for p in o.bound_box),V())/8
        if centre.x<13:o.location.x+=10.4
    if o.name.startswith('Move'):
        if int(o.name[4:].split('.')[0])>=17:o.hide_render=True
for m in b.data.materials:
    if m.name.startswith('Windows'):
        p=m.node_tree.nodes['Principled BSDF']
        p.inputs['Transmission Weight'].default_value=.55
        p.inputs['Roughness'].default_value=.117
s.frame_set(1)
def floor(x,z):
    hit,p,n,idx,o,mat=s.ray_cast(b.context.evaluated_depsgraph_get(),V((x,.45,z)),V((0,-1,0)))
    print('Road',x,z,p.y,o.name if o else '-',flush=True)
    return p.y
base=floor(2.35,2.4)
# Ram-air wing: nine individually inflated cells, load tapes and control lines.
wing=obj('Spārns')
wing.rotation_mode='QUATERNION'
cloth=[paint('Audums '+str(i),c) for i,c in enumerate([(.009,.015,.022),(.68,.021,.006),(.91,.82,.59),(.93,.18,.009)])]
print_mat=paint('NFS Priekule • apdruka',(.7,.7,.7),.68)
tree=print_mat.node_tree
panel=tree.nodes.new('ShaderNodeTexImage')
panel.image=b.data.images.load(str(D/'NFS-Priekule.png'))
panel.extension='EXTEND'
fabric=tree.nodes.get('Principled BSDF')
tree.links.new(panel.outputs['Color'],fabric.inputs['Base Color'])
tree.links.new(panel.outputs['Color'],fabric.inputs['Emission Color'])
fabric.inputs['Emission Strength'].default_value=.31
# Transmitted light through thin ripstop keeps the underside legible.
trans=tree.nodes.new('ShaderNodeBsdfTranslucent')
tree.links.new(panel.outputs['Color'],trans.inputs['Color'])
mix_print=tree.nodes.new('ShaderNodeMixShader')
mix_print.inputs[0].default_value=.32
tree.links.new(fabric.outputs[0],mix_print.inputs[1])
tree.links.new(trans.outputs[0],mix_print.inputs[2])
tree.links.new(mix_print.outputs[0],tree.nodes['Material Output'].inputs['Surface'])
# Give the open cells a red lining, with no second set of letters inside.
outer=print_mat.copy()
outer.name='NFS Priekule • virspuse'
lining=outer.node_tree
faceside=lining.nodes.new('ShaderNodeNewGeometry')
blend=lining.nodes.new('ShaderNodeMixShader')
red_lining=lining.nodes.new('ShaderNodeBsdfDiffuse')
red_lining.inputs[0].default_value=(.51,.018,.004,1)
lining.links.new(faceside.outputs['Backfacing'],blend.inputs[0])
lining.links.new(lining.nodes[mix_print.name].outputs[0],blend.inputs[1])
lining.links.new(red_lining.outputs[0],blend.inputs[2])
lining.links.new(blend.outputs[0],lining.nodes['Material Output'].inputs['Surface'])
def rib(u,v):
    return V((3.72*u,-1.34*u*u-.17*v,1.35-2.74*v-.42*u*u))
for cell,c in enumerate([0,2,1,1,3,1,1,2,0]):
    verts=[]
    faces=[]
    for side in (1,-1):
        for j in range(19):
            v=j/18
            for i in range(13):
                u=2*(cell+i/12)/9-1
                k=len(verts)
                p=rib(u,v)
                p.y+=((.422+.178*sin(pi*v) if side==1 else 0)+side*.129*sin(pi*i/12))*(1-v)**.58+.008*sin(8*v+9*i)
                verts.append(p)
                if i*j:faces.append((k-14,k-13,k,k-1))
                if side<0 and j and i in (0,12):faces.append((k-13,k,k-247,k-260))
    o=mesh('Sekcija',verts,faces,wing)
    o.data.materials.append(print_mat)
    o.data.materials.append(cloth[c])
    o.data.materials.append(outer)
    uv=o.data.uv_layers.new(name='Apdruka')
    for poly in o.data.polygons:
        # Keep the gussets solid. The lower skin faces the camera from the leading edge.
        upper=all(index<247 for index in poly.vertices)
        if not upper and min(poly.vertices)<247:
            poly.material_index=1
            continue
        if upper:poly.material_index=2
        poly.use_smooth=True
        for loop in poly.loop_indices:
            j,i=divmod(o.data.loops[loop].vertex_index%247,13)
            uv.data[loop].uv=((cell+i/12)/9,j/18 if upper else 1-j/18)
lines=[]
for side in [-1,1]:
    for j in (0,1,2,3,4):
        for v in (.11,.73):
            u=side*(1-j*2/9)
            o=mesh('Strope',[(.005*cos(i*pi/3),.005*sin(i*pi/3),z) for z in (0,1) for i in range(6)],[(i,(i+1)%6,6+(i+1)%6,i+6) for i in range(6)])
            o.data.materials.append(cloth[0 if j%2 else 2])
            o.rotation_mode='QUATERNION'
            lines.append((o,side,rib(u,v),j))
def chute(f,root,q,offset):
    k=ease(f,161,182)
    deflate=ease(f,244,298)
    mid=root+V((.47*sin(f*.113)*k +4.21*deflate,1.31+5.25*ease(f,156,176)-5.46*deflate,-1.13-2.2*(1-k)-5.67*deflate))
    w=rot(.21+.092*sin(f*.18),.09-.24*ease(f,222,247)+1.55*deflate,-.205*sin((f-171)*.097)*k+.4*deflate)
    scale=V((.065+.935*k-.23*deflate,.6+.4*k-.54*deflate,.18+.82*k-.43*deflate))
    for name,val in [('location',mid),('rotation_quaternion',w),('scale',scale)]:key(wing,name,val,f)
    for o,side,p,j in lines:
        at=root+q@(V(anchors[f-1][int(side<0)])-offset)
        attach=root+q@(V(anchors[f-1][2])+V((side*.136,.13,.025))-offset)
        start=attach.lerp(at,ease(f,165,180)*(1-ease(f,244,251)) if j in (0,1) else 0)
        # Releasing both risers lets the canopy carry the loose ends out of the shot.
        release=ease(f,251,262)
        start+=V((side*.38*release,3.8*release,-2.36*release))
        delta=mid+w@(p*scale)-start
        key(o,'location',start,f)
        key(o,'rotation_quaternion',delta.to_track_quat('Z','Y'),f)
        key(o,'scale',(1,1,delta.length),f)
for o in [*wing.children,*(a[0] for a in lines)]:
    key(o,'hide_render',True,1)
    key(o,'hide_render',False,156)
    if o.parent!=wing:key(o,'hide_render',True,263)
import runpy
direction=runpy.run_path(str(Path(__file__).with_name('director.py')),init_globals={k:globals()[k] for k in ('V','exp','pi','sin','bell','ease','rot','anchors','base')})
path,camera,cuts=(direction[k] for k in ('path','camera','cuts'))

# Leaves skitter away from the contact. Every piece travels over the asphalt in 3D.
rng=np.random.default_rng(26)
chips=[paint('Lapa',rgb) for rgb in ((.27,.082,.01),(.55,.21,.023),(.087,.043,.012))]
for i in range(57):
    r=rng.uniform(.012,.053)
    leaf=mesh('Putekļi',[(0,0,-r),(.46*r,0,0),(0,0,r),(-.39*r,0,0),(0,.22*r,0)],[(i,(i+1)%4,4) for i in range(4)])
    leaf.data.materials.append(chips[i%3])
    a=rng.uniform(0,2*pi)
    vel=rng.uniform(1,5.5)
    up=rng.uniform(.65,3.8)
    start=247+rng.integers(1,8)
    for f in [1,*range(247,286,2)]:
        t=max(0,(f-start)/24)
        x=.26+vel*(1-exp(-t*1.98))*.46
        y=max(0,up*t-4.9*t*t)
        key(leaf,'location',V((2.35+cos(a)*x,base+.013+y,2.4+sin(a)*x)),f)
        key(leaf,'rotation_euler',(y*13,a+t*vel,y*4),f)
# Vapour rushing by the lens during the dive. Constant wind in world space.
haze=paint('Ūdens pilieni',(.81,.87,.91))
pr=haze.node_tree.nodes['Principled BSDF']
pr.inputs['Alpha'].default_value=.21
pr.inputs['Emission Color'].default_value=(.82,.85,.96,1)
pr.inputs['Emission Strength'].default_value=1.2
verts=[]
faces=[]
for i in range(420):
    f=rng.uniform(106,155)
    p=path(f)[0]+V((rng.uniform(-2.2,2.2),rng.uniform(-3.1,.4),rng.uniform(-2.9,1.3)))
    k=len(verts)
    r=rng.uniform(.0006,.0026)
    verts.extend([p+V((r,0,0)),p+V((-r,0,.001)),p+V((0,.042,.034))])
    faces.append((k,k+1,k+2))
mist=mesh('Migla',verts,faces)
mist.data.materials.append(haze)
mist.visible_shadow=False
for f,label in cuts.items():s.timeline_markers.new(label,frame=f)
for f in range(1,313):
    root,q,jet=path(f)
    offset=V((0,.95,0))
    head=root+q@(V(anchors[f-1][3])-offset)
    key(pilot,'location',root,f)
    key(pilot,'rotation_quaternion',q,f)
    key(plane,'location',jet,f)
    if f>=155:chute(f,root,q,offset)
    eye,at,lens,roll,stop=camera(f,root,q,jet,head)
    shake=.00064+.0036*bell(f,140,21)+.006*bell(f,179,4)+.009*bell(f,249,3)
    eye+=V((sin(f*1.9),sin(f*2.42),cos(f*1.4)))*shake
    key(cam,'location',eye,f)
    # Y is vertical in this set. Construct a camera frame using the global up direction.
    front=(at-eye).normalized()
    right=front.cross(V((0,1,0))).normalized()
    view=M((right,right.cross(front),-front)).transposed().to_quaternion()@Q((0,0,1),roll)
    key(cam,'rotation_quaternion',view,f)
    key(cam.data,'lens',lens,f)
    key(cam.data.dof,'focus_distance',(at-eye).length-.075,f)
    key(cam.data.dof,'aperture_fstop',stop,f)
    key(fill,'location',head+(eye-head).normalized()*1.95+V((-1.32,.82,1.15)),f)
    key(fill,'rotation_euler',(head-fill.location).to_track_quat('-Z','Y').to_euler(),f)
    key(s.render,'motion_blur_shutter',.001 if f in cuts or f+1 in cuts else (.35 if 88<f<177 else .26),f)
for a in b.data.actions:
    for fc in a.fcurves:
        for pt in fc.keyframe_points:pt.interpolation='LINEAR'
s.frame_set(53)
runpy.run_path(str(Path(__file__).with_name('street.py')))['reactions'](s)
runpy.run_path(str(Path(__file__).with_name('photography.py')))['light_set'](s,D,plane,cam,fill,sun)
s.render.filepath='//Film/'
b.ops.file.pack_all()
b.ops.wm.save_as_mainfile(filepath=str(D/'Tomass.blend'),compress=False)