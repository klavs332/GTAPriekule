import * as T from 'three';
import {H} from './height.js';
import {car} from './town.js';
import {night} from './season.js';
import {light} from './device.js';
import {clock} from './clock.js';

// The wet night (?nakts). Street lamps, headlights and lit windows are not real
// three.js lights: every lit material gets the same few uniform arrays and works
// out the nearest ones itself. The wet road mirrors them with one highlight each.
const LAMPS=light?4:8,GLINTS=light?4:8;
/** Street lamps and bright shop fronts: {x,y,z,rgb,power,down}. */
export const lamps=[];
/** Lit windows that a wet road can mirror: {x,y,z,nx,nz,rgb}. */
export const panes=[];
// Typed arrays are shared by reference when three clones the uniforms of a material.
const shared={
 nightLamp:{value:new Float32Array(LAMPS*4)},nightTint:{value:new Float32Array(LAMPS*3)},
 nightGlint:{value:new Float32Array(GLINTS*4)},nightHue:{value:new Float32Array(GLINTS*3)},
 beamAt:{value:new Float32Array(4)},beamWay:{value:new Float32Array([0,0,-1])},tailAt:{value:new Float32Array(4)}
};
const LIGHT=`
 uniform vec4 nightLamp[${LAMPS}];uniform vec3 nightTint[${LAMPS}];
 uniform vec4 beamAt,tailAt;uniform vec3 beamWay;
 // Two low beams with one soft cutoff that climbs towards the right-hand verge.
 float lowBeams(vec3 p,vec3 n){
  vec3 d=p-beamAt.xyz;float f=dot(d,beamWay);
  if(beamAt.w<=0.||f<.05||f>75.)return 0.;
  vec3 side=normalize(vec3(-beamWay.z,0.,beamWay.x));
  float s=dot(d,side),g=f+.5,v=dot(d,cross(side,beamWay))/g;
  vec2 a=vec2(s-.6,s+.6)/g,line=clamp(a*.21,0.,.045)-.006;
  vec2 cut=1.-smoothstep(line-.022,line+.014,vec2(v));
  vec2 glow=exp(-a*a*5.)*.42+exp(-a*a*34.)*(.25+1.5*exp(-(v+.035)*(v+.035)*420.));
  float away=1.-f/75.,face=dot(n,-normalize(d));
  return beamAt.w*(dot(glow,cut)*smoothstep(-1.1,-.1,v)+.05*exp(-3.*dot(a,a)-14.*v*v))
   *away*away/(1.+f*f*.0022)*smoothstep(-.015,.04,face)*(.56-.33*face);
 }
 vec3 nightLight(vec3 p,vec3 n){
  vec3 sum=lowBeams(p,n)*vec3(1.,.93,.80)*3.;
  for(int i=0;i<${LAMPS};i++){
   vec3 d=nightLamp[i].xyz-p;float q=dot(d,d);
   if(q<1100.&&d.y>0.){
    float r=sqrt(q),w=1.-q/1100.;
    sum+=nightTint[i]*nightLamp[i].w*w*w*max(0.,.12+.88*dot(n,d)/r)*smoothstep(.02,.62,d.y/r)*58./(q+9.);
   }
  }
  vec3 b=tailAt.xyz-p;float q=dot(b,b);
  if(q<42.)sum+=vec3(1.,.045,.02)*tailAt.w*(1.-q/42.)*(.35+.65*max(0.,dot(n,b)/sqrt(q)))/(1.+q*.55);
  return sum;
 }
 /** Lamps mirrored in car paint and glass. */
 vec3 nightShine(vec3 p,vec3 r){
  vec3 sum=vec3(0.);
  for(int i=0;i<${LAMPS};i++){
   vec3 d=nightLamp[i].xyz-p;
   sum+=nightTint[i]*nightLamp[i].w*pow(max(0.,dot(r,normalize(d))),220.)*smoothstep(3600.,300.,dot(d,d));
  }
  return sum;
 }
`;
// Share of lit windows and the light in them: `open` is 1 on glass and 0 on the frame.
// About four rooms in ten glow, each with its own warmth. A few are lit by a television.
export const LIT='.42';
export const WINDOW=`
 vec3 roomGlow(float seed,vec3 tex,float open){
  float hue=fract(seed*37.7),level=fract(seed*91.3);
  vec3 tint=mix(vec3(1.,.42,.12),vec3(1.,.70,.36),hue);
  if(hue>.93)tint=vec3(.34,.55,1.);
  return tint*(.30+.75*level*level)*(.40+1.25*dot(tex,vec3(.33)))*open;
 }
`;
/** Repeatable number for each window: kept within .02...9 so that it can ride on a tile index. */
let count=0;
export const seed=()=>{let r=Math.imul(++count,374761393);r=Math.imul(r^r>>>13,1274126177);return .02+.88*((r^r>>>16)>>>0)/4294967296};
export const isLit=s=>(s-.02)/.88<Number(LIT);
/** Vertex-coloured glass of shops and landmarks. Red above 2 marks a lit pane and its brightness. */
export function glazed(material){
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   float lit=floor(vColor.r*.5+.001);
   diffuseColor.rgb*=vColor.rgb-vec3(2.*lit,0.,0.);
   if(lit>.5)totalEmissiveRadiance+=mix(vec3(1.,.50,.18),vec3(1.,.76,.44),lit*.33)*(.22+.24*lit)*(.5+1.1*dot(texture2D(map,vMapUv).rgb,vec3(.33)));
  `);
 };
}
const linear=hex=>new T.Color(hex).toArray();
const SODIUM=linear(0xffb45e),WARM=linear(0xffd296);
export function streetLamp(x,y,z,major){
 const lamp={x,y,z,rgb:major?SODIUM:WARM,power:major?1.9:1.5,down:false,bulb:true};
 if(night)lamps.push(lamp);
 return lamp;
}
export function pane(x,y,z,nx,nz,s){if(night&&y<H(x,z)+7)panes.push({x,y,z,nx,nz,rgb:s*37.7%1>.93?[.3,.5,1]:[1,.5+.2*(s*37.7%1),.2]})}

if(night){
 for(const name of ['lambert','phong','standard','physical'])Object.assign(T.ShaderLib[name].uniforms,shared);
 // Eyes lose colour in the dark: dim surfaces drift towards a cool grey blue.
 T.ShaderChunk.colorspace_fragment+=`
 {
  float dusk=dot(gl_FragColor.rgb,vec3(.3,.59,.11));
  gl_FragColor.rgb=mix(gl_FragColor.rgb,dusk*vec3(.74,.97,1.42),.62*(1.-smoothstep(.10,.44,max(gl_FragColor.r,dusk))));
 }`;
 T.ShaderChunk.lights_pars_begin+=LIGHT;
 T.ShaderChunk.lights_fragment_end+=`
 #if defined( RE_Direct )
  reflectedLight.directDiffuse+=diffuseColor.rgb*nightLight(cameraPosition+geometryPosition*mat3(viewMatrix),geometryNormal*mat3(viewMatrix));
 #endif
 `;
}

/** Wet asphalt for the ground shader. The first part runs with the paint, the second after lighting. */
export const SOAK=`
    float pavement=(1.-grass)*(1.-field)*(1.-sand)*(1.-wet);
    // Water stands where the coarse noise dips, the rest is a thin film.
    float basin=lumps(world*.15)*.62+lumps(world*.47)*.38+grain*.5+patina*.35;
    float puddle=pavement*smoothstep(.56,.64,basin);
    color*=mix(vec3(.80,.84,.86),vec3(.66,.68,.72)-.26*puddle,pavement);
`;
export const MIRROR=`
   if(pavement>.02||wet>.02){
    vec3 at=cameraPosition+geometryPosition*mat3(viewMatrix),eye=cameraPosition-at;
    float far=length(eye);eye/=far;
    vec2 bump=vec2(grain,(texture2D(asphalt,world.yx*.53).g-.312)*1.45)*mix(1.9,.12,puddle)*smoothstep(120.,8.,far);
    float rough=mix(.105,.036,puddle),fres=.06+.94*pow(1.-max(0.,eye.y),4.);
    vec3 shine=mix(vec3(.034,.058,.115),vec3(.020,.036,.082),clamp(eye.y*2.2,0.,1.))*mix(.9,2.3,puddle);
    #define SPECK(L,TINT,K) {vec3 l=(L).xyz-at;float q=dot(l,l);vec3 h=eye+l/sqrt(q);vec2 s=h.xz/h.y-bump;\\
     shine+=(TINT)*(L).w*(K)*exp(-dot(s,s)/(rough*rough))*smoothstep(9000.,500.,q);}
    for(int i=0;i<${LAMPS};i++)SPECK(nightLamp[i],nightTint[i],mix(1.9,3.6,puddle))
    for(int i=0;i<${GLINTS};i++)SPECK(nightGlint[i],nightHue[i],mix(1.5,3.4,puddle))
    outgoingLight+=shine*fres*max(pavement,wet);
   }
