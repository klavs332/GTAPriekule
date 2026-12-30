import * as T from 'three';
import {light,medium,pick,ultra} from './device.js';
import {winter,december,rainy} from './season.js';
import {lampPlaces} from './lamp-places.js';
import {town} from './town.js';
import {KEEP,lampCode,lampColours,lampKind,lampLists,lampShade,windowGlow,indoors,writeLists} from './lamp-light.js';
import {frostCode} from './frost.js';
import {BEAMS,RAIN,SUN,gloom,veer} from './gloom.js';
import {beamCode,beamTint,glowCode,headlightShadow} from './beam-light.js';
export {RAIN,SUN,gloom,veer};
// Day, dusk and night. Every lit material reads one small shared uniform block:
// the street lamps come from a single light map of the whole town and the
// headlights are computed in the shader, so no material is ever recompiled and
// by day the extra work is one untaken branch.
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
/** hour 0..24, night 0..1, warm: the orange of dawn and dusk, ambient: brightness of unlit things,
 * sunset: 0 while the sun stands high, 1 on the horizon, up to 1.15 below it, moonrise 0..1 after that. */
export const sky={hour:13,night:0,warm:0,ambient:1,sunset:0,moonrise:0,version:0,
 /** 0 dry .. 1: how far the rain clouds have closed the sky, and how wet the streets are. */
 rain:rainy?1:0,wet:rainy?1:0,
 /** What falls (1 is a shower, a storm brings up to 1.5) and how much it hides far away. */
 fall:rainy?1:0,veil:rainy?1:0,
 /** 0..1, on computers only, see climate.js: morning fog, wind beyond the usual breeze, a thunderstorm, the rainbow, and the lightning of this moment (storm.js). */
 mist:0,wind:0,storm:0,bow:0,flash:0};
// [0] night, headlights in use, street lamps on, ambient   [1] lamp map origin and 1/size
// [2] warm, share of lit windows, stars, drift of the clouds in metres (light.js)    then for each beam: x,y,z,level and dx,dy,dz,half the track
// [SUN] direction of the sun and how low it is, written by light.js
// [LOOK] colour of each beam 0..1 and whether the first one throws shadows   [LISTS] see lamp-light.js
// on computers also [TAILS] x,y,z,level of the red lamps of each car and [POLICE] x,y,z,level and way of two blue ones
export const LOOK=SUN+1,LISTS=SUN+2;
// [RAIN] the weather, see gloom.js
const RICH=!light&&!medium,TAILS=RAIN+1,POLICE=TAILS+BEAMS;
const SLOTS=RICH?POLICE+4:RAIN+1,state=new Float32Array(SLOTS*4);
state[3]=1;state[6]=state[7]=1;

/** Every material shares this very texture instead of a copy. */
class Shared extends T.DataTexture{clone(){return this}}
const lampMap=new Shared(new Uint16Array(ultra?4:2),1,1,ultra?T.RGBAFormat:T.RGFormat,T.HalfFloatType);
lampMap.magFilter=lampMap.minFilter=T.LinearFilter;
export const nightUniforms={nightState:{value:state},lampMap:{value:lampMap}};

/** Horizon colour, also used for the haze, in linear light. */
const dayAir=new T.Color(december?0xa3b0bd:winter?0xe4eaf0:0xd2dfe9),nightAir=new T.Color().setRGB(...(winter?[.060,.068,.088]:[.014,.021,.042])),duskAir=new T.Color().setRGB(.62,.36,.22);
const rainAir=new T.Color(0xaeb7be),rainNight=new T.Color().setRGB(.019,.021,.028),mixed=new T.Color();
export function air(target){
 return target.copy(dayAir).lerp(rainAir,sky.rain).lerp(mixed.copy(nightAir).lerp(rainNight,sky.rain),sky.night).lerp(duskAir,sky.warm*(winter?.35:mix(.55,.12,sky.rain)));
}

