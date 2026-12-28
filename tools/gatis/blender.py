import os,sys,json,time,math,glob
from pathlib import Path
import bpy as b, numpy as np
from mathutils import Matrix,Vector
D=Path('.work/gatis').resolve()
G=D/'geo'
meta=json.loads((G/'info.json').read_text())
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
sc.render.engine='CYCLES'
sc.render.threads_mode='FIXED';sc.render.threads=4
sc.render.film_transparent=True
sc.render.use_persistent_data=True
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=-.44
sc.render.resolution_x=int(os.getenv("WIDTH","896"));sc.render.resolution_y=sc.render.resolution_x*9//16
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA';sc.render.image_settings.compression=15
sc.render.fps=24
cy=sc.cycles;cy.samples=int(os.getenv("SAMPLES",6));cy.max_bounces=2;cy.diffuse_bounces=1;cy.glossy_bounces=1
cy.use_adaptive_sampling=False;cy.use_denoising=os.getenv('DEN','0')=='1';cy.use_animated_seed=False
cy.sample_clamp_indirect=1.6
sc.world=b.data.worlds.new("Priekules debesis");sc.world.color=(.29,.355,.48)
def obj(name,data):
 o=b.data.objects.new(name,data);sc.collection.objects.link(o);return o
cam=obj('Getz • vadītāja skats', b.data.cameras.new('Objektīvs'))
sc.camera=cam
cam.data.lens=18/(16/9*math.tan(math.radians(meta['fov']/2)));cam.data.clip_start=.025
cam.matrix_world=Matrix(np.asarray(meta['camera']).reshape(4,4).T)
def light(name,position,power,size,col,ratio=1):
 l=b.data.lights.new(name,'AREA');l.energy=power;l.shape='RECTANGLE';l.size=size;l.size_y=size*ratio;l.color=col
 o=obj(name,l);o.location=cam.matrix_world@Vector(position)
 o.rotation_euler=((cam.matrix_world@Vector((0,0,-.63)))-o.location).to_track_quat('-Z','Y').to_euler()
light('Rieta gaisma',(.79,.48,.12),32,.52,(1,.69,.46),1.25)
light('Debess atspulgs',(-.76,.18,-.21),7,1.,(.58,.75,1.),.86)
light('Matu kontūra',(-.43,.45,-1.15),9,.48,(1.,.72,.44),.57)
def connect(src,slot):
 if isinstance(src,b.types.NodeSocket): links.new(src,slot)
 else:slot.default_value=src
def node(name):
 return nodes.new('ShaderNode'+name)
def mat(name,rough,col=None):
 global nodes,links
 m=b.data.materials.new(name);m.use_nodes=True;nodes=m.node_tree.nodes;links=m.node_tree.links
 bs=nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=rough
 if col is not None:bs.inputs['Base Color'].default_value=col
 return m,bs
def uv(name):
 q=node('UVMap');q.uv_map=name;return q.outputs[0]
def tex(path,coords,raw=False):
 q=node('TexImage');q.image=b.data.images.load(str(path),check_existing=True)
 if raw:q.image.colorspace_settings.name='Non-Color'
 connect(coords,q.inputs[0]);return q.outputs[0]
def mix(a,c,k):
 q=node('MixRGB');connect(k,q.inputs[0]);connect(a,q.inputs[1]);connect(c,q.inputs[2]);return q.outputs[0]
def att(name):
 q=node('Attribute');q.attribute_name=name;return q.outputs
def mathop(op,a,c):
 q=node('Math');q.operation=op;connect(a,q.inputs[0]);connect(c,q.inputs[1]);return q.outputs[0]
def ramp(inp,stops):
 q=node('ValToRGB');r=q.color_ramp;r.elements.remove(r.elements[1])
 for i,(p,c) in enumerate(stops):
  e=r.elements.new(p) if i else r.elements[0];e.position=p;e.color=(*c,1)
 connect(inp,q.inputs[0]);return q.outputs[0]