`;
export const MIRROR_PARS=`
 float lump(vec2 i){return fract(sin(dot(mod(i,512.),vec2(12.9898,78.233)))*43758.5453);}
 float lumps(vec2 p){vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);
  return mix(mix(lump(i),lump(i+vec2(1.,0.)),f.x),mix(lump(i+vec2(0.,1.)),lump(i+1.),f.x),f.y);}
 uniform vec4 nightGlint[${GLINTS}];uniform vec3 nightHue[${GLINTS}];\n`;

// Halos of lamps and cars share one shader. The size is in metres.
function halos(scene,capacity){
 const at=new Float32Array(capacity*3),tint=new Float32Array(capacity*4),way=new Float32Array(capacity*2),geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(at,3).setUsage(T.DynamicDrawUsage));
 geo.setAttribute('tint',new T.BufferAttribute(tint,4).setUsage(T.DynamicDrawUsage));
 // Car lamps shine one way only, street lamps have no direction.
 geo.setAttribute('way',new T.BufferAttribute(way,2).setUsage(T.DynamicDrawUsage));
 const scale={value:600};
 const points=new T.Points(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{scale},
  vertexShader:`attribute vec4 tint;attribute vec2 way;uniform float scale;varying vec3 hue;
  void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);float d=-p.z;
   hue=tint.rgb*exp(-d*.0052)*smoothstep(.6,3.,d);
   if(dot(way,way)>.1)hue*=smoothstep(.05,.7,dot(way,normalize(cameraPosition.xz-position.xz)));
   gl_PointSize=clamp(tint.a*scale/max(.1,d),2.,420.);
   p.xyz*=1.-min(.5,.35/max(.4,d));gl_Position=projectionMatrix*p;
  }`,
  fragmentShader:`varying vec3 hue;void main(){
   float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;
   float soft=1.-d;gl_FragColor=vec4(hue*(1.6*exp(-d*d*210.)+.42*exp(-d*9.)*soft+.10*soft*soft*soft),1.);
   gl_FragColor=linearToOutputTexel(gl_FragColor);}`}));
 points.frustumCulled=false;points.renderOrder=4;scene.add(points);
 points.onBeforeRender=(renderer,_,camera)=>{
  // Pixels for one metre at a distance of one metre.
  const target=renderer.getRenderTarget();
  scale.value=(target?target.height:renderer.domElement.height)*.5*camera.projectionMatrix.elements[5];
  points.material.uniformsNeedUpdate=true;
 };
 let n=0;
 return {
  clear(){n=0},
  add(x,y,z,[r,g,b],power,size,wx=0,wz=0){
   if(n>=capacity)return;
   at.set([x,y,z],n*3);tint.set([r*power,g*power,b*power,size],n*4);way.set([wx,wz],n*2);n++;
  },
  flush(){geo.setDrawRange(0,n);geo.attributes.position.needsUpdate=geo.attributes.tint.needsUpdate=geo.attributes.way.needsUpdate=true}
 };
}
/** Light shafts in the rain below the lamps: upright quads that turn towards the camera. */
function shafts(scene){
 const list=lamps.filter(l=>l.bulb),geo=new T.InstancedBufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));geo.setIndex([0,1,2,0,2,3]);
 const at=new Float32Array(list.length*4);
 const spots=new T.InstancedBufferAttribute(at,4).setUsage(T.DynamicDrawUsage);geo.setAttribute('spot',spots);
 const mesh=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:`attribute vec4 spot;varying vec3 q;
  void main(){
   vec3 to=cameraPosition-spot.xyz;float d=length(to);vec2 e=normalize(to.xz);
   float t=1.-position.y;q=vec3(position.x,t,.105*exp(-d*.011)*smoothstep(2.,9.,d)*(1.-smoothstep(.45,.85,abs(to.y)/d)));
   vec3 p=spot.xyz+vec3(-e.y*position.x*(.35+3.9*t),-spot.w*t,e.x*position.x*(.35+3.9*t));
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
  fragmentShader:`varying vec3 q;void main(){
   float edge=1.-abs(q.x);float a=q.z*edge*edge*(1.-q.y)*(.35+1.4*exp(-q.y*5.));
   gl_FragColor=linearToOutputTexel(vec4(vec3(1.,.62,.30)*a,1.));}`}));
 mesh.frustumCulled=false;mesh.renderOrder=3;scene.add(mesh);
 let far=[1e9,0];
 return (x,z,changed)=>{
  if(!changed&&(x-far[0])**2+(z-far[1])**2<400)return;
  far=[x,z];let n=0;
  for(const l of list)if(!l.down&&(l.x-x)**2+(l.z-z)**2<170**2)at.set([l.x,l.y,l.z,l.y-H(l.x,l.z)],n++*4);
  geo.instanceCount=n;mesh.visible=n>0;spots.needsUpdate=true;
 };
}
/** Rain wraps around the camera on the GPU. Lamps and headlights light it up. */
function rain(scene){
 const count=light?500:1300,seeds=new Float32Array(count*6),ends=new Float32Array(count*2);
 for(let i=0;i<count;i++){for(let k=0;k<3;k++)seeds[i*6+k]=seeds[i*6+3+k]=Math.random();ends[i*2+1]=1}
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(seeds,3));geo.setAttribute('end',new T.BufferAttribute(ends,1));
 const lines=new T.LineSegments(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{...shared,time:clock},
  vertexShader:LIGHT+`attribute float end;uniform float time;varying vec3 hue;
  void main(){
   vec3 box=vec3(26.,13.,26.),p=position*box,fall=vec3(-.9,-9.5-3.*position.x,.5);
   p=mod(p+fall*mod(time,520.)-cameraPosition,box)-box*.5;
   vec3 w=cameraPosition+p;
   vec4 v=viewMatrix*vec4(w+fall*end*.034,1.);
   vec3 lit=nightLight(w,vec3(0.,.3,0.));
   hue=(vec3(.030,.040,.060)+min(lit,vec3(1.6))*.30)*smoothstep(13.,6.,length(p.xz))*smoothstep(1.4,3.,-v.z)*(1.-.75*end);
   gl_Position=projectionMatrix*v;
  }`,
  fragmentShader:'varying vec3 hue;void main(){gl_FragColor=linearToOutputTexel(vec4(hue,1.));}'}));
 lines.frustumCulled=false;lines.renderOrder=5;scene.add(lines);
}