export function setHour(h){
 h=(h%24+24)%24;
 const night=1-smooth(5.5,7.5,h)*(1-smooth(19,21,h));
 sky.hour=h;sky.night=night;sky.warm=4*night*(1-night);sky.ambient=mix(1,winter?.21:.13,night);sky.version++;
 // The morning is the evening backwards.
 const evening=h<12?26.5-h:h;
 sky.sunset=Math.min(1.15,Math.max(0,(evening-17.5)/3));sky.moonrise=smooth(20.95,21.4,h<12?h+24:h)*(h<12?1-smooth(4.8,5.3,h):1);
 state[0]=night;state[2]=smooth(.45,.7,night);state[3]=sky.ambient;
 state[8]=sky.warm;state[10]=winter?0:smooth(.6,1,night)*(1-sky.rain)*(1-.85*sky.mist);
 state[RAIN*4]=sky.rain;state[RAIN*4+1]=december?.6*night:sky.wet;state[RAIN*4+2]=sky.fall; // the December streets are damp, at night the lamps show in them
 // Most people are at home in the evening and asleep after midnight.
 const late=h<12?h+24:h;
 state[9]=state[2]*(late<22?.42:mix(.42,.10,smooth(22,25,late))+.12*smooth(29,30,late));
}

/** The weather of this moment where there are only showers, see weather.js. */
export function setRain(rain,wet){sky.rain=sky.veil=rain;sky.fall=smooth(.45,1,rain);sky.wet=wet;setHour(sky.hour)}
/** The same with all that climate.js knows. Clouds alone take little of the view, water in the air does. */
export function setWeather({clouds,fall,wet,mist,wind,storm,bow}){
 Object.assign(sky,{rain:clouds,fall,wet,mist,wind,storm,bow,veil:Math.min(1,Math.max(.35*clouds,fall))});setHour(sky.hour);
}
/** How wet the streets are, and how much of the rain is falling. */
export const wetness=()=>state[RAIN*4+1],falling=()=>state[RAIN*4+2];

/** Blue lights of the police that flash right now: [{x,y,z,dx,dz,level}]. */
export function blueLights(list){
 if(!RICH)return;
 state[POLICE*4+3]=state[POLICE*4+11]=0; // no level, no light
 for(let i=0;i<Math.min(2,list.length);i++){
  const {x,y,z,dx,dz,level}=list[i],at=(POLICE+i*2)*4;
  state[at]=x;state[at+1]=y;state[at+2]=z;state[at+3]=level;state[at+4]=dx;state[at+5]=dz;
 }
}

/** Dipped headlights of up to three cars, the player first: [{x,y,z,dir,pitch,on}], y is the road. */
export function beams(list){
 let n=0;
 if(sky.night>0)for(const b of list){
  if(b.on===false)continue;if(n===BEAMS)break;
  const at=(3+n*2)*4,f=Math.sin(b.dir),g=-Math.cos(b.dir),p=b.pitch||0;
  const [width,h,d]=lampPlaces(b.kind).head;
  state.set([b.x+f*d,b.y+h+Math.sin(p)*d,b.z+g*d,smooth(.2,.6,sky.night)*(typeof b.on==='number'?b.on:1),f*Math.cos(p),Math.sin(p),g*Math.cos(p),width],at);
  state[LOOK*4+n]=beamTint[b.kind]??.3;
  if(RICH){
   const {tail,stop}=lampPlaces(b.kind),[,th,td]=b.braking?stop:tail;
   state.set([b.x-f*td,b.y+th-Math.sin(p)*td,b.z-g*td,smooth(.2,.6,sky.night)*(b.braking?1:.22)],(TAILS+n)*4);
  }
  n++;
 }
 state[1]=n;
}

