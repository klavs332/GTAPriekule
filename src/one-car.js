// The player's car is some fifty meshes: every material of the body, the cabin and each wheel is a draw call of its own, and one more
// for each that throws a shadow. A phone waits for these calls and not for its card. Here the same corners are drawn in a third of them, and
// the picture is the same: whatever has one material becomes one mesh, also across the wheels, and the plain materials (plastic, cloth,
// alloy, the black under the car) become one that reads its colour from a small table. All shadows are one more part of that mesh.
// The old meshes stay where they are, only off the camera's layer. dents.js and rim-size.js go on working on them, and what they
// change is drawn by itself at once and joined again when the car has been left in peace for a while.
import * as T from 'three';
import {surface} from './car-finish.js';
import {ultra} from './device.js';

const BONES=16,PARTS=16;  // most places and most plain materials in one mesh: numbers in the shader, so every car has the same programs
const QUIET=2.5,SLICE=1;  // seconds without a new dent before the car is joined again, milliseconds of that in a frame
const STREET=6,STREET_KEY='street car'; // rows of four numbers a material has in the table of a simple car
const PLAIN=new T.Material().customProgramCacheKey();
// How the surfaces of car-finish.js answer: own light, mirrored light from the front, more of it at a glancing angle, and how blurred it is.
const LOOK={hardware:[.62,.07,.097,3.9],alloy:[.46,.28,.32,2.5],mirror:[0,.72,0,.25],blinker:[.67,.051,.16,1.7],tail:[.91,.019,.1,1.75]},DULL=[1,0,0,0],FINISH=PLAIN+'-finish-';

// Each corner knows its place: the wheel or the body it belongs to. Its own numbers stay as they were, because the shaders draw by them.
const joints=`attribute vec4 knot;uniform mat4 bones[${BONES}];uniform mat4 boneAt[${BONES}];
mat3 upright(mat4 m){vec3 a=m[0].xyz,b=m[1].xyz,c=m[2].xyz;return mat3(cross(b,c),cross(c,a),cross(a,b));}
#define modelViewMatrix bones[int(knot.x)]
#define normalMatrix upright(bones[int(knot.x)])
#define modelMatrix boneAt[int(knot.x)]
`;
/** The same material for a mesh whose parts move. It is the old one in everything else, so a new colour or a brake lamp shows on both. */
function jointed(m,uniforms){
 const v=Object.create(m),{id,uuid}=new T.Material();
 Object.defineProperty(v,'id',{value:id});
 return Object.assign(v,{uuid,_listeners:{},version:0,customProgramCacheKey:()=>m.customProgramCacheKey()+'-joints',onBeforeCompile(shader,renderer){
  m.onBeforeCompile(shader,renderer);Object.assign(shader.uniforms,uniforms);shader.vertexShader=joints+shader.vertexShader;
 }});
}
/** What a plain material is in the table, or null if it has a shader, a picture or a light of its own. */
function plain(m){
 if(m.map||m.transparent||m.vertexColors||m.alphaTest||m.side!==T.DoubleSide||m.flatShading||m.polygonOffset||m.opacity!==1||!m.fog||m.userData.body||m.userData.base)return null;
 const key=m.customProgramCacheKey();
 if(m.isMeshBasicMaterial)return key===PLAIN?{look:DULL,shade:0,lit:0}:null;
 if(!m.isMeshPhongMaterial||m.emissive.getHex()||m.emissiveMap||!m.defines?.NO_SNOW||Object.keys(m.defines).length>1)return null;
 if(key===PLAIN)return {look:DULL,shade:0,lit:1};
 if(!key.startsWith(FINISH))return null;
 const role=key.slice(FINISH.length);
 return role==='matte'?{look:DULL,shade:.81,lit:1}:LOOK[role]?{look:LOOK[role],shade:.81,lit:1}:null;
}
/** One material for all of those. */
function common(uniforms){
 const m=new T.MeshPhongMaterial({side:T.DoubleSide});m.name='one car';m.defines={NO_SNOW:1};m.defaultAttributeValues={cavity:[0]};
 m.customProgramCacheKey=()=>'one car';
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms,{roadside:{value:surface.map}});
  shader.vertexShader=joints+`uniform vec4 parts[${PARTS*3}];attribute float cavity;varying float occluded;varying vec4 partTint,partShine,partLook;varying vec2 partKind;\n`+shader.vertexShader
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    int part=int(knot.y)*3;occluded=cavity;partTint=parts[part];partShine=parts[part+1];partLook=parts[part+2];partKind=knot.zw;`);
  shader.fragmentShader='varying float occluded;varying vec4 partTint,partShine,partLook;varying vec2 partKind;\n'+shader.fragmentShader
   .replace('void main() {',surface.shader+'\nvoid main() {')
   .replace('vec4( diffuse, opacity )','vec4( partTint.rgb, opacity )')
   .replace('#include <lights_phong_fragment>',()=>T.ShaderChunk.lights_phong_fragment.replace('= specular;','= partShine.rgb;').replace('= shininess;','= partTint.a;'))
   .replace('#include <lights_fragment_begin>',()=>T.ShaderChunk.lights_fragment_begin.replace(/\breceiveShadow\b/g,'(receiveShadow&&partKind.y>.5)'))
   .replace('#include <opaque_fragment>',`
    if(partKind.x<.5)outgoingLight=diffuseColor.rgb;
    else{
     if(partLook.y>0.){
      vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
      float fresnel=pow(1.-clamp(dot(geometryViewDir,normal),0.,1.),4.);
      outgoingLight=rollOff(max(vec3(0.),outgoingLight*partLook.x+incident(ray,partLook.w)*(partLook.y+partLook.z*fresnel)));
     }
     outgoingLight*=1.-partShine.a*occluded;
    }
    #include <opaque_fragment>`);
 };
 return m;
}
const swap=(text,pairs)=>{for(const [from,to] of pairs){if(!text.includes(from))throw Error('one-car.js: plain-car.js has changed: '+from);text=text.replace(from,()=>to)}return text};
/**
 * The same for the car of another player on a phone, see street() in plain-car.js. Its lamps are in the table too: what they burn in and how
 * much of it now. `like` is one of its materials.
 */
