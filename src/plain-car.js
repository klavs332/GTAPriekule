// The cars of others on a phone. Every model has lamps, windows and rims with shaders of their own, 110 in all, and the card of a phone stops
// for up to a second at each one that is new. Here such a car gets a dozen that all models share, and they are built behind the loading screen,
// see samples(). Paint, tyres, the drawn bodies of the old Audis and the blur of the spokes stay as they were. Lamps still brake and shine, only without the drawing in their glass.
import * as T from 'three';
import {finish} from './car-finish.js';
import {silver} from './cast-wheels.js';
import {coachwork} from './bodywork.js';
import {sample} from './shader-work.js';
import {streetKinds} from './one-car.js';

/** Hides the part of a tyre that would come through the wing at full lock. `uniforms`: {into,arches}, see tucked() in cars.js. */
export function tuckedIn(material,uniforms){
 material.customProgramCacheKey=()=>'tucked';
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader='uniform mat4 into;varying vec3 hull;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n hull=(into*modelMatrix*vec4(position,1.)).xyz;');
  shader.fragmentShader='uniform vec4 arches;varying vec3 hull;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
   if(abs(hull.x)>.80&&hull.y>arches.z&&min(length(hull.zy-arches.xz),length(hull.zy-arches.yz))>arches.w)discard;`);
 };
 return material;
}
// How a surface answers: its own light, the reflection from the front, more of it at a glancing angle, and how blurred it is. After `coating` in car-finish.js.
const LOOK={matte:[1,0,0,4],alloy:[.46,.28,.32,2.5],chrome:[.19,.68,.27,1],mirror:[0,.72,0,.25],tail:[.91,.019,.1,1.75],blinker:[.67,.051,.16,1.7],clear:[.14,.37,1,1],
 black:[1,.013,.09,4],hardware:[.62,.07,.097,3.9],rotor:[.5,.1,.1,3.8],trim:[.86,.085,.43,1.5],lens:[.7,.05,.3,1.2]};
// What a lamp adds: the colour it burns in and how much of it at the brake, the beam and in reverse. Its glass by day where the material itself is black or white.
// White is for optics(): both ends in one piece, each burning in its own colour.
const RED=[1,.02,.005],WARM=[1,.92,.76],LAMPS=[
 [/optics/,[1,1,1],[2.8,.6,0]],
 [/stop/,RED,[1.4,0,0]],
 [/strip/,RED,[1.4,.2,0]],
 [/reverse/,WARM,[0,0,1.8],0xc8cacc],
 [/tail|bed|rear/,RED,[.85,.13,0],0x740a0e],
 [/reflector|projector/,WARM,[0,.26,0]],
 [/ring/,WARM,[0,1.1,0]],
 [/amber|turn/,WARM,[0,0,0],0xc4620e],
 [/signal|roof|corner/,WARM,[0,0,0]],
 [/headlight|lamp|lens/,WARM,[0,.9,0]]
];
const own=m=>m.customProgramCacheKey(),PLAIN=own(new T.Material());
/** The uniforms a material adds to its shader. */
function added(m){
 const shader={uniforms:{},vertexShader:'',fragmentShader:''};m.onBeforeCompile(shader,null);return shader.uniforms;
}
const dark=new T.Vector3();
/** Brake, beam and reverse of a lamp, whatever its model calls them. */
function currentOf(uniforms){
 const lights=Object.entries(uniforms).find(([k])=>/Lights$|^stopPower$|^lamps$/.test(k))?.[1];
 if(!lights)return {value:dark};
 if(lights.value.isVector3)return lights;
 const v=new T.Vector3();return {get value(){return v.set(lights.value.x,lights.value.y,0)}};
}
/** The one material for everything without a shader of its own here. It has four programs: with a picture or without, solid or see-through. */
function street({map=null,transparent=false,color=new T.Color(1,1,1),shininess=30,specular=0x303030}={},{look=LOOK.matte,tinted=false,burn=RED,power=[0,0,0],lights={value:dark},shines=false}={}){
 const m=finish(new T.MeshPhongMaterial({map,transparent,shininess,specular,side:T.DoubleSide,depthWrite:!transparent}),'street');
 m.color=color;m.defines={NO_SNOW:1};m.forceSinglePass=true;
 // Zeros only: what is set here stays set for the next material that has no such attribute.
 m.defaultAttributeValues={cavity:[0],color:[0,0,0,0]};
 const before=m.onBeforeCompile;
 m.customProgramCacheKey=()=>'street car';
 m.onBeforeCompile=(sh,r)=>{
  before.call(m,sh,r);
  Object.assign(sh.uniforms,{look:{value:new T.Vector4(...look)},burn:{value:new T.Vector3(...burn)},power:{value:new T.Vector3(...power)},current:lights,
   tinted:{value:tinted?1:0},shines:{value:shines?1:0}});
  // The colours of the corners are read here and not by three.js, which would build another program for them.
  sh.vertexShader='attribute vec4 color;uniform float tinted;varying vec4 tone;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n tone=mix(vec4(1.),color,tinted);');
  sh.fragmentShader='uniform vec4 look;uniform vec3 burn,power,current;uniform float shines;varying vec4 tone;\n'+sh.fragmentShader
   .replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor*=tone;')
   .replace('#include <emissivemap_fragment>',`
    #ifdef USE_MAP
     totalEmissiveRadiance*=mix(vec3(1.),sampledDiffuseColor.rgb,shines);
    #endif`);
 };
 return m;
}
const paintOf=color=>{const m=finish(new T.MeshPhongMaterial({shininess:430,specular:0x303030,side:T.DoubleSide}),'paint');m.color=color;m.defines={NO_SNOW:1};return m};
const glassOf=()=>{const m=finish(new T.MeshPhongMaterial({color:0x0a0f14,shininess:300,specular:0x777777,side:T.DoubleSide,transparent:true,depthWrite:false}),'glass');m.defines={NO_SNOW:1};return m};
const tyreOf=(m,uniforms)=>{const t=finish(tuckedIn(new T.MeshPhongMaterial({map:m.map,shininess:m.shininess,specular:m.specular,side:T.DoubleSide}),uniforms),'rubber');t.color=m.color;t.defines={NO_SNOW:1};return t};