// --- street lamps -------------------------------------------------------
/** Heads of all street lamps, filled by props.js: {x,y,z,o}. A felled obstacle `o` switches its lamp off. */
export const lampHeads=[];
export const addLamp=(x,y,z,o)=>lampHeads.push({x,y,z,o});
const REACH=ultra?32:26,TEXEL=light?3:1.6,DEEP=ultra?4:2;
let grid=null,burning=0,shades=null,lit=null; // burning counts the changes, lit is what burned at the last one
/** Light on the ground and height of the nearest lamp head, [light, height] per texel. */
export function bakeLamps(around=null){
 if(!lampHeads.length)return null;
 if(!grid){
  let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;
  for(const {x,z} of lampHeads){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)}
  a-=REACH+4;b-=REACH+4;c+=REACH+4;d+=REACH+4;
  const w=Math.min(2048,Math.ceil((c-a)/TEXEL)),h=Math.min(2048,Math.ceil((d-b)/TEXEL));
  grid={x:a,z:b,w,h,sx:(c-a)/w,sz:(d-b)/h,rows:h,glow:new Float32Array(w*h),best:new Float32Array(w*h)};
  if(ultra){
   lampLists(grid,lampHeads.length);grid.whole=new Float32Array(w*h);
   state.set([grid.across,grid.cellsAt,grid.lampsAt,h/grid.rows],LISTS*4);
   shades=lampShade(lampHeads,grid,town.buildings,REACH);grid.homes=windowGlow(grid,town.buildings);grid.rims=indoors(grid,town.buildings);
  }
  grid.data=new Uint16Array(w*grid.rows*DEEP);
  lampMap.image={data:grid.data,width:w,height:grid.rows};
  state.set([a,b,1/(c-a),1/(grid.sz*grid.rows)],4);
 }
 const {x:X,z:Z,w,h,sx,sz,data,glow,best,whole}=grid,half=T.DataUtils.toHalfFloat;
 // Around one lamp only, or the whole town.
 const from=around?[around.x-REACH,around.z-REACH]:[-Infinity,-Infinity],to=around?[around.x+REACH,around.z+REACH]:[Infinity,Infinity];
 const I0=Math.max(0,Math.floor((from[0]-X)/sx)),J0=Math.max(0,Math.floor((from[1]-Z)/sz)),I1=Math.min(w-1,Math.floor((to[0]-X)/sx)),J1=Math.min(h-1,Math.floor((to[1]-Z)/sz));
 for(let j=J0;j<=J1;j++){
  const a=j*w+I0,b=j*w+I1+1;data.fill(0,a*DEEP,b*DEEP);glow.fill(0,a,b);best.fill(0,a,b);whole?.fill(0,a,b);
 }
 // The larger map can put a lamp between samples more than 5 m apart.
 // Add the rectangular texel's spatial variance to the light footprint.
 const variance=(sx*sx+sz*sz)/12;
 for(let n=0;n<lampHeads.length;n++){
  const l=lampHeads[n],shade=shades?.[n];
  if(l.o?.down)continue;
  const radius=Math.sqrt(Math.max(3,l.o?.height||6)**2+variance),top=half(l.y);
  for(let j=Math.max(J0,Math.floor((l.z-REACH-Z)/sz));j<=Math.min(J1,(l.z+REACH-Z)/sz);j++)
   for(let i=Math.max(I0,Math.floor((l.x-REACH-X)/sx));i<=Math.min(I1,(l.x+REACH-X)/sx);i++){
    const d=Math.hypot(X+(i+.5)*sx-l.x,Z+(j+.5)*sz-l.z);if(d>=REACH)continue;
    const k=j*w+i,q=d/radius,e=(1-smooth(REACH*.55,REACH-2,d))/(1+q*q*1.05)**2+1e-4;
    if(shade){
     whole[k]+=e;
     if(!shade.open[(j-shade.j0)*shade.w+i-shade.i0])continue; // in the shade of a house
    }
    glow[k]+=e;if(e>best[k]){best[k]=e;data[k*DEEP+1]=top}
    data[k*DEEP]=half(glow[k]);
   }
 }
 if(ultra){
  const {homes}=grid;
  for(let j=J0;j<=J1;j++)for(let k=j*w+I0;k<=j*w+I1;k++){if(whole[k])data[k*4+2]=half(glow[k]/whole[k]);if(homes[k])data[k*4+3]=half(homes[k])}
  for(const [k,...near] of grid.rims){
   let sum=0,lamp=0,n=0;for(const m of near){lamp+=homes[m];if(whole[m]){sum+=glow[m]/whole[m];n++}}
   if(n)data[k*4+2]=half(sum/n);data[k*4+3]=half(lamp/near.length);
  }
  writeLists(grid,lampHeads,REACH);
 }
 return grid;
}
export function lampLight(x,z){
 if(!grid)return 0;
 const i=Math.floor((x-grid.x)/grid.sx),j=Math.floor((z-grid.z)/grid.sz);
 return i<0||j<0||i>=grid.w||j>=grid.h?0:grid.glow[j*grid.w+i];
}
/** Call once a frame. Nothing happens by day or while no lamp changes. `early` works it out ahead of the night. */
export function tendLamps(early=false){
 if(!sky.night&&!early)return false;
 const n=lampHeads.length;let changed=0,one=null;
 if(lit?.length!==n)lit=new Uint8Array(n).fill(2);
 for(let i=0;i<n;i++){const on=lampHeads[i].o?.down?0:1;if(lit[i]!==on){lit[i]=on;changed++;one=lampHeads[i]}}
 if(!changed)return false;
 burning++;
 if(bakeLamps(ultra&&changed===1?one:null))lampMap.needsUpdate=true;
 return true;
}

