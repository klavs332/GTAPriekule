// Rain in summer, by day and at night, and the wet streets after it. How much of it there is follows the weather
// (weather.js, setRain in night.js). In dry weather the shaders skip all of it and nothing here is drawn.
// The streets of December are damp, so at night the lamps show in them, too.
import * as T from 'three';
import {H,roadHeight} from './height.js';
import {december,showers,changeable} from './season.js';
import {calm,part} from './device.js';
import {RAIN,falling,lampHeads,nightDeclare,nightUniforms,sky,wetness} from './night.js';
import {lampPlaces} from './lamp-places.js';
import {dimensions} from './vehicle-dimensions.js';
import {aloft} from './jump.js';
import {HOLLOWS,WADES,wading,wakeCode,wakeUniforms} from './puddles.js';

// What falls and what lies on the street may each have a step of their own.
const drops=part('lietus'),{light,medium,pick,plus}=part('pelkes');
// The BMW, the Golfs and the Bora have no entry of their own.
const PLAIN={front:2.2,rear:2.2,half:.88,height:1.42},sizeOf=car=>dimensions[car.kind]??PLAIN;
const STEPS=plus?32:16;
const LAMPS=pick(6,8,10,plus?16:10),CARS=pick(2,4,6,plus?8:6),GLINTS=LAMPS+CARS;
const glint=new Float32Array(GLINTS*4),hue=new Float32Array(GLINTS*3);
const uniforms={
 wetGlint:{value:glint},wetHue:{value:hue}, // place and strength, colour in linear light
 wetState:{value:new Float32Array(4)},      // seconds, lights in use, whether the last picture can be mirrored, its mipmaps
 wetView:{value:null},wetMatrix:{value:new T.Matrix4()}
};
const state=uniforms.wetState.value;

// ---- wet surfaces ----

