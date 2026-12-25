import * as T from 'three';
import {light,pick} from './device.js';
import {winter,december,rainy} from './season.js';
import {dimensions} from './vehicle-dimensions.js';
// Day, dusk and night. Every lit material reads one small shared uniform block:
// the street lamps come from a single light map of the whole town and the
// headlights are computed in the shader, so no material is ever recompiled and
// by day the extra work is one untaken branch.
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const BEAMS=pick(2,2,3);
/** hour 0..24, night 0..1, warm: the orange of dawn and dusk, ambient: brightness of unlit things,
 * sunset: 0 while the sun stands high, 1 on the horizon, up to 1.15 below it, moonrise 0..1 after that. */
export const sky={hour:13,night:0,warm:0,ambient:1,sunset:0,moonrise:0,version:0};
// [0] night, headlights in use, street lamps on, ambient   [1] lamp map origin and 1/size
// [2] warm, share of lit windows, stars, drift of the clouds in metres (light.js)    then for each beam: x,y,z,level and dx,dy,dz,-
// [SUN] direction of the sun and how low it is, written by light.js
export const SUN=3+BEAMS*2;
const SLOTS=SUN+1,state=new Float32Array(SLOTS*4);
state[3]=1;state[6]=state[7]=1;

/** Every material shares this very texture instead of a copy. */
class Shared extends T.DataTexture{clone(){return this}}
const lampMap=new Shared(new Uint16Array(2),1,1,T.RGFormat,T.HalfFloatType);
lampMap.magFilter=lampMap.minFilter=T.LinearFilter;
export const nightUniforms={nightState:{value:state},lampMap:{value:lampMap}};

/** Horizon colour, also used for the haze, in linear light. */
const dayAir=new T.Color(december?0xa3b0bd:winter?0xe4eaf0:rainy?0xaeb7be:0xd2dfe9),nightAir=new T.Color().setRGB(...(winter?[.060,.068,.088]:rainy?[.019,.021,.028]:[.014,.021,.042])),duskAir=new T.Color().setRGB(.62,.36,.22);
export function air(target){
 return target.copy(dayAir).lerp(nightAir,sky.night).lerp(duskAir,sky.warm*(winter?.35:rainy?.12:.55));
}

export function setHour(h){
 h=(h%24+24)%24;
 const night=1-smooth(5.5,7.5,h)*(1-smooth(19,21,h));
 sky.hour=h;sky.night=night;sky.warm=4*night*(1-night);sky.ambient=mix(1,winter?.21:.13,night);sky.version++;
 // The morning is the evening backwards.
 const evening=h<12?26.5-h:h;
 sky.sunset=Math.min(1.15,Math.max(0,(evening-17.5)/3));sky.moonrise=smooth(20.95,21.4,h<12?h+24:h)*(h<12?1-smooth(4.8,5.3,h):1);
 state[0]=night;state[2]=smooth(.45,.7,night);state[3]=sky.ambient;
 state[8]=sky.warm;state[10]=winter||rainy?0:smooth(.6,1,night);
 // Most people are at home in the evening and asleep after midnight.
 const late=h<12?h+24:h;
 state[9]=state[2]*(late<22?.42:mix(.42,.10,smooth(22,25,late))+.12*smooth(29,30,late));
}

/** Dipped headlights of up to three cars, the player first: [{x,y,z,dir,pitch,on}], y is the road. */
export function beams(list){
 let n=0;
 if(sky.night>0)for(const b of list){
  if(b.on===false)continue;if(n===BEAMS)break;
  const at=(3+n*2)*4,f=Math.sin(b.dir),g=-Math.cos(b.dir),p=b.pitch||0;
  const [width,h,d]=dimensions[b.kind]?.head??[.6,.66,2.15];
  state.set([b.x+f*d,b.y+h+Math.sin(p)*d,b.z+g*d,smooth(.2,.6,sky.night)*(typeof b.on==='number'?b.on:1),f*Math.cos(p),Math.sin(p),g*Math.cos(p),width],at);n++;
 }
 state[1]=n;
}