// --- shaders ------------------------------------------------------------
/**
 * What a smooth road gives back of the lamps, the oncoming headlights and the red ones ahead.
 * `from` is the way to the eye, `up` the surface in the world and `polish` 0 matt to 1 worn smooth or icy.
 */
const GLOSS=ultra?`
vec3 nightGloss(vec3 p,vec3 from,vec3 up,float polish){
 float flat_=pow(1.-clamp(dot(from,up),0.,1.),5.),sharp=mix(26.,190.,polish);vec3 sum=vec3(0.),way;vec2 q;vec4 ids;
 if(lampSquare(p,q,ids)){
  float open=textureLod(lampMap,q,0.).b;
  for(int k=0;k<${KEEP};k++){
   if(ids[k]<0.)break;
   vec3 e=lampRay(ids[k],p,way);
   if(e.r>.002){vec3 h=normalize(way+from);sum+=e*open*(.04+.96*flat_)*pow(max(0.,dot(h,up)),sharp)*sharp*.035;}
  }
 }
 int cars=int(nightState[0].y);
 for(int i=0;i<${BEAMS};i++){
  if(i>=cars)break;
  if(i>0){
   float e=headlight(p,i);
   if(e>.002){vec3 h=normalize(normalize(nightState[3+i*2].xyz-p)+from);sum+=beamColour(i)*e*(.05+flat_)*2.2*pow(max(0.,dot(h,up)),sharp*.6);}
  }
  vec4 t=nightState[${TAILS}+i];vec3 r=t.xyz-p;float d2=dot(r,r);
  float behind=dot(r,nightState[4+i*2].xyz);
  // They look back: the road ahead of them only sees the car in between.
  if(d2<900.&&behind>0.){vec3 h=normalize(normalize(r)+from);sum+=vec3(1.,.035,.012)*t.w*smoothstep(0.,.35,behind*inversesqrt(d2))*(.04+flat_)*pow(max(0.,dot(h,up)),sharp)*8./(1.+d2*.05);}
 }
 return sum*polish;
}
`:'';
export const nightDeclare=`
#ifndef NIGHT_STATE
#define NIGHT_STATE
uniform vec4 nightState[${SLOTS}];
uniform sampler2D lampMap;
${beamCode({look:LOOK,first:3,fine:ultra})}
${ultra?'':`// Two dipped headlights: a wide carpet, dim light far to both sides, a hot spot and a sharp upper edge that
// rises to the right. Returns the light at p, before the angle of the surface.
float headlight(vec3 p,int i){
 vec4 a=nightState[3+i*2];vec3 d=nightState[4+i*2].xyz,r=p-a.xyz;
 float f=dot(r,d);if(f<.25||f>95.)return 0.;
 vec3 side=normalize(vec3(-d.z,0.,d.x)),up=cross(side,d);
 float s=dot(r,side),v=dot(r,up)/f,sum=0.;
 for(int k=0;k<2;k++){
  float halfTrack=nightState[4+i*2].w;
  float u=(s+(k==0?halfTrack:-halfTrack))/f;
  float edge=v+.0105-clamp(u,0.,.42)*.27;
  float cut=1.-smoothstep(-.006,.006+.12/f,edge);
  float carpet=exp(-u*u*5.5)*mix(.62,1.,smoothstep(-.42,-.05,v));
  float spill=.17/(1.+u*u*(u<0.?3.2:1.7));
  float spot=exp(-(u-.03)*(u-.03)*75.-(v+.022)*(v+.022)*700.);
  sum+=(carpet*.55+spill+spot*1.75)*cut+spill*.14*exp(-max(0.,v)*3.);
 }
 return a.w*sum/(1.+f*f*.0021)*(1.-smoothstep(58.,92.,f));
}`}
float headlights(vec3 p){
 float sum=0.;int n=int(nightState[0].y);
 for(int i=0;i<${BEAMS};i++){if(i>=n)break;sum+=headlight(p,i);}
 return sum;
}
float signBeam(vec3 p){
 vec3 d=nightState[4].xyz,r=p-nightState[3].xyz;float f=dot(r,d);
 if(nightState[0].y<.5||f<1.||f>190.)return 0.;
 float u=(r.z*d.x-r.x*d.z)/f,v=(r.y-d.y*f)/f;
 return nightState[3].w*exp(-u*u*3.4-max(0.,v)*2.2)*(1.-smoothstep(60.,190.,f))*(.3+.7*smoothstep(2.,16.,f));
}
float lampsAt(vec3 p){
 vec2 q=(p.xz-nightState[1].xy)*nightState[1].zw;
 if(q.x<=0.||q.y<=0.||q.x>=1.||q.y>=${ultra?`nightState[${LISTS}].w`:'1.'})return 0.;
 vec2 l=textureLod(lampMap,q,0.).rg;
 return l.r*nightState[0].z*(1.-smoothstep(-1.2,.5,p.y-l.g));
}
${ultra?lampCode({lists:LISTS,reach:REACH}):''}
${RICH?glowCode({tails:TAILS,police:POLICE,count:BEAMS}):''}
${GLOSS}
#endif
`;
const LAMP='vec3(1.,.64,.32)';
T.ShaderChunk.lights_pars_begin+=nightDeclare+(winter?frostCode:'');
T.ShaderChunk.lights_fragment_begin+=`
#ifdef RE_Direct
 if(nightState[0].x>0.){
  vec3 spotted=cameraPosition-vViewPosition*mat3(viewMatrix);
  ${ultra?`
  vec2 lampAt;vec4 lampIds;
  vec3 facing=geometryNormal*mat3(viewMatrix);
  float homes=nightState[2].y*lampHere(spotted+facing*.6).a;
  if(homes>.002)reflectedLight.directDiffuse+=homes*vec3(1.,.60,.27)*${winter?'1.5':'3.4'}*(.22+.78*max(0.,facing.y))*BRDF_Lambert(material.diffuseColor);
  if(lampSquare(spotted,lampAt,lampIds)){
   // How much of the lamps the houses leave over, a step in front of a wall.
   float open=textureLod(lampMap,lampAt+facing.xz*1.3*nightState[1].zw,0.).b;
   if(open>.01)for(int k=0;k<${KEEP};k++){
    if(lampIds[k]<0.)break;
    vec3 way,e=lampRay(lampIds[k],spotted,way)*open*${winter?'2.3':'4.2'};
    if(e.r>.004){
     directLight.direction=normalize((viewMatrix*vec4(way,0.)).xyz);
     directLight.color=e;directLight.visible=true;
     RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
     // What the ground and the leaves around pass on.
     reflectedLight.directDiffuse+=e*.10*BRDF_Lambert(material.diffuseColor);
    }
   }
  }`:`
  float lamps=lampsAt(spotted);
  if(lamps>0.){
   float over=dot(geometryNormal,viewMatrix[1].xyz);
   reflectedLight.directDiffuse+=lamps*(.42+.58*max(0.,over))*3.7*${LAMP}*BRDF_Lambert(material.diffuseColor);
  }`}
  int cars=int(nightState[0].y);
  for(int i=0;i<${BEAMS};i++){
   if(i>=cars)break;
   float e=headlight(spotted,i);
   ${ultra?`float rim=beamRim;
   #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2
    if(i==0&&e>.002&&nightState[${LOOK}].w>.5&&receiveShadow)
     e*=sunShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,directionalLightShadows[1].shadowBias,vDirectionalShadowCoord[1],1.);
   #endif`:''}
   if(e>.002){
    // The road is seen at a grazing angle and throws much of the light back.
    vec3 to=normalize(nightState[3+i*2].xyz-spotted);
    ${ultra?`// Small stones and dents still turn towards the lamp or away from it.
    e*=1.+clamp(dot(normal-nonPerturbedNormal,(viewMatrix*vec4(to,0.)).xyz)*4.,-.7,1.);`:''}
    to+=vec3(0.,.42,0.);
    directLight.direction=normalize((viewMatrix*vec4(to,0.)).xyz);
    directLight.color=e*${ultra?(winter?'2.4':'5.6')+'*mix(beamColour(i),vec3(.62,.82,1.3),min(.55,rim*.35)*nightState['+LOOK+'][i])':(winter?'3.6':'5.2')+'*beamColour(i)'};
    directLight.visible=true;
    RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
   }
  }
  ${RICH?`reflectedLight.directDiffuse+=carGlow(spotted,geometryNormal*mat3(viewMatrix))*${winter?'1.3':'2.8'}*BRDF_Lambert(material.diffuseColor);`:''}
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
/** Traffic signs throw the headlights straight back, so they shine from afar for whoever sits behind the lamps. */
export function reflective(material){
 material.customProgramCacheKey=()=>'reflective';
 material.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 board;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n board=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader='varying vec3 board;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   if(nightState[0].x>0.)outgoingLight=mix(outgoingLight,diffuseColor.rgb,clamp(headlights(board)*1.5+signBeam(board)*.72+lampsAt(board)*.35,0.,1.));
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
/** The colour of the lamp itself, paler than its light, and the width of the halo. Christmas lights draw their own. */
const haloOf=l=>{const kind=lampKind(l.o),[r,g,b]=lampColours[kind];return kind===3?[0,0,0,0]:[.25+.75*r,.25+.75*g,.25+.75*b,1.9]};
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
    for(const l of lampHeads)if(!l.o?.down){town.pos.set([l.x,l.y-.1,l.z],n*3);town.look.set(ultra?haloOf(l):[1,.72,.42,2.1],n*4);n++}
    town.geo.setDrawRange(0,n);town.geo.attributes.position.needsUpdate=town.geo.attributes.look.needsUpdate=true;
   }
   town.material.uniforms.level.value=state[2];town.material.uniforms.scale.value=height*1.05*(1+.6*sky.rain);
  }
  cars.mesh.visible=sky.night>.2&&list.length>0;
  if(!cars.mesh.visible)return;
  let n=0;
  for(let i=0;i<list.length&&i<6;i++){
   const c=list[i],f=Math.sin(c.dir),g=-Math.cos(c.dir),dx=camera.position.x-c.x,dz=camera.position.z-c.z,facing=(dx*f+dz*g)/Math.max(1,Math.hypot(dx,dz));
   const front=Math.max(0,facing)**2,back=Math.max(0,-facing);
   if(front<=.02&&back<=.05)continue;
   const places=lampPlaces(c.kind),oncoming=front>.02;
   const [width,h,d]=oncoming?places.head:c.braking?places.stop:places.tail;
   const off=oncoming?d:-d;
   for(let side=-1;side<2;side+=2){
    const s=side*width,p=n*3,l=n*4;
    if(c.chassis){
     // Use the sprung body for both the player and remote cars so the
     // glow stays on the lens even while braking or crossing a camber.
     bulb.set(s,h,-off);
     c.chassis.localToWorld(bulb).toArray(cars.pos,p);
    }else {cars.pos[p]=c.x+f*off-g*s;cars.pos[p+1]=c.y+h+Math.sin(c.pitch)*off;cars.pos[p+2]=c.z+g*off+f*s}
    const k=oncoming?front:back*(c.braking?.85:.3),look=cars.look;
    look[l]=k;look[l+1]=k*(oncoming?.95:.05);look[l+2]=k*(oncoming?.84:.03);look[l+3]=oncoming?2.6:c.braking?.75:.5;
    n++;
   }
  }
  cars.geo.setDrawRange(0,n);cars.geo.attributes.position.needsUpdate=cars.geo.attributes.look.needsUpdate=true;
  cars.material.uniforms.level.value=smooth(.2,.6,sky.night);cars.material.uniforms.scale.value=height*1.05;
 };
}
const NONE=[],NOSE=.25; // metres from the lamp glass to clear the car's own nose, which must not shade the road
/** The part of world.draw that belongs to the night. The nearest `others` light the road, a ghost replay does not.
 * `haze` draws the headlights in the air (beam-haze.js). */