export function crowd(like,uniforms){
 const m=new T.MeshPhongMaterial({side:T.DoubleSide});m.name='one street car';m.defines={NO_SNOW:1};m.forceSinglePass=true;m.defaultAttributeValues={cavity:[0],color:[0,0,0,0]};
 m.customProgramCacheKey=()=>'one street car';
 m.onBeforeCompile=(shader,renderer)=>{
  shader.fragmentShader=swap(shader.fragmentShader,[['#include <opaque_fragment>','vec3 asIs=outgoingLight;\n#include <opaque_fragment>']]);
  like.onBeforeCompile(shader,renderer);Object.assign(shader.uniforms,uniforms);
  const own='varying vec4 look,partShine;varying vec3 burn,lamp,partGlow;';
  shader.vertexShader=joints+`uniform vec4 parts[${PARTS*STREET}];${own}varying float kept;\n`+swap(shader.vertexShader,[['uniform float tinted;',''],['tone=mix(vec4(1.),color,tinted);',`
    int part=int(knot.y)*${STREET};vec4 paint=parts[part],flame=parts[part+3];
    tone=mix(vec4(1.),color,flame.w)*vec4(paint.rgb,1.);partShine=vec4(parts[part+1].rgb,paint.w);look=parts[part+2];burn=flame.rgb;lamp=parts[part+4].rgb;partGlow=parts[part+5].rgb;kept=knot.w;`]]);
  shader.fragmentShader=swap(shader.fragmentShader,[['uniform vec4 look;uniform vec3 burn,power,current;',own+'varying float kept;'],['vec4( diffuse, opacity )','vec4(1.,1.,1.,opacity)'],['totalEmissiveRadiance = emissive;','totalEmissiveRadiance = partGlow;'],
   ['smoothstep(.35,1.,current.x)','lamp.x'],['smoothstep(.12,.98,current.y)','lamp.y'],['current.z','lamp.z'],['dot(glow,power)','(glow.x+glow.y+glow.z)'],
   ['#include <lights_phong_fragment>',T.ShaderChunk.lights_phong_fragment.replace('= specular;','= partShine.rgb;').replace('= shininess;','= partShine.a;')],
   ['#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace(/\breceiveShadow\b/g,'(receiveShadow&&kept>.5)')],
   ['#include <opaque_fragment>','if(look.y<-.5)outgoingLight=asIs;\n#include <opaque_fragment>']]);
 };
 return m;
}
const step=(from,to,v)=>{const t=Math.min(1,Math.max(0,(v-from)/(to-from)));return t*t*(3-2*t)};
/** What of those is in the table: `read` writes the numbers of now. */
function street(m){
 if(m.map||m.transparent||m.alphaTest||m.polygonOffset||m.opacity!==1)return null;
 const own=m.customProgramCacheKey()===STREET_KEY,shader={uniforms:{},vertexShader:'',fragmentShader:''};
 if(!own&&(plain(m)?.look!==DULL||m.isMeshBasicMaterial))return null;
 if(own)m.onBeforeCompile(shader,null);
 const {look,burn,power,current,tinted}=shader.uniforms;
 return {like:own?m:null,read(table,i){
  m.color.toArray(table,i);table[i+3]=m.shininess;m.specular.toArray(table,i+4);
  if(!own){table[i+8]=1;table[i+9]=-1;return}
  look.value.toArray(table,i+8);burn.value.toArray(table,i+12);table[i+15]=tinted.value;
  const {x,y,z}=current.value,p=power.value,e=m.emissiveIntensity;
  table[i+16]=step(.35,1,x)*p.x;table[i+17]=step(.12,.98,y)*p.y;table[i+18]=z*p.z;
  table[i+20]=m.emissive.r*e;table[i+21]=m.emissive.g*e;table[i+22]=m.emissive.b*e;
 }};
}

/** The shadow has corners of its own, a place and nothing else. `oneSided`: some glass throws it only with its back, as three.js does. */
function shading(uniforms,oneSided){
 const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
 m.customProgramCacheKey=()=>'one car shadow'+oneSided;
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=`attribute vec3 shade;attribute vec4 shadeKnot;\n#define position shade\n#define knot shadeKnot\n${joints.replace('attribute vec4 knot;','')}${oneSided?'varying float back;\n':''}`+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>'+(oneSided?'\n back=shadeKnot.y;':''));
  if(oneSided)shader.fragmentShader='varying float back;\n'+shader.fragmentShader.replace('void main() {','void main() {\n if(back>.5&&gl_FrontFacing)discard;');
 };
 return m;
}