// --- street lamps -------------------------------------------------------
/** Heads of all street lamps, filled by props.js: {x,y,z,o}. A felled obstacle `o` switches its lamp off. */
export const lampHeads=[];
export const addLamp=(x,y,z,o)=>lampHeads.push({x,y,z,o});
const REACH=26,TEXEL=light?3:1.6;
let grid=null,burning=-1;
/** Light on the ground and height of the nearest lamp head, [light, height] per texel. */
export function bakeLamps(){
 if(!lampHeads.length)return null;
 if(!grid){
  let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;
  for(const {x,z} of lampHeads){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)}
  a-=REACH+4;b-=REACH+4;c+=REACH+4;d+=REACH+4;
  const w=Math.min(2048,Math.ceil((c-a)/TEXEL)),h=Math.min(2048,Math.ceil((d-b)/TEXEL));
  grid={x:a,z:b,w,h,sx:(c-a)/w,sz:(d-b)/h,data:new Uint16Array(w*h*2),glow:new Float32Array(w*h),best:new Float32Array(w*h)};
  lampMap.image={data:grid.data,width:w,height:h};
  state.set([a,b,1/(c-a),1/(d-b)],4);
 }
 const {x:X,z:Z,w,h,sx,sz,data,glow,best}=grid,half=T.DataUtils.toHalfFloat;
 data.fill(0);glow.fill(0);best.fill(0);
 for(const l of lampHeads){
  if(l.o?.down)continue;
  const tall=Math.max(3,l.o?.height||6),top=half(l.y);
  for(let j=Math.max(0,Math.floor((l.z-REACH-Z)/sz));j<=Math.min(h-1,(l.z+REACH-Z)/sz);j++)
   for(let i=Math.max(0,Math.floor((l.x-REACH-X)/sx));i<=Math.min(w-1,(l.x+REACH-X)/sx);i++){
    const d=Math.hypot(X+(i+.5)*sx-l.x,Z+(j+.5)*sz-l.z);if(d>=REACH)continue;
    const k=j*w+i,q=d/tall,e=(1-smooth(REACH*.55,REACH-2,d))/(1+q*q*1.05)**2+1e-4;
    glow[k]+=e;if(e>best[k]){best[k]=e;data[k*2+1]=top}
    data[k*2]=half(glow[k]);
   }
 }
 return grid;
}
export function lampLight(x,z){
 if(!grid)return 0;
 const i=Math.floor((x-grid.x)/grid.sx),j=Math.floor((z-grid.z)/grid.sz);
 return i<0||j<0||i>=grid.w||j>=grid.h?0:grid.glow[j*grid.w+i];
}
/** Call once a frame. Nothing happens by day or while no lamp changes. */
export function tendLamps(){
 if(!sky.night)return false;
 let sum=0;for(let i=0;i<lampHeads.length;i++)if(!lampHeads[i].o?.down)sum+=i+1;
 if(sum===burning)return false;
 burning=sum;
 if(bakeLamps())lampMap.needsUpdate=true;
 return true;
}