export function nightDrive(scene,ground,chassisOf,haze=null){
 const halo=glows(scene),shadow=ultra?headlightShadow(scene):null,eye=new T.Vector3(),ahead=new T.Vector3();
 // The car itself and the five nearest others, the same six objects in every frame.
 const poses=Array.from({length:6},()=>({kind:'',x:0,y:0,z:0,dir:0,pitch:0,braking:false,chassis:null})),list=[],near=[],away=new Float64Array(6);
 const pose=(o,pitch)=>{
  const p=poses[list.length];p.kind=o.kind;p.x=o.x;p.y=ground(o.x,o.z);p.z=o.z;p.dir=o.dir;p.pitch=pitch;p.braking=o.braking;
  p.chassis=chassisOf?.(o)??null;list.push(p);
 };
 const lift=o=>{const f=Math.sin(o.dir)*1.35,g=-Math.cos(o.dir)*1.35;return Math.atan((ground(o.x+f,o.z+g)-ground(o.x-f,o.z-g))/2.7)};
 if(ultra)tendLamps(true); // takes a moment, so not at dusk
 /** Without a `car` only the lamps and halos of the town are tended. */
 return (camera,height,car,pitch=0,others=[],headlights=true)=>{
  if(!sky.night||!car){if(sky.night)tendLamps();state[1]=state[LOOK*4+3]=0;shadow?.aim(null);haze?.(null);halo(camera,height,[]);return}
  tendLamps();
  near.length=list.length=0;
  for(const o of others){
   const d=(o.x-car.x)**2+(o.z-car.z)**2;if(o.ghost||!(d<25600))continue;
   let i=near.length;while(i&&away[i-1]>d)i--;
   if(i<5){for(let k=Math.min(near.length,4);k>i;k--){near[k]=near[k-1];away[k]=away[k-1]}near[i]=o;away[i]=d}
  }
  if(headlights)pose(car,pitch);
  for(const o of near)pose(o,lift(o));
  beams(sky.night>.25?list:NONE);
  if(shadow)state[LOOK*4+3]=shadow.aim(state[1]?eye.fromArray(state,12).addScaledVector(ahead.fromArray(state,16),NOSE):null,ahead)?1:0;
  haze?.(state[1]?state:null,list[0]?.y,sky.night);
  halo(camera,height,list);
 };
}
/** Brightness of the lamp glass for auto.update. */
export const lampGlass=()=>sky.night>.25?1.7:winter?1:.1;