const SPARE=new Set(['cavity','scuff']); // where it is missing it is zero
const attributesOf=g=>Object.entries(g.attributes).filter(([k])=>!SPARE.has(k)).map(([k,a])=>k+a.itemSize).sort().join();
const count=g=>(g.index||g.attributes.position).count;
/** One attribute of all the meshes, a mesh at each step. Alike lists are copied as they are, others become the finest that is needed. */
function*gather(name,sources,total){
 const all=sources.map(s=>s.geometry.attributes[name]),first=all.find(Boolean),same=all.every(a=>!a||(name!=='color'||a.itemSize===4)&&a.array.constructor===first.array.constructor&&a.normalized===first.normalized&&!a.isInterleavedBufferAttribute);
 const slope=!same&&name==='normal',size=slope||name==='color'?4:first.itemSize,to=new T.BufferAttribute(new (same?first.array.constructor:slope?Int16Array:Float32Array)(total*size),size,same?first.normalized:slope);
 let at=0;
 for(let i=0;i<all.length;i++){
  const a=all[i],n=sources[i].geometry.attributes.position.count;
  if(a&&same)to.array.set(a.array.length===n*size?a.array:a.array.subarray(0,n*size),at*size);
  else if(a)for(let j=0;j<n;j++)for(let k=0;k<size;k++)to.setComponent(at+j,k,k<a.itemSize?a.getComponent(j,k):1);
  at+=n;yield;
 }
 return to;
}
const at=new T.Matrix4(),NOWHERE=new Float32Array(16);NOWHERE[15]=1;
/** Where all the parts of a mesh are for this camera. What is hidden shrinks to a point. */
function place(bones,{bones:{value:seen},boneAt:{value:world}},camera,group){
 for(let i=0;i<bones.length;i++){
  const o=bones[i];let up=o;while(up&&up!==group&&up.visible)up=up.parent;
  if(up!==group){seen.set(NOWHERE,i*16);world.set(NOWHERE,i*16);continue}
  at.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld).toArray(seen,i*16);o.matrixWorld.toArray(world,i*16);
 }
}
const placed=()=>({bones:{value:new Float32Array(BONES*16)},boneAt:{value:new Float32Array(BONES*16)}});