def skin():
 m,bs=mat('Gatis • āda',.50)
 raw=tex(D/'head.webp',uv('UV'));photo=tex(Path('tools/gatis/portrets.png').resolve(),uv('Portrets'))
 base=mix(raw,(.39,.182,.119,1),att('kakls')['Fac'])
 tone=mix(base,photo,att('seja')['Fac'])
 connect(tone,bs.inputs['Base Color'])
 bs.inputs['Specular IOR Level'].default_value=.26
 bs.inputs['Subsurface Weight'].default_value=.115
 bs.inputs['Subsurface Scale'].default_value=.0016
 bs.inputs['Subsurface Radius'].default_value=(1.,.44,.24)
 normal=node('NormalMap');normal.uv_map='UV';normal.inputs[0].default_value=.39
 packed=tex(D/'headn.webp',uv('UV'),True)
 rgb=node('SeparateColor');connect(packed,rgb.inputs[0]);comb=node('CombineColor')
 connect(rgb.outputs[0],comb.inputs[0]);connect(rgb.outputs[1],comb.inputs[1]);comb.inputs[2].default_value=1
 connect(comb.outputs[0],normal.inputs[1]);connect(normal.outputs[0],bs.inputs['Normal'])
 return m
def eye():
 m,bs=mat('Gatis • acis',.25);bs.inputs['Specular IOR Level'].default_value=.32
 p=uv('Iris');r=node('VectorMath');r.operation='DISTANCE';connect(p,r.inputs[0]);r.inputs[1].default_value=(.5,.5,0)
 d=r.outputs['Value']
 pigment=ramp(d,[(0,(.002,.002,.003)),(.102,(.003,.003,.003)),(.112,(.128,.085,.045)),(.165,(.071,.102,.069)),(.206,(.047,.083,.086)),(.23,(.018,.028,.029)),(.25,(.013,.018,.02)),(.268,(.34,.29,.26)),(.53,(.24,.16,.13))])
 n=node('TexNoise');n.inputs['Scale'].default_value=67;connect(p,n.inputs[0])
 tint=node('MixRGB');tint.blend_type='MULTIPLY';tint.inputs[0].default_value=.56;connect(pigment,tint.inputs[1]);connect(n.outputs[0],tint.inputs[2]);connect(tint.outputs[0],bs.inputs['Base Color'])
 bs.inputs['Coat Weight'].default_value=.22;bs.inputs['Coat Roughness'].default_value=.10
 dot=node('VectorMath');dot.operation='DISTANCE';connect(p,dot.inputs[0]);dot.inputs[1].default_value=(.559,.561,0)
 small=node('VectorMath');small.operation='DISTANCE';connect(p,small.inputs[0]);small.inputs[1].default_value=(.434,.544,0)
 glint=mathop('MAXIMUM',mathop('SUBTRACT',1.,mathop('MULTIPLY',dot.outputs['Value'],23.)),mathop('SUBTRACT',.42,mathop('MULTIPLY',small.outputs['Value'],15.)))
 connect(mathop('MAXIMUM',0.,glint),bs.inputs['Emission Strength']);bs.inputs['Emission Color'].default_value=(1.42,1.59,1.83,1)
 return m
def smooth(x,l,h):
 t=np.clip((x-l)/(h-l),0,1);return t*t*(3-2*t)
def data(name,key,n=3):
 return np.fromfile(G/(name+'.'+key),np.float32).reshape(-1,n)
def uvset(me,name,a):
 layer=me.uv_layers.new(name=name);layer.data.foreach_set('uv',np.ascontiguousarray(a[tri.ravel()],np.float32).ravel())
def prop(me,name,a):
 attr=me.attributes.new(name=name,type='FLOAT',domain='POINT');attr.data.foreach_set('value',np.ascontiguousarray(a,dtype='f'))