const company=new Map();
/** Lamps of another player's car. A car that stops reporting goes dark. */
export function otherCar(id,x,z,dir,braking){if(night)company.set(id,{x,z,dir,braking,time:clock.value})}

export function nightfall(scene){
 if(!night)return ()=>{};
 // Shop fronts at the two busy corners shine on the street like the lamps do.
 for(const [x,z,rgb,power] of [[-148.7,-878.7,[1,.72,.42],1],[-174.8,-821.7,[1,.10,.05],.75],[90,-625,[1,.74,.45],1]])
  lamps.push({x,y:H(x,z)+3.2,z,rgb,power,down:false});
 rain(scene);
 const glow=halos(scene,420),cone=shafts(scene),grid=new Map(),CELL=40;
 for(const p of panes){const k=Math.floor(p.x/CELL)*4096+Math.floor(p.z/CELL);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(p)}
 const lampAt=shared.nightLamp.value,lampTint=shared.nightTint.value,glint=shared.nightGlint.value,glintTint=shared.nightHue.value;
 // The closest ones win. Strength runs out towards the first one left behind, so nothing pops.
 function nearest(list,n,x,z,write){
  const best=[];
  for(const o of list){
   const d=Math.hypot(o.x-x,o.z-z);
   if(best.length<=n||d<best[n].d){let i=best.length;while(i&&best[i-1].d>d)i--;best.splice(i,0,{o,d});if(best.length>n+1)best.pop()}
  }
  const edge=best[n]?.d??1e9;
  for(let i=0;i<n;i++)write(i,best[i]?.o,best[i]?T.MathUtils.clamp((edge-best[i].d)/(edge*.18+4),0,1):0);
 }
 let fallen=0;
 return (x,z)=>{
  const driving=x===car.x&&z===car.z,f=Math.sin(car.dir),g=-Math.cos(car.dir),y=H(x,z);
  const pitch=Math.atan((H(x+f*1.35,z+g*1.35)-H(x-f*1.35,z-g*1.35))/2.7),c=Math.cos(pitch);
  const stop=car.braking?1:.3;
  shared.beamAt.value.set([x+f*2.05,y+.68,z+g*2.05,driving?1:0]);
  shared.beamWay.value.set([f*c,Math.sin(pitch)-.012,g*c]);
  shared.tailAt.value.set([x-f*2.45,y+.72,z-g*2.45,driving?.55*stop:0]);
  const near=lamps.filter(l=>!l.down&&(l.x-x)**2+(l.z-z)**2<230**2);
  nearest(near,LAMPS,x+(driving?f*16:0),z+(driving?g*16:0),(i,l,k)=>{
   lampAt.set(l?[l.x,l.y,l.z,l.power*k]:[0,-99,0,0],i*4);if(l)lampTint.set(l.rgb,i*3);
  });
  // Own tail lamps, other cars, then the lit windows that face the street in front of the camera.
  let n=0;
  const put=(px,py,pz,w,rgb)=>{if(n<GLINTS){glint.set([px,py,pz,w],n*4);glintTint.set(rgb,n*3);n++}};
  if(driving)for(const s of [-.62,.62])put(x-f*2.2-g*s,y+.74,z-g*2.2+f*s,2.2*stop,[1,.04,.02]);
  glow.clear();
  for(const l of near)if(l.bulb)glow.add(l.x,l.y-.1,l.z,l.rgb,1.1,5.4);
  function car4(px,pz,dir,braking){
   const a=Math.sin(dir),b=-Math.cos(dir),h=H(px,pz);
   for(const s of [-.62,.62]){
    glow.add(px-a*2.24-b*s,h+.74,pz-b*2.24+a*s,[1,.05,.03],braking?.75:.22,braking?1.7:.9,-a,-b);
    glow.add(px+a*2.12-b*s,h+.65,pz+b*2.12+a*s,[1,.93,.8],.9,2.6,a,b);
   }
  }
  if(driving)car4(x,z,car.dir,car.braking);
  if(driving)for(const [id,o] of company){
   if(clock.value-o.time>.6){company.delete(id);continue}
   if((o.x-x)**2+(o.z-z)**2>200**2)continue;
   car4(o.x,o.z,o.dir,o.braking);
   if(n<GLINTS-2){
    const a=Math.sin(o.dir),b=-Math.cos(o.dir),ahead=(x-o.x)*a+(z-o.z)*b>0?1:-1;
    put(o.x+a*2.1*ahead,H(o.x,o.z)+.7,o.z+b*2.1*ahead,ahead>0?1.6:o.braking?1.1:.3,ahead>0?[1,.93,.8]:[1,.04,.02]);
   }
  }
  const ex=x-(driving?f*8:0),ez=z-(driving?g*8:0),rooms=[],first=n;
  for(let i=Math.floor(x/CELL)-1;i<=Math.floor(x/CELL)+1;i++)for(let j=Math.floor(z/CELL)-1;j<=Math.floor(z/CELL)+1;j++)
   for(const p of grid.get(i*4096+j)||[])if((ex-p.x)*p.nx+(ez-p.z)*p.nz>1.5)rooms.push(p);
  nearest(rooms,GLINTS-first,x+(driving?f*14:0),z+(driving?g*14:0),(i,p,k)=>{
   if(p)put(p.x,p.y,p.z,.55*k*T.MathUtils.clamp(((ex-p.x)*p.nx+(ez-p.z)*p.nz-1.5)/5,0,1),p.rgb);
  });
  while(n<GLINTS)put(0,-99,0,0,[0,0,0]);
  glow.flush();
  const out=lamps.reduce((s,l)=>s+l.down,0);cone(x,z,out!==fallen);fallen=out;
 };
}