/** Shader code of the rings that drops leave on water. `clock` is the time in seconds there. */
export const rings=clock=>`float wetHash(vec2 i){vec3 p=fract(vec3(i.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
/** Slope of the rings that drops leave on it. */
vec2 wetRings(vec2 p){
 vec2 sum=vec2(0.);
 for(int k=0;k<${drops.pick(1,2,3)};k++){
  vec2 q=p*(2.6+float(k)*1.3)+float(k)*17.3,i=floor(q),f=q-i-.5;
  float t=${clock}*(1.5+.3*float(k))+wetHash(i)*9.,age=fract(t),h=wetHash(i+floor(t)*3.17);
  vec2 d=f-(vec2(h,fract(h*57.31))-.5)*.4;float r=length(d),front=r-age*.34;
  sum+=d/max(r,.01)*sin(front*62.)*smoothstep(.09,0.,abs(front))*(1.-age)*(1.-age)*step(h,.8);
 }
 return sum;
}
`;
// Everything follows from the place alone, so the asphalt, the lines painted on it and its repairs carry one unbroken sheet of water.
const water=`
uniform vec4 wetGlint[${GLINTS}];uniform vec3 wetHue[${GLINTS}];uniform vec4 wetState;uniform sampler2D wetView;uniform mat4 wetMatrix;
${rings('wetState.x')}float wetNoise(vec2 p){
 vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);
 return mix(mix(wetHash(i),wetHash(i+vec2(1.,0.)),f.x),mix(wetHash(i+vec2(0.,1.)),wetHash(i+1.),f.x),f.y);
}
/** Standing water: long shallow hollows with a ragged edge. puddleAt() in puddles.js works out the same for the wheels. */
float wetPool(vec2 p){
 float low=wetNoise(p*.17)*.52+wetNoise(p*.46+19.)*.33+wetNoise(p*1.9)*.15;
 float dried=${HOLLOWS.dried}*(1.-nightState[${RAIN}].y); // they shrink towards their middle
 ${plus?`// Water creeps into little hollows along the edge, including across painted lines.
 float rim=1.-smoothstep(8.,26.,length(cameraPosition.xz-p));
 if(rim>0.&&abs(low-dried-.60)<.07)low+=(wetNoise(p*8.3)-.5)*.064*rim;`:''}
 return smoothstep(${HOLLOWS.low}+dried,${HOLLOWS.high}+dried,low);
}
${WADES?wakeCode+'vec4 wetStir;':''}
${light||medium?'':`/** What stands in the way of the ray in the previous picture of the town: colour, and how sure that is. */
vec4 wetScene(vec3 at,vec3 way,float blur){
 vec4 a=wetMatrix*vec4(at,1.),b=wetMatrix*vec4(way,0.);
 if(a.w<.3||b.w<.02)return vec4(0.);
 // Even steps across the picture, from the place itself to where the ray would end after endless kilometres.
 vec2 from=a.xy/a.w*.5+.5,to=b.xy/b.w*.5+.5,d=to-from;
 float last=1.,side=d.x>0.?.995:.005;
 if(to.y>.985)last=(.985-from.y)/d.y;
 if(abs(to.x-.5)>.495)last=min(last,(side-from.x)/d.x);
 if(last<=0.)return vec4(0.);
 // One over the distance runs evenly along the ray. Each look is as wide as the step, so nothing slips through between two of them.
 float near=1./a.w,step_=last/${STEPS}.,wide=clamp(log2(length(d*vec2(textureSize(wetView,0)))*step_+1e-4),0.,2.5);
 float left=1.,v=0.,deep=0.,hit=0.;vec3 sum=vec3(0.);bool behind=false;int hits=0;
 for(int i=1;i<=${STEPS+1};i++){
  float s=step_*float(i),lod=min(wide,float(i)*.5),under=0.;
  if(i<${STEPS+1}){v=textureLod(wetView,from+d*s,lod).a;under=v/max(1e-5,near*(1.-s)*(1.004+.02*v))-1.;}
  if(under>0.&&v>.0033){
   if(!behind){
    float before=s-step_;hit=s;deep=0.;behind=true;
    for(int k=0;k<3&&hits<2;k++){
     float m=(before+hit)*.5,u=textureLod(wetView,from+d*m,lod).a;
     if(u>near*(1.-m)*(1.004+.02*u))hit=m;else before=m;
    }
   }
   // A ray that only grazes a thing shows it faintly: a yes or no would flicker from one pixel to the next.
   deep=max(deep,smoothstep(0.,.15,under)*smoothstep(.0033,.005,v));
   if(deep<1.)continue;
  }else behind=false;
  if(deep>.01){
   float gone=clamp(a.w/max(1e-4,1.-hit)-a.w,0.,60.);
   sum+=left*deep*textureLod(wetView,from+d*hit,min(wetState.w,blur*(1.+.4*log2(1.+gone*.12)))).rgb;left*=1.-deep;
   if(left<.05)break;
   hits++;
  }
  deep=0.;
 }
 vec2 uv=from+d*last;
 if(left>=.05){
  // Nothing was hit: what is seen there far away. Above the picture only what surely goes on there.
  vec4 c=textureLod(wetView,uv,min(wetState.w,blur*(1.+.4*log2(1.+clamp(1./max(v,1e-4)-a.w,0.,60.)*.12))));
  float sure=(1.-smoothstep(.55,.9,c.a*a.w))*mix(1.,smoothstep(.0025,.005,c.a),smoothstep(.9,.985,to.y));
  sum+=left*sure*c.rgb;left*=1.-sure;
 }
 float all=1.-left;
 return vec4(sum/max(all,.001),all*smoothstep(0.,.07,uv.x)*smoothstep(1.,.93,uv.x));
}`}
/** Adds the mirror to the lit colour. film: 0 dry to 1 wet through, pool: standing water, open: how much of the sky is seen. */
vec3 wetLook(vec3 lit,vec3 at,vec3 up,vec3 air,float film,float pool,float open){
 vec3 eye=cameraPosition-at;float far=length(eye);eye/=far;
 vec2 rough=(vec2(wetNoise(at.xz*11.),wetNoise(at.zx*11.+37.))-.5)*.6+(vec2(wetNoise(at.xz*31.),wetNoise(at.zx*31.+11.))-.5)*.4${plus?'*(1.-smoothstep(5.,17.,far))':''};
 vec2 bump=rough*mix(.075,.010,pool)*smoothstep(70.,8.,far);
 if(nightState[${RAIN}].z>0.&&far<${drops.pick(9,14,20)}.)bump+=nightState[${RAIN}].z*wetRings(at.xz)*mix(.02,.11,pool)*smoothstep(${drops.pick(9,14,20)}.,${drops.pick(5,8,11)}.,far);
 ${WADES?`// Behind a wheel the water runs in waves, and where it has been pushed aside it is still troubled.
 bump+=(wetStir.xy*.30+rough*.22*wetStir.w)*smoothstep(55.,18.,far);`:''}
 ${plus?`// A thin film follows the rough stone. The surface of standing water is
 // level, so only the drops and small ripples break up a deep reflection.
 up=mix(up,vec3(0.,1.,0.),smoothstep(.05,.95,pool));`:''}
 vec3 n=normalize(up+vec3(bump.x,0.,bump.y)),r=reflect(-eye,n);r.y=max(r.y,.012);
 float turned=1.-clamp(dot(eye,n),0.,1.),f=.02+.98*pow(turned,5.);
 // The stones that stick out of a thin film break the mirror. Seen from the side even they shine.
 f*=film*mix(.50+.45*(rough.x+rough.y)*smoothstep(40.,6.,far),1.,pool);
 // An even grey sky, a little darker overhead.
 // fogColor is as the screen shows it, so back to light.
 vec3 shine=pow(air,vec3(linearToOutputTexel(vec4(.25)).r>.3?2.2:1.))*mix(1.,.86,smoothstep(0.,.55,r.y))*open${light||medium?"*.85":""};
 ${WADES?`// Foam: broken water shows the light of the sky from every side.
 if(wetStir.w>.02)lit=mix(lit,shine*.36,smoothstep(.30,.85,wetStir.w*(.35+wetNoise(at.xz*41.)*.55+wetNoise(at.zx*13.)*.4))*.42);`:''}
 ${light||medium?'':`if(wetState.z>0.&&far<110.){
  vec4 seen=wetScene(at,r,mix(${plus?'1.65,.12':'2.2,.3'},pool));
  float film_=1.-smoothstep(.3,.95,pool);
  if(film_>0.){
   // The film smears everything upright: a second look, a little steeper.
   vec4 more=wetScene(at,normalize(r+vec3(0.,.08+.12*(rough.x+.5)*smoothstep(50.,6.,far),0.)),2.6);
   float x=seen.a*(1.-.5*film_),y=more.a*.5*film_;
   seen=vec4((seen.rgb*x+more.rgb*y)/max(x+y,.001),x+y);
  }
  shine=mix(shine,seen.rgb,seen.a*wetState.z*(1.-smoothstep(90.,110.,far)));
 }`}
 // Lamps: the half-way slope makes a round spot close by and a long streak towards the eye further away.
 int lamps=int(wetState.y);vec2 ahead=normalize(eye.xz+1e-5);
 float width=mix(.095,.022,pool)+.0006*far;
 for(int i=0;i<${GLINTS};i++){
  if(i>=lamps)break;
  vec3 l=wetGlint[i].xyz-at;float q=dot(l,l);
  if(wetGlint[i].w<=0.||q>8100.||l.y<=0.)continue;
  vec3 h=eye+l/sqrt(q);vec2 s=h.xz/h.y-${plus?'n.xz/max(.5,n.y)':'bump*1.2'};float a=dot(s,ahead),b=dot(s,vec2(-ahead.y,ahead.x));
  shine+=wetHue[i]*wetGlint[i].w*exp(-(a*a*mix(.30,.8,pool)+b*b)/(width*width))*mix(${plus?'1.35,3.8':'.8,2.6'},pool)*(1.-q/8100.);
 }
 return lit*(1.-f)+shine*f;
}
`;
/** Makes a road material wet. `film` and `pool` are code for the shader, `dark` is the share of light it keeps once it is soaked. */
export function soak(material,{film='1.',pool='wetPool(wetSpot.xz)',open='.95',dark='.62'}={}){
 if(!showers&&!december)return material;
 const before=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>'wet'+film+dark+key;
 material.onBeforeCompile=function(shader,renderer){
  before.call(this,shader,renderer);
  Object.assign(shader.uniforms,uniforms,WADES&&wakeUniforms);
  shader.fragmentShader=shader.fragmentShader.replace('void main() {',water+'void main() {\n vec3 wetSpot=cameraPosition-vViewPosition*mat3(viewMatrix);')
   .replace('#include <lights_lambert_fragment>',`${WADES?'wetStir=vec4(0.);':''}float wetFilm=0.,wetDeep=0.,wetBy=nightState[${RAIN}].y;
   if(wetBy>0.){
   // The film is the first to dry, the puddles stay longer.
   wetFilm=${film};wetDeep=${pool}*wetFilm*smoothstep(0.,.15,wetBy);wetFilm=max(wetFilm*smoothstep(0.,.6,wetBy),wetDeep);
${WADES?`   if(wakes>0.&&wetDeep>.01){wetStir=wetWake(wetSpot.xz)*vec4(wetDeep);wetDeep*=1.-.9*wetStir.z;}
`:''}   diffuseColor.rgb*=mix(1.,mix(${dark},${dark}*.8,wetDeep),wetFilm);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),.35*wetFilm*step(diffuseColor.r-diffuseColor.b,.25));
   }
   #include <lights_lambert_fragment>`)
   .replace('#include <opaque_fragment>',`if(wetFilm>.01)outgoingLight=wetLook(outgoingLight,wetSpot,normalize(geometryNormal*mat3(viewMatrix)),fogColor,wetFilm,wetDeep,${open});
   #include <opaque_fragment>`);
 };
 return material;
}
// What the ground shader calls its layers: asphalt, paving, gravel and ponds. Grass only gets darker, and a
// withered lawn is grass too: what counts is whether the photograph is greener than it is grey. Unpaved streets
// drink the film, but water stands in their hollows.
const green='max(max(grass,field),smoothstep(.02,.07,2.*paint.g-paint.r-paint.b))';
export const groundWater={film:'clamp((road+stone*.8+sand*mix(.45,.9,wetPool(wetSpot.xz)))*(1.-'+green+')+wet,0.,1.)',pool:'max(wet,wetPool(wetSpot.xz)*(road+.35*stone+sand))',open:'mix(.35,1.,cover)',
 dark:'mix(mix(mix(.43,.50,stone),.36,sand),.80,'+green+')'};