/** Red at the tail and silver at the nose, where optics() of the old Audis draws its lamps. */
function tint(g){
 const {optic}=g.attributes,colour=new Float32Array(optic.count*4);
 for(let i=0;i<optic.count;i++)colour.set(optic.getZ(i)<2.5?[.62,.66,.7,1]:[.32,.01,.013,1],i*4);
 g.setAttribute('color',new T.BufferAttribute(colour,4));
}
/** The rims of the M4 and the G63 are black, and the M4 keeps its polished edges: how much of the silver is left. */
const dipped=(by=1)=>({key:'dip',uniforms:{rimDip:{value:by}},declare:'uniform float rimDip;\n',spun:'outgoingLight*=rimDip;',
 code:`
  #ifdef USE_COLOR
   outgoingLight*=mix(rimDip,1.,smoothstep(.12,.5,vColor.r));
  #else
   outgoingLight*=rimDip;
  #endif`});
/** Another material for `m`, or the same one where it is as good. */
function replaced(m,tinted){
 const key=own(m),role=/-finish-(\w+)/.exec(key)?.[1]||'',{map}=m,color=m.color;
 // Rust and the drawing of a boss lie on the paint and are worth their shaders.
 if(m.userData.dressed||/^coachwork/.test(key))return m;
 if(m.isMeshPhongMaterial&&key===PLAIN&&!map&&!tinted&&!m.transparent&&!m.alphaTest&&m.side===T.DoubleSide&&!m.emissive.getHex()&&m.defines?.NO_SNOW&&Object.keys(m.defines).length===1&&!/lamp|tail|rear/.test(m.name))return m;
 if(role==='paint'||m.userData.body==='paint'||/carbon/.test(key))return paintOf(color);
 const uniforms=added(m);
 if(uniforms.rimForm){
  const spun='SPUN' in m.defines,r=silver({name:m.name,vertexColors:m.vertexColors&&!spun,userData:{steel:/-steel/.test(key)&&(spun?color.getHex():1)}},dipped(/m4-rim/.test(key)?spun?.62:.1:/g63-rim/.test(key)?.13:1),uniforms.rimForm,uniforms.rimFace.value,spun);
  r.color=color;return r;
 }
 if(uniforms.arches&&map)return tyreOf(m,uniforms);
 if(m.transparent&&(role==='glass'||m.name==='glass'||/glass/.test(key)))return glassOf();
 const flat=m.isMeshBasicMaterial,what=(key===PLAIN?'':key)+' '+m.name,lights=currentOf(uniforms),lit=lights.value!==dark||m.emissive?.getHex()||/^(lamp|tail|rear|led|facet)$/.test(m.name);
 const lamp=lit&&LAMPS.find(([word])=>word.test(what.toLowerCase())),[,burn,power,glass]=lamp||[];
 const look=LOOK[role]||(uniforms.clouds?LOOK.trim:role==='glass'||/lens|projector/i.test(m.name)?LOOK.lens:lamp?LOOK.lens:LOOK.matte);
 const made=street({map,transparent:m.transparent||m.alphaTest>0,color:glass&&lights.value!==dark&&!map?new T.Color(glass):color,shininess:flat?8:m.shininess??30,specular:flat?0x080808:m.specular??0x303030},
  {look,tinted,burn,power:lights.value===dark?undefined:power,lights,shines:!!m.emissiveMap||!!map});
 made.opacity=m.opacity;
 if(flat&&map)made.emissive.setScalar(.3); // a number plate has a lamp of its own
 if(m.polygonOffset)Object.assign(made,{polygonOffset:true,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits});
 // Some models light their lamps by these, and go on doing so with the material they know.
 if(!flat&&m.emissive){made.emissive=m.emissive;Object.defineProperty(made,'emissiveIntensity',{get:()=>m.emissiveIntensity})}
 return made;
}
/**
 * Gives a finished car the shared materials. The old one stays in userData.base: far-car.js decides by it what a car needs from afar,
 * and cars.js throws its pictures away with the car.
 */