def head(me,p):
 u=data('head','uv',2);f=data('head','frontUV',2);i=data('head','skinIndex',4)[:,0]
 uvset(me,'UV',u);uvset(me,'Portrets',f)
 eyeuv=(p[:,:2]-np.column_stack([np.sign(p[:,0])*.0357,np.full(len(p),1.7623)]))/.0274+.5
 uvset(me,'Iris',eyeuv);me.uv_layers.active_index=0
 x=f[:,0]*1254;y=(1-f[:,1])*1254;z=p[:,2];a=p[:,1];s=abs(u[:,0]-.5);v=1-u[:,1]
 ed=np.hypot((x-np.where(x<627,494,766))/65,(y-517)/24)
 ld=np.hypot((x-634)/116,(y-798)/19)
 width=286-.43*np.maximum(y-684,0)-.62*np.maximum(y-885,0)
 w=smooth(z,.043,.09)*smooth(a,1.635,1.66)*smooth(a,1.87,1.842)*smooth(abs(x-627),width,width-65)*smooth(s,.194,.146)*smooth(v,.54,.49)*smooth(ed,1,1.33)*smooth(ld,.86,1.44)
 prop(me,'seja',w*.96);prop(me,'kakls',smooth(a,1.639,1.598))
 me.materials.append(skin());me.materials.append(eye())
 me.polygons.foreach_set('material_index',np.ascontiguousarray(i[tri[:,0]]>=6,np.int32))
def mesh(name,points,t):
 me=b.data.meshes.new(name);ob=obj(name,me)
 me.vertices.add(len(points));me.vertices.foreach_set('co',points.ravel())
 me.loops.add(t.size);me.loops.foreach_set('vertex_index',t.ravel())
 me.polygons.add(len(t));me.polygons.foreach_set('loop_start',np.arange(0,t.size,3,dtype=np.int32))
 me.polygons.foreach_set('use_smooth',np.ones(len(t),bool));me.update()
 return ob
objects={}
for name in ['head','body','hair','beard']:
 p=data(name,'position');tri=np.fromfile(G/(name+'.tri'),np.int32).reshape(-1,3)
 ob=objects[name]=mesh(name,p,tri);me=ob.data
 if name=='head':head(me,p)
 elif name=='body':
  uvset(me,'UV',data(name,'uv',2));m,bs=mat('Kombinezons',.78);connect(tex(D/'body.webp',uv('UV')),bs.inputs['Base Color']);me.materials.append(m)
 else:
  m,bs=mat('Mati' if name=='hair' else 'Bārda',.65)
  attr=me.attributes.new('tonis','FLOAT_COLOR','POINT');c=data(name,'color')
  attr.data.foreach_set('color',np.column_stack((c*.69,np.ones(len(p)))).astype('f').ravel())
  connect(att('tonis')['Color'],bs.inputs['Base Color']);bs.inputs['Specular IOR Level'].default_value=.115
  me.materials.append(m)
# Smooth the coincident points on the neck and temples, including UV cuts.
h=objects['head'].data
ht=np.fromfile(G/'head.tri',np.int32).reshape(-1,3)
rest=data('head','position')
_,weld=np.unique(rest.round(5),axis=0,return_inverse=True)
weld=weld.ravel()
corners=weld[ht]
def smooth_surface(p):
 a,d,e=p[ht].transpose(1,0,2)
 vn=np.cross(d-a,e-a)
 vn/=np.maximum(1e-10,np.linalg.norm(vn,axis=1,keepdims=True))
 def collect(v):
  return np.stack([sum(np.bincount(idx,weights=k,minlength=weld.max()+1) for idx in corners.T) for k in v.T],axis=1)
 N=collect(vn)
 N/=np.maximum(1e-8,np.linalg.norm(N,axis=1,keepdims=True))
 blend=collect(N[corners].mean(axis=1))
 blend/=np.maximum(1e-8,np.linalg.norm(blend,axis=1,keepdims=True))
 weight=.26+.71*smooth(rest[:,1],1.66,1.58)
 n=N[weld]*(1-weight[:,None])+blend[weld]*weight[:,None]
 n/=np.maximum(1e-8,np.linalg.norm(n,axis=1,keepdims=True))
 h.normals_split_custom_set_from_vertices(n.tolist())