// --- shaders ------------------------------------------------------------
export const nightDeclare=`
#ifndef NIGHT_STATE
#define NIGHT_STATE
uniform vec4 nightState[${SLOTS}];
uniform sampler2D lampMap;
// Two dipped headlights: a wide carpet, a hot spot and a sharp upper edge that
// rises to the right. Returns the light at p, before the angle of the surface.
float headlight(vec3 p,int i){
 vec4 a=nightState[3+i*2];vec3 d=nightState[4+i*2].xyz,r=p-a.xyz;
 float f=dot(r,d);if(f<.25||f>95.)return 0.;
 vec3 side=normalize(vec3(-d.z,0.,d.x)),up=cross(side,d);
 float s=dot(r,side),v=dot(r,up)/f,sum=0.;
 for(int k=0;k<2;k++){
  float halfTrack=nightState[4+i*2].w;
  float u=(s+(k==0?halfTrack:-halfTrack))/f;
  float edge=v+.0105-clamp(u,0.,.22)*.24;
  float cut=1.-smoothstep(-.006,.006+.12/f,edge);
  float carpet=exp(-u*u*5.5)*mix(.62,1.,smoothstep(-.42,-.05,v));
  float spot=exp(-(u-.03)*(u-.03)*75.-(v+.022)*(v+.022)*700.);
  sum+=(carpet*.62+spot*1.75)*cut+.012*exp(-u*u*3.);
 }
 return a.w*sum/(1.+f*f*.0021)*(1.-smoothstep(58.,92.,f));
}
float headlights(vec3 p){
 float sum=0.;int n=int(nightState[0].y);
 for(int i=0;i<${BEAMS};i++){if(i>=n)break;sum+=headlight(p,i);}
 return sum;
}
float lampsAt(vec3 p){
 vec2 q=(p.xz-nightState[1].xy)*nightState[1].zw;
 if(q.x<=0.||q.y<=0.||q.x>=1.||q.y>=1.)return 0.;
 vec2 l=textureLod(lampMap,q,0.).rg;
 return l.r*nightState[0].z*(1.-smoothstep(-1.2,.5,p.y-l.g));
}
#endif
`;
const LAMP='vec3(1.,.64,.32)',BEAM=winter?'vec3(1.,.95,.86)':'vec3(1.,.94,.82)';
T.ShaderChunk.lights_pars_begin+=nightDeclare;
T.ShaderChunk.lights_fragment_begin+=`
#ifdef RE_Direct
 if(nightState[0].x>0.){
  vec3 spotted=cameraPosition-vViewPosition*mat3(viewMatrix);
  float lamps=lampsAt(spotted);
  if(lamps>0.){
   float over=dot(geometryNormal,viewMatrix[1].xyz);
   reflectedLight.directDiffuse+=lamps*(.42+.58*max(0.,over))*3.7*${LAMP}*BRDF_Lambert(material.diffuseColor);
  }
  int cars=int(nightState[0].y);
  for(int i=0;i<${BEAMS};i++){
   if(i>=cars)break;
   float e=headlight(spotted,i);
   if(e>.002){
    // The road is seen at a grazing angle and throws much of the light back.
    vec3 to=nightState[3+i*2].xyz-spotted;to=normalize(to)+vec3(0.,.42,0.);
    directLight.direction=normalize((viewMatrix*vec4(to,0.)).xyz);
    directLight.color=e*5.2*${BEAM};
    directLight.visible=true;
    RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
   }
  }
 }
#endif
`;
for(const id of ['lambert','phong','standard','physical','toon','basic'])Object.assign(T.ShaderLib[id].uniforms,nightUniforms);
// Unlit things follow the daylight. Whatever glows by itself opts out with the
// GLOW define or, as the mission markers do, by ignoring the haze.
T.ShaderLib.basic.fragmentShader=nightDeclare+T.ShaderLib.basic.fragmentShader.replace('vec3 outgoingLight = reflectedLight.indirectDiffuse;',`vec3 outgoingLight = reflectedLight.indirectDiffuse;
 #if defined( USE_FOG ) && ! defined( GLOW )
  outgoingLight*=nightState[0].w;
 #endif`);
/** Traffic signs throw the headlights straight back. */
export function reflective(material){
 material.customProgramCacheKey=()=>'reflective';
 material.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 board;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n board=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader='varying vec3 board;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   if(nightState[0].x>0.)outgoingLight=mix(outgoingLight,diffuseColor.rgb,clamp(headlights(board)*1.5+lampsAt(board)*.35,0.,1.));
   #include <opaque_fragment>`);
 };
 return material;
}
/** Some windows light up: `pane` is a constant number of the face, `inside` 1 on its glass. */
export const litWindow=(pane,inside)=>`
 if(nightState[2].y>0.){
  float chance=fract(sin(${pane}*91.345)*47453.545);
  if(chance<nightState[2].y){
   float kind=fract(chance*73.7);
   vec3 warmth=kind<.72?vec3(1.,.62,.27):kind<.92?vec3(1.,.80,.52):vec3(.42,.60,1.);
   totalEmissiveRadiance+=(${inside})*warmth*(.10+.95*pow(dot(diffuseColor.rgb,vec3(.33)),.6))*(.55+.6*fract(kind*17.));
  }
 }`;
/** Vertex code for that number: it must be `flat`, and the face's first corner has to come last in its triangles. */
export const paneNumber='fract(dot(floor((modelMatrix*vec4(position,1.)).xyz*8.),vec3(.1031,.27139,.41387)))';