// ---- the previous picture, for the mirror ----

/** Keeps a small copy of the town, linear and with one over its distance, whenever post.js has its depth at hand. */
function mirrorView(post){
 const image={value:null},depth={value:null},lens={value:new T.Vector2()},matrix=uniforms.wetMatrix.value,eye=new T.Vector3(1e9);
 let target=null,shot=false;
 const copy=new T.ShaderMaterial({uniforms:{image,depth,lens},depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false,
  vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform sampler2D image;uniform highp sampler2D depth;uniform vec2 lens;
  void main(){
   ivec2 p=ivec2(gl_FragCoord.xy)*2;float d=texelFetch(depth,p,0).r;
   vec3 c=(texelFetch(image,p,0).rgb+texelFetch(image,p+ivec2(1,0),0).rgb+texelFetch(image,p+ivec2(0,1),0).rgb+texelFetch(image,p+1,0).rgb)*.25;
   gl_FragColor=vec4(pow(max(c,0.),vec3(2.2)),(lens.y-d*(lens.y-lens.x))/(lens.x*lens.y));
  }`});
 post.also?.push(copy); // the plain picture of the Xbox has no such list
 const keep=(main,paint,camera)=>{
  const w=main.width>>1,h=main.height>>1;
  if(target?.width!==w||target.height!==h){
   target?.dispose();
   target=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter});
   uniforms.wetView.value=target.texture;
  }
  image.value=main.texture;depth.value=main.depthTexture;lens.value.set(camera.near,camera.far);
  paint(copy,target);
  matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);eye.copy(camera.position);shot=true;
 };
 /** The picture of another place must not be mirrored here. */
 return camera=>{
  post.keep=wetness()>0?keep:null;if(!post.keep)shot=false;
  state[2]=shot&&post.active&&eye.distanceToSquared(camera.position)<64?1:0;state[3]=target?Math.max(0,Math.log2(target.height)-2):0;
  if(!post.active)shot=false;
 };
}

// ---- falling water ----

/** Streaks wrap around the camera on the graphics card. They lean by the wind and by the speed of the camera itself. */
function streaks(scene){
 const shower=drops.pick(800,1700,3600),count=changeable?shower*1.5:shower,seed=new Float32Array(count*3),box='vec3(30.,15.,30.)';
 for(let i=0;i<seed.length;i++)seed[i]=Math.random();
 const geo=new T.InstancedBufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));geo.setIndex([0,1,2,0,2,3]);
 geo.setAttribute('seed',new T.InstancedBufferAttribute(seed,3));geo.instanceCount=count;
 const speed={value:new T.Vector3()},size={value:700},auto={value:new T.Vector4()},cabin={value:new T.Vector4()},drift={value:new T.Vector3()};
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms:{speed,size,auto,cabin,drift,...nightUniforms},
  vertexShader:nightDeclare+`attribute vec3 seed;uniform vec3 speed,drift;uniform float size;uniform vec4 auto,cabin;varying vec4 look;varying vec2 q;
  void main(){
   vec3 box=${box},own=vec3(.86,1.,.86)*vec3(1.,.8+.4*seed.x,1.);
   vec3 p=mod(seed*box+drift*own-cameraPosition,box)-box*.5,w=cameraPosition+p;
   vec3 way=speed*.020; // as long as a photograph of a fiftieth of a second shows them
   float long_=length(way);if(long_>.85)way*=.85/long_;
   vec4 a=viewMatrix*vec4(w,1.),b=viewMatrix*vec4(w-way,1.);
   float far=max(.2,-a.z);
   vec2 side=normalize(vec2(-(b.y/b.z-a.y/a.z),b.x/b.z-a.x/a.z)+1e-6);
   // At least a pixel wide, but then so much fainter.
   float wide=.0030+.0022*seed.y,least=1.1*far/size,shown=max(wide,least);
   vec4 v=mix(a,b,position.y);v.xy+=side*position.x*shown;
   gl_Position=projectionMatrix*v;q=vec2(position.x,position.y);
   // Not inside the car.
   vec2 o=w.xz-auto.xy;o=abs(vec2(o.x*auto.w+o.y*auto.z,o.x*auto.z-o.y*auto.w));
   float dry=step(o.x,cabin.x)*step(o.y,cabin.y)*step(w.y,cabin.z);
   float night=nightState[0].x;
   vec3 tint=mix(vec3(.80,.84,.88),vec3(.10,.115,.14),night);
   if(night>0.)tint+=lampsAt(w)*vec3(1.,.64,.32)*1.1+min(headlights(w)*.55,1.6)*vec3(1.,.94,.82);
   look=vec4(tint,(1.-dry)*mix(.62,.60,night)*(.55+.45*seed.z)*min(1.,wide/shown)*smoothstep(.7,1.8,far)*smoothstep(15.,8.,length(p.xz)));
   if(look.a<.004)gl_Position=vec4(2.,2.,2.,1.);
  }`,
  fragmentShader:`varying vec4 look;varying vec2 q;void main(){
   gl_FragColor=vec4(look.rgb,look.a*(1.-q.x*q.x)*smoothstep(0.,.25,q.y)*smoothstep(1.,.35,q.y));
   gl_FragColor=linearToOutputTexel(gl_FragColor);}`});
 const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.renderOrder=5;mesh.name='Priekule · lietus';scene.add(mesh);
 const breeze=[1.5,-8.6,1.1],wind=new T.Vector3(...breeze),last=new T.Vector3(1e9),move=new T.Vector3();
 return (dt,camera,height,car)=>{
  move.subVectors(camera.position,last);
  // A storm drives the rain along, and the fine drops of a drizzle sink slowly.
  if(changeable){const blown=1+2.4*sky.wind;wind.set(breeze[0]*blown,breeze[1]*(.5+.5*Math.min(1,falling()*1.6)),breeze[2]*blown)}
  // The streaks show the way against the camera; a jump of the camera is not a movement.
  if(dt>0&&move.lengthSq()<9){move.divideScalar(Math.max(dt,.004));speed.value.lerp(move.negate().add(wind),Math.min(1,dt*9))}
  else if(move.lengthSq()>=9)speed.value.copy(wind);
  last.copy(camera.position);
  mesh.visible=falling()>0;geo.instanceCount=Math.min(count,Math.ceil(shower*falling()));
  if(!calm)drift.value.addScaledVector(wind,Math.min(dt,.1));
  size.value=height*.5*camera.projectionMatrix.elements[5];
  if(car){
   const c=sizeOf(car);
   auto.value.set(car.x,car.z,Math.sin(car.dir),Math.cos(car.dir));
   cabin.value.set(c.half,Math.max(c.front,c.rear),H(car.x,car.z)+c.height,0);
  }else cabin.value.set(0,0,-1e3,0);
 };
}

/** Drops that burst on the ground around the camera, the mist that the wheels tear off a wet road and the water they throw out of a puddle. One cloud of points. */
function splashes(scene){
 const DROPS=drops.pick(60,160,360),MIST=drops.pick(60,130,220),still=DROPS+MIST,WATER=WADES?pick(0,0,320,plus?760:520):0,n=still+WATER;
 const pos=new Float32Array(n*3),look=new Float32Array(n*4),life=new Float32Array(MIST*7),age=new Float32Array(DROPS); // look: size, age 0..1, strength, 0 drop, 1 mist, 2.. thrown water
 for(let i=0;i<DROPS;i++)age[i]=1+Math.random();
 for(let i=0;i<MIST;i++)life[i*7+3]=2;
 const flung=new Float32Array(WATER*7); // way x,y,z, age, how long, size, strength
 for(let i=0;i<WATER;i++)flung[i*7+3]=2;
 const geo=new T.BufferGeometry();
 const P=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage),L=new T.BufferAttribute(look,4).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',P);geo.setAttribute('look',L);
 const V=WATER?new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage):null;if(V)geo.setAttribute('way',V); // m/s, thrown water is drawn out along it
 const size={value:700};
 const points=new T.Points(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{size,...nightUniforms},
  vertexShader:nightDeclare+`attribute vec4 look;${WADES?'attribute vec3 way;varying vec3 drawn;':''}uniform float size;varying vec4 tint;varying vec2 kind;
  void main(){
   vec4 p=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(look.x*size/max(.3,-p.z),220.);
   float night=nightState[0].x;vec3 c=mix(vec3(.62,.66,.70),vec3(.05,.058,.07),night);
   if(night>0.)c+=lampsAt(position)*vec3(1.,.64,.32)*.75+min(headlights(position)*.5,1.2)*vec3(1.,.94,.82);
   ${WADES?`// Water is clear: it shows a little of the grey sky and lets the rest through. White and dense it would be snow.
   if(look.w>1.1){
    c*=look.w>1.5?.60:.50;
    vec2 to=(viewMatrix*vec4(way,0.)).xy;float fast=length(to),long_=min(.42,fast*.034)*step(1.5,look.w);
    drawn=vec3(fast>.01?to/fast:vec2(1.,0.),(look.x+long_)/max(.01,look.x));gl_PointSize=min(gl_PointSize*drawn.z,260.);
   }`:''}
   tint=vec4(c,look.z);kind=look.yw;
   if(look.z<=0.)gl_Position=vec4(2.,2.,2.,1.);
  }`,
  fragmentShader:`varying vec4 tint;varying vec2 kind;${WADES?'varying vec3 drawn;':''}
  void main(){
   vec2 q=gl_PointCoord*2.-1.;float d=length(q),a;
   ${WADES?`if(kind.y>1.5){
    // A handful of water: threads along its way that tear into fine drops as it flies.
    float seed=kind.y*77.;vec2 u=vec2(q.x,-q.y);u=vec2(dot(u,drawn.xy),dot(u,vec2(-drawn.y,drawn.x)))*drawn.z;a=0.;
    for(int i=0;i<${pick(0,0,10,plus?16:13)};i++){
     float k=float(i),s=fract(sin(seed+k*12.9)*43.7),h=(drawn.z-1.)*(.25+.75*s)*(1.-.55*kind.x);
     vec2 o=vec2(sin(seed+k*2.4),cos(seed*1.7+k*3.9))*(.30+.45*kind.x)*(.4+s);
     float r=.022+.060*s*s*s,x=max(0.,abs(u.x-o.x)-h);
     a+=smoothstep(r,r*.2,length(vec2(x,u.y-o.y)))*(.30+.55*s)*(1.-.6*smoothstep(0.,h+.01,abs(u.x-o.x)));
    }
    // The thin sheet between them, close to the wheel only.
    a=min(.85,a)+.16*(1.-kind.x)*exp(-u.y*u.y*5.)*pow(max(0.,1.-d),.8);
   }else `:''}if(kind.y>.5)a=pow(max(0.,1.-d),1.6);
   else{
    // A little crown: it opens upwards from the ground, a few beads fly off its rim.
    float t=kind.x,y=-q.y;vec2 o=vec2(q.x,(y+.55)*1.5);float r=length(o),rim=.20+.62*t;
    float bead=.55+.45*sin(atan(o.y,o.x)*11.+t*3.);
    a=smoothstep(.24,.03,abs(r-rim))*step(-.02,o.y)*bead*(1.-t)+smoothstep(.12,.0,length(vec2(q.x,y+.45-t*1.7+t*t*1.9)))*(1.-t);
   }
   gl_FragColor=linearToOutputTexel(vec4(tint.rgb,min(1.,a*tint.a)));
   if(gl_FragColor.a<.004)discard;
  }`}));
 points.frustumCulled=false;points.renderOrder=4;points.name='Priekule · šļakatas';scene.add(points);
 const ground=roadHeight(),ahead=new T.Vector3();
 let next=0,owed=0;
 function wheels(dt,car,share){
  const v=Math.abs(car.speed),size_=sizeOf(car);if(v<5)return;
  const f=Math.sin(car.dir),g=-Math.cos(car.dir),way=Math.sign(car.speed);
  owed=Math.min(8,owed+dt*share*wetness()*Math.min(110,(v-4)*7));
  for(;owed>=1;owed--){
   const s=Math.random()<.5?-1:1,back=-size_.rear*(.55+.35*Math.random())*way,k=next*7,o=(DROPS+next)*3;next=(next+1)%MIST;
   const a=size_.half*(.72+.3*Math.random())*s,x=car.x+f*back-g*a,z=car.z+g*back+f*a;
   pos[o]=x;pos[o+1]=ground(x,z)+.12+.12*Math.random();pos[o+2]=z;
   life[k]=f*car.speed*.34+(Math.random()-.5)*1.4-g*s*.5;life[k+1]=.5+.045*v*Math.random();life[k+2]=g*car.speed*.34+(Math.random()-.5)*1.4+f*s*.5;
   life[k+3]=0;life[k+4]=.45+.5*Math.random();life[k+5]=.35+.3*Math.random();life[k+6]=Math.min(.34,.10+(v-5)*.013);
  }
 }

 // ---- water out of the puddles: the faster, the more of it, and the further it flies ----
 const RATE=pick(0,0,1,plus?2.1:1.5),LANDS=pick(0,0,0,plus?.6:.35);let last=0,debt=0,pace=0,flying=false;
 // The highest and the furthest drops at 0, 30, 60 and 90 km/h, m/s: .10, .16 and .23 m up, .4, 1.1 and 1.6 m to the side.
 const UP=[.3,1.17,1.62,2.01],SIDE=[.2,1.7,3.69,4.64],reach=(v,list)=>{const k=Math.min(2.999,v*3.6/30),i=k|0;return list[i]+(list[i+1]-list[i])*(k-i)};
 function splash(x,z,side,car,deep,rear){
  const v=Math.abs(car.speed);if(v<1.5)return;
  // The front wheels have already pushed most of it away.
  debt=Math.min(24*RATE,debt+pace*RATE*deep*(rear?.3:1)*Math.min(700,v*v+v*2));
  const f=Math.sin(car.dir),g=-Math.cos(car.dir),y=debt>=1?ground(x,z)+.04:0;
  for(;debt>=1;debt--){
   const k=last*7,o=(still+last)*3,l=(still+last)*4,far=Math.random(),fine=Math.random()<.22,out=side*reach(v,SIDE)*(.28+.72*far),along=car.speed*(.18+.3*Math.random()),back=(Math.random()-.5)*.5;last=(last+1)%WATER;
   pos[o]=x+f*back-g*side*.12;pos[o+1]=y;pos[o+2]=z+g*back+f*side*.12;
   flung[k]=f*along-g*out;flung[k+1]=reach(v,UP)*(.3+.7*Math.random());
   flung[k+2]=g*along+f*out;
   flung[k+3]=0;flung[k+4]=fine?.5+.4*Math.random():1.3;flung[k+5]=(fine?.34:.16+.20*Math.random())*Math.min(1.1,.6+v*.02);flung[k+6]=fine?Math.min(.13,.04+v*.004):Math.min(.85,.35+v*.03);
   look[l]=0;look[l+2]=0;look[l+3]=fine?1.25:2+Math.random()*.99;flying=true;
  }
 }
 function fly(dt){
  if(!flying)return;
  flying=false;const drag=Math.exp(-dt*.9);
  for(let i=0;i<WATER;i++){
   const k=i*7,o=(still+i)*3,l=(still+i)*4;if(!(flung[k+3]<1))continue;
   flung[k+3]+=dt/flung[k+4];const t=flung[k+3];
   // A drop that has come down: a little crown where it fell.
   if(LANDS&&look[l+3]===0){if(t>=1){flung[k+3]=2;look[l+2]=0}else{look[l+1]=t;flying=true}continue}
   flung[k]*=drag;flung[k+2]*=drag;flung[k+1]-=9.8*dt;
   pos[o]+=flung[k]*dt;pos[o+1]+=flung[k+1]*dt;pos[o+2]+=flung[k+2]*dt;
   // Back on the ground it is only water on a wet road again.
   if(t>=1||flung[k+1]<0&&pos[o+1]<ground(pos[o],pos[o+2])){
    if(t<1&&look[l+3]>1.5&&Math.random()<LANDS){const s=look[l]=.10+.12*Math.random();pos[o+1]=ground(pos[o],pos[o+2])+.02+s*.3;flung[k+3]=0;flung[k+4]=.2+.1*Math.random();look[l+1]=look[l+3]=0;look[l+2]=.45;flying=true}
    else{flung[k+3]=2;look[l+2]=0}
    continue;
   }
   V.array[o]=flung[k];V.array[o+1]=flung[k+1];V.array[o+2]=flung[k+2];
   look[l]=flung[k+5]*(1+1.1*t);look[l+1]=t;look[l+2]=flung[k+6]*Math.min(1,.3+t*8)*(1-t*t);flying=true;
  }
 }
 const NEAR=pick(0,0,900,plus?2000:1400),wade=WADES?wading(splash):null,through=[],mine={id:'me',car:null,size:null,mine:true,waves:true},theirs=Array.from({length:3},()=>({id:0,car:null,size:null,mine:false,waves:false}));
 function puddles(dt,camera,car,others,shown){
  through.length=0;pace=Math.min(dt,.05);
  if(shown&&wetness()>0){
   if(!aloft(car)?.flying){mine.car=car;mine.size=sizeOf(car);through.push(mine)}
   for(let i=0;i<others.length&&through.length<=3;i++){
    const o=others[i],near=(o.x-camera.position.x)**2+(o.z-camera.position.z)**2;
    if(o.ghost||near>3600)continue;
    const t=theirs[through.length-1]??theirs[2];t.id=o.id;t.car=o;t.size=sizeOf(o);t.waves=near<NEAR;through.push(t);
   }
  }
  wade(dt,wetness(),through);fly(dt);
 }
 return (dt,camera,height,car,others,shown)=>{
  if(!(points.visible=wetness()>.05||falling()>0)){if(wakeUniforms.wakes.value)wade(dt,0,[]);return}
  if(wade)puddles(dt,camera,car,others,shown);
  size.value=height*.5*camera.projectionMatrix.elements[5];
  camera.getWorldDirection(ahead);const flat=Math.hypot(ahead.x,ahead.z)||1,fx=ahead.x/flat,fz=ahead.z/flat;
  for(let i=0;i<DROPS;i++){
   age[i]+=dt*4.6;
   if(age[i]>=1){
    // Denser close to the camera, in the part of the ground that it sees.
    const r=2.6+17*Math.random()**1.4,a=(Math.random()-.5)*1.9,c=Math.cos(a),s=Math.sin(a),x=camera.position.x+(fx*c-fz*s)*r,z=camera.position.z+(fz*c+fx*s)*r;
    pos[i*3]=x;pos[i*3+2]=z;look[i*4]=.09+.10*Math.random();pos[i*3+1]=ground(x,z)+.02+look[i*4]*.3;age[i]=dt>0?0:Math.random();
    look[i*4+3]=0;look[i*4+2]=Math.random()<falling()?1-r/21:0;
   }
   look[i*4+1]=Math.min(1,age[i]);
  }
  if(shown){wheels(dt,car,1);for(let i=0;i<others.length&&i<3;i++)wheels(dt,others[i],.6)}
  for(let i=0;i<MIST;i++){
   const k=i*7,o=(DROPS+i)*3,l=(DROPS+i)*4;
   life[k+3]+=dt/life[k+4];const t=life[k+3];
   if(!(t<1)){look[l+2]=0;continue}
   const slow=Math.exp(-dt*2.2);life[k]*=slow;life[k+2]*=slow;life[k+1]-=dt*1.5;
   pos[o]+=life[k]*dt;pos[o+1]+=life[k+1]*dt;pos[o+2]+=life[k+2]*dt;
   look[l]=life[k+5]*(1+2.4*t);look[l+1]=t;look[l+2]=life[k+6]*Math.min(1,t*9)*(1-t);look[l+3]=1;
  }
  // Most of the time no water flies. Then its part is neither sent to the graphics card nor drawn.
  geo.setDrawRange(0,flying?n:still);
  P.clearUpdateRanges();L.clearUpdateRanges();
  if(!flying){P.addUpdateRange(0,still*3);L.addUpdateRange(0,still*4)}
  if(flying){V.clearUpdateRanges();V.addUpdateRange(still*3,WATER*3);V.needsUpdate=true}
  P.needsUpdate=L.needsUpdate=true;
 };
}

// ---- lamps in the mirror ----

/** The lamps that count for the road ahead of the camera. Each fades towards the first one that is left out, so none of them jumps. */
export function nearestLamps(heads,n,x,z,out,found=new Int32Array(n+1),far=new Float64Array(n+1)){
 let have=0;
 for(let i=0;i<heads.length;i++){
  const l=heads[i];if(l.o?.down)continue;
  const d=(l.x-x)**2+(l.z-z)**2;if(d>9000)continue;
  if(have>n&&d>=far[n])continue;
  let k=Math.min(have,n);while(k&&far[k-1]>d){far[k]=far[k-1];found[k]=found[k-1];k--}
  far[k]=d;found[k]=i;if(have<=n)have++;
 }
 const edge=have>n?Math.sqrt(far[n]):95;
 for(let i=0;i<n;i++){
  const l=i<have?heads[found[i]]:null;
  out[i*4]=l?.x??0;out[i*4+1]=l?.y??-99;out[i*4+2]=l?.z??0;out[i*4+3]=l?Math.min(1,(edge-Math.sqrt(far[i]))/(edge*.2+1)):0;
 }
}
function mirrored(){
 const at=new T.Vector3(),found=new Int32Array(LAMPS+1),far=new Float64Array(LAMPS+1);let n=0;
 const put=(x,y,z,w,r,g,b)=>{if(n>=GLINTS)return;const i=n++;glint[i*4]=x;glint[i*4+1]=y;glint[i*4+2]=z;glint[i*4+3]=w;hue[i*3]=r;hue[i*3+1]=g;hue[i*3+2]=b};
 function lampsOf(car,camera){
  const c=lampPlaces(car.kind),f=Math.sin(car.dir),g=-Math.cos(car.dir),dx=camera.position.x-car.x,dz=camera.position.z-car.z,facing=(dx*f+dz*g)/Math.max(1,Math.hypot(dx,dz)),coming=facing>0,[w,h,d]=coming?c.head:car.braking?c.stop:c.tail,o=coming?d:-d,y=H(car.x,car.z)+h,k=Math.min(1,Math.abs(facing)/.35);
  // From the side neither pair faces the camera: the car would stand in between.
  if(k>.02)for(const s of [-w,w])coming?put(car.x+f*o-g*s,y,car.z+g*o+f*s,7*k,1,.94,.82):put(car.x+f*o-g*s,y,car.z+g*o+f*s,(car.braking?14:5.5)*k,1,.03,.015);
 }
 return (camera,car,others,shown)=>{
  if(sky.night<=.25||!wetness()){state[1]=0;return}
  camera.getWorldDirection(at).multiplyScalar(18).add(camera.position);
  nearestLamps(lampHeads,LAMPS,at.x,at.z,glint,found,far);
  const on=nightUniforms.nightState.value[2]*9;
  for(let i=0;i<LAMPS;i++){glint[i*4+3]*=on;hue[i*3]=1;hue[i*3+1]=.60;hue[i*3+2]=.27}
  n=LAMPS;
  if(shown){lampsOf(car,camera);for(let i=0;i<others.length&&n<GLINTS;i++)if((others[i].x-car.x)**2+(others[i].z-car.z)**2<6400)lampsOf(others[i],camera)}
  state[1]=n;
 };
}

/** The rain of world.draw. `shown` is false while the car itself is not in the picture. */
export function rainfall(scene,post){
 if(!showers&&!december)return ()=>{};
 const fall=showers?streaks(scene):()=>{},burst=showers?splashes(scene):()=>{},glints=mirrored(),view=light||medium?()=>{}:mirrorView(post);
 return (dt,camera,height,car,others,shown=true)=>{
  if(!calm)state[0]=(state[0]+dt)%4096;
  camera.updateMatrixWorld();
  view(camera);glints(camera,car,others,shown);fall(dt,camera,height,shown?car:null);burst(dt,camera,height,car,others,shown);
 };
}