def relax(p):
 mask=(smooth(rest[:,1],1.661,1.614)*smooth(rest[:,1],1.51,1.57)*smooth(rest[:,2],-.043,.035)*smooth(np.abs(rest[:,0]),.071,.048))[:,None]
 a=corners.ravel();d=np.roll(corners,1,1).ravel()
 count=np.maximum(1,np.bincount(a,minlength=weld.max()+1))[:,None]
 unique=np.unique(weld,return_index=True)[1]
 for _ in range(5):
  x=p[unique]
  mean=np.stack([np.bincount(a,weights=col,minlength=len(x)) for col in x[d].T],axis=1)/count
  p+=.56*mask*(mean[weld]-p)
def load(k):
 for name,o in objects.items():
  p=np.fromfile(G/(name+str(k)+'.xyz'),np.float32)
  if name=='head':relax(p.reshape(-1,3))
  o.data.vertices.foreach_set('co',p);o.data.update()
  if name=='head':smooth_surface(p.reshape(-1,3))
sc.frame_start=1;sc.frame_end=80;sc.frame_set(1)
load(100)
cam.data.passepartout_alpha=1.0;cam.data.display_size=.095
for name,o in objects.items():
 basis=o.shape_key_add(name="01",from_mix=False)
 basis.interpolation='KEY_LINEAR'
 seq=o.data.shape_keys;seq.use_relative=False
 for k in range(56,136):
  co=np.fromfile(G/(name+str(k)+'.xyz'),np.float32)
  if name=='head':relax(co.reshape(-1,3))
  key=basis if k==56 else o.shape_key_add(name=str(k-55).zfill(2),from_mix=False)
  key.interpolation='KEY_LINEAR';key.data.foreach_set('co',co)
 seq.eval_time=0;seq.keyframe_insert('eval_time',frame=1)
 seq.eval_time=790;seq.keyframe_insert('eval_time',frame=80)
 for curve in seq.animation_data.action.fcurves:
  for key in curve.keyframe_points:key.interpolation='LINEAR'
 o.name={'hair':'Mati','beard':'Bārda un uzacis','head':'Seja un acis','body':'Kombinezons'}[name]
 print(o.name,len(seq.key_blocks),flush=True)
sc.frame_set(45)
sc.use_nodes=True
tree=sc.node_tree;tree.nodes.clear()
def add(node_type,x,y):
 n=tree.nodes.new('CompositorNode'+node_type);n.location=(x,y);return n
fg=add('RLayers',-280,-10)
pi=add('Image',-480,220)
pi.image=b.data.images.load(str(Path('tools/gatis/fons.png').resolve()));pi.label='Priekule · skats pa Getz logu'
fit=add('Scale',-240,220);fit.space='RENDER_SIZE'
over=add('AlphaOver',20,120);out=add('Composite',300,120)
for a,k,c,d in [(pi,0,fit,0),(fit,0,over,1),(fg,0,over,2),(over,0,out,0)]:tree.links.new(a.outputs[k],c.inputs[d])
cam.data.show_background_images=True
photo=cam.data.background_images.new();photo.image=pi.image;photo.alpha=1;photo.display_depth='BACK'
for a in b.context.screen.areas:
 if a.type=='VIEW_3D':
  a.spaces.active.region_3d.view_perspective='CAMERA';a.spaces.active.region_3d.view_camera_zoom=8
  a.spaces.active.overlay.show_overlays=False;a.spaces.active.shading.color_type='TEXTURE'
for label,path in [('Avoti un licences','src/kino/people/LICENSE.txt'),('Par tuvplānu','tools/gatis/lasit.txt')]:
 b.data.texts.new(label).write(Path(path).read_text())
sc.render.filepath='//kadri/Gatis-';sc.cycles.samples=48;sc.render.image_settings.color_mode='RGB'
sc.name='Pie Getza loga'
sequencer=sc.sequence_editor_create()
clip=sequencer.sequences.new_sound('Gatis un Getz',str(Path('tools/gatis/Gatis.wav').resolve()),1,1)
clip.sound.pack()
print(clip.frame_final_duration,clip.sound.packed_file.size)
b.data.texts['Par tuvplānu'].write('\nSkaņa ir pievienota arī projekta video montāžas joslā.\n')
sc.render.use_sequencer=False
b.ops.file.pack_all()
b.ops.wm.save_as_mainfile(filepath=str(D/'Gatis-Getz.blend'),compress=True)