// --- glowing points -----------------------------------------------------
const points=(limit,scene)=>{
 const pos=new Float32Array(limit*3),look=new Float32Array(limit*4),geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
 geo.setAttribute('look',new T.BufferAttribute(look,4).setUsage(T.DynamicDrawUsage));
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{scale:{value:600},level:{value:1}},
  vertexShader:`attribute vec4 look;uniform float scale;varying vec3 tint;
  void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);float far=-p.z;
   tint=look.rgb*(1.-smoothstep(260.,520.,far));
   // A little towards the eye, clear of the fitting itself.
   p.xyz*=1.-min(.5,.45/max(.5,length(p.xyz)));
   gl_Position=projectionMatrix*p;gl_PointSize=clamp(look.w*scale/max(.5,far),2.5,260.);
  }`,
  fragmentShader:`uniform float level;varying vec3 tint;
  void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;
   float a=pow(1.-d,3.)*.55+smoothstep(.22,.05,d);gl_FragColor=vec4(tint*a*level,1.);}`});
 const mesh=new T.Points(geo,material);mesh.frustumCulled=false;mesh.renderOrder=4;mesh.visible=false;scene.add(mesh);
 return {mesh,geo,pos,look,material};
};
/** Halos of the street lamps and of the lamps on cars. */
export function glows(scene){
 const town=points(Math.max(1,lampHeads.length),scene),cars=points(6*4,scene);
 const bulb=new T.Vector3();
 let drawn=-1;
 return (camera,height,list)=>{
  town.mesh.visible=state[2]>0;
  if(town.mesh.visible){
   if(drawn!==burning){
    drawn=burning;let n=0;
    for(const l of lampHeads)if(!l.o?.down){town.pos.set([l.x,l.y-.1,l.z],n*3);town.look.set([1,.72,.42,rainy?3.4:2.1],n*4);n++}
    town.geo.setDrawRange(0,n);town.geo.attributes.position.needsUpdate=town.geo.attributes.look.needsUpdate=true;
   }
   town.material.uniforms.level.value=state[2];town.material.uniforms.scale.value=height*1.05;
  }
  cars.mesh.visible=sky.night>.2&&list.length>0;
  if(!cars.mesh.visible)return;
  let n=0;
  for(const c of list.slice(0,6)){
   const f=Math.sin(c.dir),g=-Math.cos(c.dir),dx=camera.position.x-c.x,dz=camera.position.z-c.z,facing=(dx*f+dz*g)/Math.max(1,Math.hypot(dx,dz));
   const front=Math.max(0,facing)**2,back=Math.max(0,-facing);
   if(front<=.02&&back<=.05)continue;
   const size=dimensions[c.kind],oncoming=front>.02;
   // Golf IV: the stop bulb is above the smoked band, the tail bulb below it.
   const hatch=!oncoming&&c.kind==='golf'&&c.chassis;
   const [width,h,d]=oncoming?size?.head??[.62,.66,2.12]:size?.tail??[.62,.80,2.2];
   const off=oncoming?d:-d;
   for(const s of [-width,width]){
    if(hatch){
     // Use the sprung body for both the player and remote cars so the
     // glow stays on the lens even while braking or crossing a camber.
     bulb.set(Math.sign(s)*(c.braking?.614:.631),c.braking?.878:.749,c.braking?1.859:1.871);
     hatch.localToWorld(bulb).toArray(cars.pos,n*3);
    }else cars.pos.set([c.x+f*off-g*s,c.y+h+Math.sin(c.pitch)*off,c.z+g*off+f*s],n*3);
    if(oncoming)cars.look.set([front,front*.95,front*.84,2.6],n*4);
    else {const k=back*(c.braking?.85:.3);cars.look.set([k,k*.05,k*.03,c.braking?.75:.5],n*4)}
    n++;
   }
  }
  cars.geo.setDrawRange(0,n);cars.geo.attributes.position.needsUpdate=cars.geo.attributes.look.needsUpdate=true;
  cars.material.uniforms.level.value=smooth(.2,.6,sky.night);cars.material.uniforms.scale.value=height*1.05;
 };
}
/** The part of world.draw that belongs to the night. The nearest `others` light the road, a ghost replay does not. */
export function nightDrive(scene,ground,chassisOf){
 const halo=glows(scene);
 /** Without a `car` only the lamps and halos of the town are tended. */
 return (camera,height,car,pitch=0,others=[])=>{
  if(!sky.night){state[1]=0;halo(camera,height,[]);return}
  tendLamps();
  if(!car){state[1]=0;halo(camera,height,[]);return}
  const near=others.filter(o=>!o.ghost).map(o=>[Math.hypot(o.x-car.x,o.z-car.z),o]).filter(a=>a[0]<160).sort((a,b)=>a[0]-b[0]).map(a=>a[1]);
  const lift=(x,z,dir)=>Math.atan((ground(x+Math.sin(dir)*1.35,z-Math.cos(dir)*1.35)-ground(x-Math.sin(dir)*1.35,z+Math.cos(dir)*1.35))/2.7);
  const pose=(o,pitch)=>({kind:o.kind,x:o.x,y:ground(o.x,o.z),z:o.z,dir:o.dir,pitch,braking:o.braking,
   chassis:o.kind==='golf'?chassisOf?.(o):null});
  const list=[pose(car,pitch),...near.slice(0,5).map(o=>pose(o,lift(o.x,o.z,o.dir)))];
  beams(sky.night>.25?list.slice(0,BEAMS):[]);halo(camera,height,list);
 };
}
/** Brightness of the lamp glass for auto.update. */
export const lampGlass=()=>sky.night>.25?1.7:winter?1:.1;