/**
 * `auto` from makeCar with everything that changes its shaders done. steps() joins it, update(dt) looks every frame whether something is
 * different now. The whole of it goes away with the car. Null where it does not help: a strong card with the finest graphics does not wait.
 * With `prepare`, see shader-work.js, a joined car is first handed to the card in small parts and shown when all of it is there.
 */
export function oneCar(auto,prepare=null){
 const {group,chassis,wheels,cabinGroup}=auto,inside=chassis.children.find(o=>o.userData.cabin)||chassis,dispose=auto.dispose;
 if(ultra)return null;
 const masks=new WeakMap(),apart=new Map(),inverse=new T.Matrix4();let now=null,steps=null,waiting=null,resting=false,quiet=0,rims=auto.fitted,rough=false;

 function collect(){
  const list=[],styled=wheels.some(w=>w.rolling.children.some(o=>o.name==='Pulveris'));
  group.updateMatrixWorld(true);inverse.copy(chassis.matrixWorld).invert();
  const walk=(o,wheel,cab)=>{
   if(o===cabinGroup||o.userData.joined||o.userData.contactShadow||o.userData.underglow)return;
   wheel||=wheels.some(w=>w.pivot===o);cab||=o===inside&&o!==chassis;
   if(o.isMesh){
    const {material:m,geometry:g}=o,own=Object.hasOwn(o,'onBeforeRender')&&o.onBeforeRender!==m.userData?.follow;
    if(!Array.isArray(m)&&!own&&!o.isInstancedMesh&&!o.customDepthMaterial&&g.drawRange.count===Infinity&&!g.morphAttributes.position&&(o.visible||wheel&&(!styled||o.name==='spun rim'))){
     at.multiplyMatrices(inverse,o.matrixWorld);
     const still=!wheel&&at.elements.every((v,i)=>Math.abs(v-(i%5?0:1))<1e-9);
     list.push({o,material:m,geometry:g,position:g.attributes.position,version:g.attributes.position.version,index:g.index,parent:o.parent,visible:o.visible,wheel,still,cab,plain:plain(m),count:count(g),bone:still?cab?inside:chassis:o,set:null,from:0,shadeFrom:0,casts:false});
    }
   }
   for(const c of o.children)walk(c,wheel,cab);
  };
  walk(group,false,false);return list;
 }
 /** The parts of the body have one place among them, and those that go away in the driver's view another. */
 function boneOf(bones,s){
  const i=bones.indexOf(s.bone);return i<0?bones.push(s.bone)-1:i;
 }
 function*join(){
  const list=collect(),families=new Map(),sets=[];yield;
  if(list.some(s=>s.material.customProgramCacheKey()===STREET_KEY))for(const s of list)s.plain=street(s.material);
  for(const s of list){
   // Through one window he sees another. Those are drawn from far to near, so each stays by itself.
   const key=s.plain?'plain':[s.material.transparent&&!s.wheel?s.o.uuid:s.material.uuid,attributesOf(s.geometry),s.o.receiveShadow].join();
   if(!families.has(key))families.set(key,[]);families.get(key).push(s);
  }
  for(const family of families.values()){
   // Too many places or materials for one mesh: then it is two.
   let bones=[],mats=[],part=[];const parts=[part];
   for(const s of family){
    const b=[...bones],m=mats.includes(s.material)?mats:[...mats,s.material];boneOf(b,s);
    if(b.length>BONES||s.plain&&m.length>PARTS){bones=[];mats=[];parts.push(part=[]);boneOf(bones,s);mats.push(s.material)}else{bones=b;mats=m}
    part.push(s);
   }
   for(const sources of parts)if(sources.length>1)sets.push({sources,plain:!!family[0].plain,still:!family[0].plain&&sources.every(s=>s.still)});
  }
  const casters=list.filter(s=>(masks.get(s.o)?.cast??s.o.castShadow)&&!s.material.alphaTest&&!s.material.alphaToCoverage),shadeBones=[];
  for(const s of casters)boneOf(shadeBones,s);
  const carrier=shadeBones.length<=BONES&&casters.length?sets.find(s=>s.plain)||sets.find(s=>!s.sources[0].material.map&&!s.sources[0].material.alphaTest):null;
  for(const set of sets)yield*make(set,set===carrier?{casters,bones:shadeBones}:null);
  return {list,sets,casters:carrier?casters:[]};
 }
 function*make(set,shadow){
  const {sources,still}=set;
  // What the driver does not see from his seat comes last, and is then left off the end.
  if(still)sources.sort((a,b)=>a.cab-b.cab);
  const total=sources.reduce((n,s)=>n+s.position.count,0),made=new T.BufferGeometry(),names=new Set(set.plain?['position','normal','cavity',...sources.some(s=>s.plain.like)?['color']:[]]:sources.flatMap(s=>Object.keys(s.geometry.attributes)));
  for(const name of names)if(sources.some(s=>s.geometry.attributes[name]))made.setAttribute(name,yield*gather(name,sources,total));
  const bones=[],mats=[],all=sources.reduce((n,s)=>n+s.count,0),dark=shadow?.casters??[],shades=dark.reduce((n,s)=>n+s.position.count,0),order=all+dark.reduce((n,s)=>n+s.count,0);
  const index=new (Math.max(total,shades)>65535?Uint32Array:Uint16Array)(order),knot=still?null:new Uint8Array(total*4);
  let k=0,o=0;
  const corners=(s,first)=>{const {index:ix,count:n}=s;if(ix)for(let i=0,a=ix.array;i<n;i++)index[k++]=first+a[i];else for(let i=0;i<n;i++)index[k++]=first+i};
  for(const s of sources){
   s.set=set;s.from=k;corners(s,o);
   if(knot){
    const bone=boneOf(bones,s);let row=mats.findIndex(m=>m.material===s.material);if(row<0)row=mats.push(s)-1;
    for(let i=o;i<o+s.position.count;i++){knot[i*4]=bone;knot[i*4+1]=row;knot[i*4+2]=s.plain?.lit??1;knot[i*4+3]=s.o.receiveShadow?1:0}
   }
   o+=s.position.count;yield;
  }
  if(knot)made.setAttribute('knot',new T.BufferAttribute(knot,4));
  if(shadow){
   const shade=new Float32Array(shades*3),where=new Uint8Array(shades*4);o=0;
   for(const s of dark){
    const p=s.position,n=p.count,b=shadow.bones.indexOf(s.bone);
    s.shadeFrom=k;corners(s,o);
    if(!p.isInterleavedBufferAttribute&&p.array instanceof Float32Array)shade.set(p.array.length===n*3?p.array:p.array.subarray(0,n*3),o*3);
    else for(let i=0;i<n;i++){shade[(o+i)*3]=p.getX(i);shade[(o+i)*3+1]=p.getY(i);shade[(o+i)*3+2]=p.getZ(i)}
    for(let i=o;i<o+n;i++){where[i*4]=b;where[i*4+1]=s.material.side===T.FrontSide?1:0}
    o+=n;yield;
   }
   made.setAttribute('shade',new T.BufferAttribute(shade,3));made.setAttribute('shadeKnot',new T.BufferAttribute(where,4));
  }
  made.setIndex(new T.BufferAttribute(index,1));made.setDrawRange(0,all);
  // How far it reaches, also with a wheel turned and the body leaning.
  const ball=made.boundingSphere=new T.Sphere();ball.makeEmpty();const one=new T.Sphere(),back=(still?chassis:group).matrixWorld.clone().invert();
  for(const s of shadow?[...sources,...dark]:sources){
   if(!s.geometry.boundingSphere)s.geometry.computeBoundingSphere();one.copy(s.geometry.boundingSphere);
   ball.union(one.applyMatrix4(at.multiplyMatrices(back,s.o.matrixWorld)));
  }
  if(!still||shadow)ball.radius+=.4;
  const uniforms=still?null:placed(),like=sources[0].o;let table=null;
  const simple=set.plain&&sources.find(s=>s.plain.like)?.plain.like;
  if(set.plain){uniforms.parts={value:table=new Float32Array(PARTS*4*(simple?STREET:3))};if(!simple)mats.forEach(({plain:p},i)=>{if(p.look){table.set(p.look,i*12+8);table[i*12+7]=p.shade}else table[i*12+8]=1})}
  const mesh=set.mesh=new T.Mesh(made,set.plain?simple?crowd(simple,uniforms):common(uniforms):still?like.material:jointed(like.material,uniforms));mesh.matrixAutoUpdate=false;
  if(still)mesh.matrix=chassis.matrix;
  mesh.name='viens · '+(set.plain?'viss vienkāršais':like.material.name||like.name);mesh.userData.joined=mesh.userData.moves=true;
  mesh.receiveShadow=sources.some(s=>s.o.receiveShadow);mesh.castShadow=!!shadow;mesh.layers.mask=0;
  set.all=all;set.body=sources.reduce((n,s)=>s.cab?n:n+s.count,0);
  if(!still){
   const places=bones,follow=[...new Set(sources.map(s=>s.material.userData.follow).filter(Boolean))];
   mesh.onBeforeRender=(renderer,scene,camera)=>{
    place(places,uniforms,camera,group);for(let i=0;i<follow.length;i++)follow[i]();
    if(simple)for(let i=0;i<mats.length;i++)mats[i].plain.read(table,i*4*STREET);
    else if(table)for(let i=0;i<mats.length;i++){const m=mats[i].material;m.color.toArray(table,i*12);if(m.specular){table[i*12+3]=m.shininess;m.specular.toArray(table,i*12+4)}}
   };
  }
  if(shadow){
   const spots=placed(),places=shadow.bones,range=made.drawRange;
   mesh.customDepthMaterial=shading(spots,dark.some(s=>s.material.side===T.FrontSide));
   mesh.onBeforeShadow=(renderer,object,camera,lamp)=>{place(places,spots,lamp,group);range.start=all;range.count=order-all};
   mesh.onAfterShadow=()=>{range.start=0;range.count=set.now};
  }
  set.now=all;
 }
 const changed=s=>s.o.geometry!==s.geometry||s.geometry.attributes.position!==s.position||s.position.version!==s.version||s.geometry.index!==s.index||s.o.material!==s.material||s.o.parent!==s.parent||!s.wheel&&s.o.visible!==s.visible;
 function drawn(s,on){ // by itself or not
  const {o}=s;if(!masks.has(o))masks.set(o,{mask:o.layers.mask,cast:o.castShadow});
  const was=masks.get(o),caster=now.casters.includes(s);
  if(s.set)o.layers.mask=on?was.mask:0;
  if(caster)o.castShadow=on&&was.cast;
 }
 function release(){
  if(!now)return;
  for(const s of now.list){const was=masks.get(s.o);if(was){s.o.layers.mask=was.mask;s.o.castShadow=was.cast}}
  for(const {mesh,still} of now.sets){group.remove(mesh);mesh.geometry.dispose();if(!still)mesh.material.dispose();mesh.customDepthMaterial?.dispose()}
  now=null;resting=false;apart.clear();
 }
 function show(made){
  release();now=made;rough=true;
  for(const {mesh,sources} of made.sets){mesh.renderOrder=sources[0].o.renderOrder;mesh.layers.mask=1;mesh.visible=true;group.add(mesh)}
  for(const s of made.list)drawn(s,false);
 }
 /** This one is different now: its corners in the joined mesh fall into one point, and it is drawn by itself. */
 function part(s){
  const cut=(set,from)=>{const {index}=set.mesh.geometry,n=s.count;index.array.fill(index.array[from],from,from+n);index.addUpdateRange(from,n);index.needsUpdate=true};
  apart.set(s,true);drawn(s,true);
  if(s.set)cut(s.set,s.from);
  if(now.casters.includes(s))cut(now.sets.find(set=>set.mesh.castShadow),s.shadeFrom);
 }
 /** A joined car that is ready to be shown, or null while it is on its way to the card. One that has changed meanwhile is thrown away. */
 function arrive(){
  const {made,ready}=waiting;if(!ready())return;
  waiting=null;if(made.list.some(changed)){throwAway(made);quiet=0}else show(made);
 }
 /** Keeps what join() has made. */
 function take(made){
  steps=null;
  if(made.list.some(changed)){throwAway(made);quiet=0;return}
  if(!prepare){show(made);return}
  const set=new T.Group();for(const {mesh} of made.sets)set.add(mesh);
  waiting={made,ready:prepare(set)};
 }
 const forget=()=>{steps=null;if(waiting){throwAway(waiting.made);waiting=null}};
 const throwAway=made=>{for(const {mesh,still} of made.sets){mesh.geometry.dispose();if(!still)mesh.material.dispose();mesh.customDepthMaterial?.dispose()}};
 auto.dispose=()=>{forget();release();dispose()};
 return {
  get joined(){return !!now},
  /** Joins it for the first time, in small steps. */
  *steps(){const made=yield*join();show(made)},
  /** The same for a car that others drive: for `ms` at a time, in every frame until it is joined. */
  work(ms){
   if(now)return;if(waiting){arrive();return}
   steps??=join();const end=performance.now()+ms;
   do{const {done,value}=steps.next();if(done){take(value);return}}while(performance.now()<end);
  },
  /** While it is seen as a far car the joined one is off, and the old meshes are as they were, for far-car.js. */
  rest(on){
   if(!now||on===resting)return;resting=on;
   for(const {mesh} of now.sets)mesh.visible=!on;
   for(const s of now.list){if(on){const was=masks.get(s.o);if(was){s.o.layers.mask=was.mask;s.o.castShadow=was.cast}}else drawn(s,apart.has(s))}
  },
  update(dt){
   if(!now||resting)return;
   // By now the card has the joined car, so it need not keep the old one as well. The shapes of other cars are shared.
   if(prepare)rough=false;else if(rough){rough=false;for(const s of now.list)if(s.set)s.geometry.dispose()}
   for(const set of now.sets)if(set.still){
    set.now=inside.visible?set.all:set.body;set.mesh.visible=set.now>0;set.mesh.geometry.drawRange.count=set.now;
   }
   let more=false;
   for(const s of now.list)if(!apart.has(s)&&changed(s)){part(s);more=true}
   if(rims!==auto.fitted){rims=auto.fitted;quiet=0;forget();apart.set(auto,true)}
   if(more){quiet=0;forget()}
   if(!apart.size)return;
   for(const s of apart.keys())if(s.position){const p=s.o.geometry.attributes.position;if(s.latest!==p||s.seen!==p.version){s.latest=p;s.seen=p.version;quiet=0;forget()}}
   if((quiet+=dt)<QUIET)return;
   if(waiting){arrive();return}
   steps??=join();
   const end=performance.now()+SLICE;
   for(;;){
    const {done,value}=steps.next();
    if(done){take(value);return}
    if(performance.now()>=end)return;
   }
  },
  /** Back to the meshes it was made of. */
  release(){forget();release()}};
}
/** One material of every kind that a street car is joined with, for samples() in plain-car.js: `like` is one of its plain ones, `others` have shaders of their own. */
export function streetKinds(like,others){
 const uniforms={...placed(),parts:{value:new Float32Array(PARTS*4*STREET)}};
 return {seen:[crowd(like,uniforms),...others.map(m=>jointed(m,uniforms))],shades:[false,true].map(one=>shading(uniforms,one))};
}