export function simplify(group){
 const made=new Map(),change=(m,tinted)=>{
  const key=m.uuid+tinted;
  if(!made.has(key)){
   const n=replaced(m,tinted);
   if(n!==m){n.name=m.name;n.userData={...m.userData,...n.userData,base:m};n.forceSinglePass=true}
   made.set(key,n);
  }
  return made.get(key);
 };
 group.traverse(o=>{
  // The shadow under a car has the same material as those of all others.
  if(!o.isMesh||o.userData.underglow||Array.isArray(o.material))return;
  if(o.userData.contactShadow){o.material.defines={};return}
  const {material:m,geometry:g}=o,ends=g.attributes.optic&&/-optics$/.test(own(m)),n=change(m,!!(m.vertexColors&&g.attributes.color||ends));
  if(ends&&!g.attributes.color)tint(g);
  o.material=n;
 });
}
/** One of each for the scene, so that all of them are built before the drive. */
export function samples(){
 const map=new T.DataTexture(new Uint8Array([128,0,0,255]),1,1),grey=new T.Color(0x808080),form={value:new T.Vector3(.2,.1,0)},face=new Float32Array(12);
 const list=[paintOf(grey),glassOf(),tyreOf({map,shininess:8,specular:0x111111,color:grey},{into:{value:new T.Matrix4()},arches:{value:new T.Vector4()}}),
  Object.assign(new T.MeshPhongMaterial({side:T.DoubleSide}),{defines:{NO_SNOW:1}})];
 for(const transparent of [false,true])for(const picture of [null,map])list.push(street({map:picture,transparent}));
 for(const steel of [0,1])for(const [vertexColors,spun] of [[true,false],[false,true],...steel?[]:[[false,false]]])list.push(silver({vertexColors,userData:{steel}},dipped(),form,face,spun));
 map.needsUpdate=true;for(const glass of [false,true])list.push(coachwork([map,map],{glass,lights:{value:new T.Vector2()}}));
 // The disc of the turning spokes has an alpha in the colours of its corners, and so have the rims of the Volvo and the vans.
 const clear=[...list.filter(m=>'SPUN' in m.defines),silver({vertexColors:true,userData:{}},dipped(),form,face)];list.push(clear.at(-1));
 // Joined, as they are close by: the wheels turn in one mesh, so tyres and rims need another shader for that.
 const {seen,shades}=streetKinds(list.find(m=>m.customProgramCacheKey()==='street car'),list.filter(m=>!/^coachwork/.test(m.customProgramCacheKey())&&(m.map||/-dip/.test(m.customProgramCacheKey()))));
 for(const m of seen)if(m.vertexColors)clear.push(m); // joined colours always have an alpha, see gather()
 list.push(...seen);
 return list.map((m,i)=>{
  m.forceSinglePass=true;const s=sample(m,'auto '+i);if(clear.includes(m))s.geometry.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(12),4));
  const shade=shades[seen.indexOf(m)];if(shade){s.customDepthMaterial=shade;s.userData.casts=true;s.userData.moves=true}
  return s;
 });
}
