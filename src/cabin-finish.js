// How everything inside a car answers to light. A cabin is a dark box with windows: daylight comes in
// through the glass, falls off towards the footwells and is thrown back by the road. So the daylight is
// worked out once when a cabin is built, in a coarse grid of cells (settle), the sun is followed through
// the panes in the shader, and what shines mirrors the windows and not some sky behind the roof.
// Every surface shares one program. All positions are metres from the origin of the cabin's group.
import * as T from 'three';
import {light,pick,ultra} from './device.js';
import {townAir} from './facade-light.js';

const EPS=1e-6,clamp=T.MathUtils.clamp;
// --- grain ----------------------------------------------------------------
/** Layers of the grain picture: slope in red and green, height or tone in blue. */
export const LEATHER=0,PLASTIC=1,CLOTH=2,BRUSHED=3,WOOD=4,FELT=5;
const LAYERS=6;
let grain=null;
function grains(){
 if(grain)return grain;
 const N=pick(64,128,256),data=new Uint8Array(N*N*4*LAYERS);
 let seed=7;const random=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const wrap=(a,n)=>((a%n)+n)%n;
 /** Tileable cells: distance to the nearest and to the second nearest centre. */
 function cells(n,squash=1){
  const px=Array.from({length:n*n},random),py=Array.from({length:n*n},random),one=new Float32Array(N*N),two=new Float32Array(N*N);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const x=i/N*n,y=j/N*n,cx=Math.floor(x),cy=Math.floor(y);let a=9,b=9;
   for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){
    const k=wrap(cy+v,n)*n+wrap(cx+u,n),d=Math.hypot((cx+u+px[k]-x)*squash,cy+v+py[k]-y);
    if(d<a){b=a;a=d}else if(d<b)b=d;
   }
   one[j*N+i]=a;two[j*N+i]=b;
  }
  return [one,two];
 }
 /** Smooth tileable noise with `nx` by `ny` knots. */
 function noise(nx,ny){
  const g=Array.from({length:nx*ny},random),s=t=>t*t*(3-2*t);
  return (i,j)=>{
   const x=i/N*nx,y=j/N*ny,cx=Math.floor(x),cy=Math.floor(y),fx=s(x-cx),fy=s(y-cy),at=(u,v)=>g[wrap(cy+v,ny)*nx+wrap(cx+u,nx)];
   return (at(0,0)*(1-fx)+at(1,0)*fx)*(1-fy)+(at(0,1)*(1-fx)+at(1,1)*fx)*fy;
  };
 }
 const smooth=T.MathUtils.smoothstep,height=new Float32Array(N*N);
 const fill=f=>{for(let j=0;j<N;j++)for(let i=0;i<N;i++)height[j*N+i]=f(i,j,j*N+i)};
 function store(layer,slope,tone=h=>h){
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const h=(u,v)=>height[wrap(j+v,N)*N+wrap(i+u,N)],k=(layer*N*N+j*N+i)*4;
   data[k]=clamp(128+(h(-1,0)-h(1,0))*slope*127,0,255);
   data[k+1]=clamp(128+(h(0,-1)-h(0,1))*slope*127,0,255);
   data[k+2]=clamp(tone(h(0,0))*255,0,255);data[k+3]=255;
  }
 }
 const step=N/256;
 {const [a,b]=cells(26,.8),[c,d]=cells(61),soft=noise(9,9);
  // Hide: pebbles of uneven size with creases between them.
  fill((i,j,k)=>smooth(b[k]-a[k],.02,.42)*(.72+.28*soft(i,j))+.16*smooth(d[k]-c[k],.02,.5));store(LEATHER,1.5/step);}
 {const [a,b]=cells(46),n=noise(64,64);
  // The moulded grain of a dashboard: finer and flatter than hide.
  fill((i,j,k)=>smooth(b[k]-a[k],.0,.5)*.8+.2*n(i,j));store(PLASTIC,1.25/step);}
 {const T0=16*step,n=noise(128,128);
  fill((i,j)=>{const u=i/T0,v=j/T0,over=(Math.floor(u)+Math.floor(v))%2,a=Math.sin(Math.PI*(u%1)),b=Math.sin(Math.PI*(v%1));
   return (over?a*(.6+.4*b):b*(.6+.4*a)*.9)*.85+.15*n(i,j)});store(CLOTH,.9/step);}
 {const fine=Array.from({length:N},random),long=noise(3,96),longer=noise(2,24);
  fill((i,j)=>.45*fine[j]+.35*long(i,j)+.2*longer(i,j));store(BRUSHED,.32/step);}
 {const bend=noise(3,4),wide=noise(4,9),pore=noise(24,128),streak=noise(6,64);
  // Walnut: wavy year rings along the trim, dark pores in the direction of the growth.
  fill((i,j)=>{const w=j/N*7+2.6*bend(i,j)+1.1*wide(i,j),ring=.5+.5*Math.sin(w*Math.PI*2);
   return clamp(.16+.5*ring**1.6+.25*streak(i,j)-.28*smooth(pore(i,j),.68,.92),0,1)});store(WOOD,.05/step);}
 {const a=noise(96,96),b=noise(150>N?N:150,150>N?N:150),c=noise(12,12);
  fill((i,j)=>.5*a(i,j)+.4*b(i,j)+.1*c(i,j));store(FELT,.8/step);}
 grain=new T.DataArrayTexture(data,N,N,LAYERS);
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter;
 grain.generateMipmaps=true;grain.anisotropy=pick(1,2,4,8);grain.needsUpdate=true;
 return grain;
}

// --- daylight -------------------------------------------------------------
const LOW=[-1,.24,-1.02],SPAN=[2,1.26,2.2],CELL=pick(.056,.05,.040,.034);
const NX=Math.round(SPAN[0]/CELL),NY=Math.round(SPAN[1]/CELL),NZ=Math.round(SPAN[2]/CELL);
/** Share of the open sky's light that comes from this direction: up, the skyline, the road. */
const sent=(x,y,z)=>y>.01?.5+.5*Math.min(1,y*1.5):y>-.01?.42:.2;
/**
 * Fills the grid: each cell looks in 26 directions until something stands in the way. Red, green and blue
 * hold where the light comes from, alpha the root of how much there is.
 */
const known=new Map(); // the same car is built again and again in the garage
const jobs=new Set();
let patient=false;
/** While `make` builds a car, its daylight is left for cabinWork(): from outside nobody misses it. */
export function later(make){patient=true;try{return make()}finally{patient=false}}
/** Goes on with the daylight that was left, for about so many milliseconds. Before anyone sits inside: all of it. */
export function cabinWork(time=Infinity){
 if(!jobs.size)return;
 const end=performance.now()+time;
 for(const job of jobs)do if(job.next().done){jobs.delete(job);break}while(performance.now()<end);
}
/** Gives the picture of the light to `put`, now or later. The function returned gives it up. */
function daylight(group,shell,skip,put){
 const key=JSON.stringify(shell);
 const show=()=>{
  const map=new T.Data3DTexture(known.get(key),NX,NY,NZ);
  map.magFilter=map.minFilter=T.LinearFilter;map.unpackAlignment=1;map.needsUpdate=true;put(map);
 };
 if(known.has(key)){show();return ()=>{}}
 const steps=measure(group,shell,skip),job=function*(){if(!known.has(key))known.set(key,yield*steps);show()}();
 job.next(); // where everything stands is noted before the car drives off
 if(patient)jobs.add(job);else while(!job.next().done);
 return ()=>jobs.delete(job);
}
function*measure(group,shell,skip){
 const solid=new Uint8Array(NX*NY*NZ),cell=[SPAN[0]/NX,SPAN[1]/NY,SPAN[2]/NZ],at=(i,j,k)=>(k*NY+j)*NX+i;
 const mark=(x,y,z)=>{
  const i=Math.floor((x-LOW[0])/cell[0]),j=Math.floor((y-LOW[1])/cell[1]),k=Math.floor((z-LOW[2])/cell[2]);
  if(i>=0&&j>=0&&k>=0&&i<NX&&j<NY&&k<NZ)solid[at(i,j,k)]=1;
 };
 group.updateMatrixWorld(true);
 const q=new Float64Array(9),back=new T.Matrix4().copy(group.matrixWorld).invert(),fit=.8*Math.min(...cell),things=[];
 group.traverse(o=>{if(o.isMesh&&!o.material.transparent&&!skip(o))things.push([o.geometry.attributes.position.array,o.geometry.index?.array,new T.Matrix4().multiplyMatrices(back,o.matrixWorld).elements])});
 yield;
 for(const [p,index,e] of things){
  const n=index?index.length:p.length/3;
  for(let t=0;t<n;t+=3){
   if(t%3000===2997)yield;
   for(let i=0;i<3;i++){
    const k=(index?index[t+i]:t+i)*3,x=p[k],y=p[k+1],z=p[k+2];
    q[i*3]=e[0]*x+e[4]*y+e[8]*z+e[12];q[i*3+1]=e[1]*x+e[5]*y+e[9]*z+e[13];q[i*3+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
   }
   const ax=q[0],ay=q[1],az=q[2],bx=q[3],by_=q[4],bz_=q[5],cx=q[6],cy=q[7],cz=q[8];
   const size=Math.sqrt(Math.max((ax-bx)**2+(ay-by_)**2+(az-bz_)**2,(bx-cx)**2+(by_-cy)**2+(bz_-cz)**2,(ax-cx)**2+(ay-cy)**2+(az-cz)**2)),s=Math.min(90,Math.ceil(size/fit));
   if(s<2){mark(ax,ay,az);continue}
   for(let i=0;i<=s;i++)for(let j=0;j<=s-i;j++){
    const u=i/s,w=j/s,r=1-u-w;mark(ax*r+bx*u+cx*w,ay*r+by_*u+cy*w,az*r+bz_*u+cz*w);
   }
  }
 }
 yield;
 // The body around it: doors below the glass, the roof, the bulkhead and the floor.
 const {screen:[by,bz,ty,tz],belt:[belt,wide],rail:[rail,narrow],roof}=shell,lean=(wide-narrow)/(rail-belt);
 for(let k=0;k<NZ;k++)for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){
  const x=Math.abs(LOW[0]+(i+.5)*cell[0]),y=LOW[1]+(j+.5)*cell[1],z=LOW[2]+(k+.5)*cell[2];
  if(y<belt&&x>wide-.01||y<.31||y>roof&&z>tz||y>rail&&x>narrow-.04||y<by-.01&&z<bz+.05||z>1.05&&(y<belt||y>rail-.04)||x>wide-lean*(y-belt)-.02&&y>belt&&Math.abs(z-shell.post)<.05)solid[at(i,j,k)]=1;
 }
 const sum=new Float32Array(NX*NY*NZ),dir=new Float32Array(NX*NY*NZ*3),ray=new Float32Array(NX*NY*NZ);
 let whole=0;
 for(let dz=-1;dz<=1;dz++)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
  const n=Math.abs(dx)+Math.abs(dy)+Math.abs(dz);if(!n)continue;
  yield;
  const f=1/Math.sqrt(n),ex=dx*f,ey=dy*f,ez=dz*f,weight=[0,.0476,.0381,.0321][n],outside=sent(ex,ey,ez);
  if(ey>=0)whole+=weight*outside*Math.max(.25,ey);
  const go=(d,N)=>d>0?[N-1,-1,-1]:[0,N,1],[i0,i1,is]=go(dx,NX),[j0,j1,js]=go(dy,NY),[k0,k1,ks]=go(dz,NZ);
  for(let k=k0;k!==k1;k+=ks)for(let j=j0;j!==j1;j+=js)for(let i=i0;i!==i1;i+=is){
   const u=i+dx,v=j+dy,w=k+dz,h=at(i,j,k);let l;
   if(u<0||v<0||w<0||u>=NX||v>=NY||w>=NZ)l=outside;else{const g=at(u,v,w);l=solid[g]?0:ray[g]}
   ray[h]=l;l*=weight;sum[h]+=l;dir[h*3]+=l*ex;dir[h*3+1]+=l*ey;dir[h*3+2]+=l*ez;
  }
 }
 // Soften the steps of the grid along slanted parts; cells inside of something hardly count.
 const beside=[-1,1,-NX,NX,-NX*NY,NX*NY];
 const soft=function*(from,k){
  const to=new Float32Array(from.length),share=new Float64Array(6);
  for(let h=0;h<solid.length;h++){
   if(h%12000===11999)yield;
   const own=solid[h]?.25:2;let w=own;
   for(let n=0;n<6;n++){const g=h+beside[n];w+=share[n]=g<0||g>=solid.length?0:solid[g]?.12:1}
   for(let c=0;c<k;c++){let t=Math.fround(from[h*k+c]*own);for(let n=0;n<6;n++)if(share[n])t=Math.fround(t+from[(h+beside[n])*k+c]*share[n]);to[h*k+c]=t/w}
  }
  return to;
 };
 const sum2=yield*soft(yield*soft(sum,1),1),dir2=yield*soft(yield*soft(dir,3),3),data=new Uint8Array(NX*NY*NZ*4);
 for(let h=0;h<sum.length;h++){
  const s=sum2[h]+EPS;
  for(let i=0;i<3;i++)data[h*4+i]=clamp(128+127*dir2[h*3+i]/s,0,255);
  data[h*4+3]=clamp(255*Math.sqrt(s/whole*.62),0,255);
 }
 return data;
}
const open=()=>{const t=new T.Data3DTexture(new Uint8Array([128,190,128,170]),1,1,1);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t};

// --- shader ---------------------------------------------------------------
const declare=`
uniform mat4 intoCabin;
uniform highp sampler3D cabinLight;
uniform vec4 pane,walls,posts;   // windscreen: y,z below and above. Sides: belt y, half width, rail y, half width. Roof, B pillar, rear end, screen edge.
uniform vec4 look;               // layer, tiles a metre, relief, tone
uniform vec3 skin;               // roughness, metal, sheen of cloth
uniform vec3 cluster,clusterGlow,lit;
${light?'':'uniform highp sampler2DArray grain;'}
varying vec3 cabPos,cabNormal,cabLocal,cabFace,cabGlow;
float between(float v,float a,float b,float w){return smoothstep(a-w,a+w,v)*(1.-smoothstep(b-w,b+w,v));}
/** How freely a ray leaves the cabin: 1 through a pane, 0 into the trim. "soft" widens the edges with the distance. */
float opening(vec3 p,vec3 d,float soft){
 float lean=(walls.y-walls.w)/(walls.z-walls.x),s=d.x<0.?-1.:1.;
 float gap=walls.y-s*p.x-lean*(p.y-walls.x),into=s*d.x+lean*d.y;
 vec2 up=normalize(vec2(pane.z-pane.x,pane.w-pane.y)),n=vec2(up.y,-up.x);
 float front=dot(pane.xy-p.yz,n),ahead=dot(d.yz,n);
 if(gap<0.||front<0.)return 1.;                        // already outside
 float side=into>1e-4?gap/into:99.,screen=ahead>1e-4?front/ahead:99.,top=d.y>1e-4?max(0.,posts.x-p.y)/d.y:99.,rear=d.z>1e-4?max(0.,posts.z-p.z)/d.z:99.;
 float t=min(min(side,screen),min(top,rear)),w=.006+soft*t;vec3 q=p+d*t;
 if(t==screen){
  float half_=walls.y-lean*(q.y-walls.x)-posts.w;
  return between(q.y,pane.x+.012,pane.z-.035,w)*(1.-smoothstep(half_-w,half_+w,abs(q.x)));
 }
 if(t==side){
  float edge=mix(pane.y,pane.w,(q.y-pane.x)/(pane.z-pane.x))+.085;
  return between(q.y,walls.x+.01,walls.z-.02,w)*smoothstep(edge-w,edge+w,q.z)*(1.-between(q.z,posts.y-.05,posts.y+.05,w))*(1.-smoothstep(1.35-w,1.35+w,q.z));
 }
 return t==rear?.7*between(q.y,walls.x+.05,walls.z-.05,w)*(1.-smoothstep(.5-w,.5+w,abs(q.x))):0.;
}
`;
const shade=`
 vec3 cabP=cabPos,cabN=normalize(cabNormal)*(gl_FrontFacing?1.:-1.),cabG=cabN;
 vec3 cabE=normalize((intoCabin*vec4(cameraPosition,1.)).xyz-cabP);
 vec3 tone=diffuseColor.rgb;float rough=skin.x;
 #if ! defined( SMOOTH )
 {
  // The same grain from three sides, so nothing is ever stretched.
  vec3 w=pow(abs(normalize(cabFace)),vec3(5.));w/=w.x+w.y+w.z;vec3 q=cabLocal*look.y;
  vec3 a=texture(grain,vec3(q.zy,look.x)).rgb,b=texture(grain,vec3(q.xz,look.x)).rgb,c=texture(grain,vec3(q.xy,look.x)).rgb;
  float h=dot(w,vec3(a.b,b.b,c.b));
  a=a*2.-1.;b=b*2.-1.;c=c*2.-1.;
  vec3 slope=w.x*vec3(0.,a.y,a.x)+w.y*vec3(b.x,0.,b.y)+w.z*vec3(c.xy,0.);
  cabN=normalize(cabN+slope*look.z);
  tone*=1.+look.w*(h-.5)*2.;rough=clamp(rough+look.z*(.5-h)*.25,.05,1.);
 }
 #endif
 if(dot(cabN,cabE)<.02)cabN=normalize(cabN+cabE*(.02-dot(cabN,cabE)));
 // Daylight that has found its way here through the windows.
 vec3 cell=(cabP+cabG*${(CELL*1.15).toFixed(4)}-vec3(${LOW.map(v=>v.toFixed(3))}))/vec3(${SPAN.map(v=>v.toFixed(3))});
 vec4 day=texture(cabinLight,cell);
 vec3 rim=abs(cell-.5);if(max(rim.x,max(rim.y,rim.z))>.5)day=vec4(.5,.75,.5,.8);
 float free=day.a*sqrt(day.a),fall=max(0.,.42+1.25*dot(day.rgb*2.-1.,cabN));
 vec3 dome=vec3(1.);
 #if NUM_HEMI_LIGHTS > 0
  dome=hemisphereLights[0].skyColor*.3183;
 #endif
 vec3 fill=dome*vec3(1.05,1.,.92)*(free*fall*6.4+.16+.50*free);
 vec3 sunny=vec3(0.),toSun=vec3(0.,1.,0.);
 #if NUM_DIR_LIGHTS > 0
 {
  toSun=mat3(intoCabin)*(directionalLights[0].direction*mat3(viewMatrix));
  float way=opening(cabP+cabG*.004,toSun,.018)*smoothstep(.02,.15,free);
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2
   if(way>.001)way*=sunShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowBias,vDirectionalShadowCoord[0],1.);
  #endif
  sunny=directionalLights[0].color*way*.3183;
 }
 #endif
 float grazing=dot(cabN,toSun);
 vec3 got=fill+sunny*max(0.,grazing);
 vec3 spot_=cameraPosition-vViewPosition*mat3(viewMatrix);
 if(nightState[0].x>0.){
  float lamps=lampsAt(spot_);
  if(lamps>0.)got+=lamps*vec3(1.,.64,.32)*(free*(.35+.65*max(0.,cabN.y))*1.1+.03);
  // The dials light the hood above them and the back of the wheel.
  vec3 to=cluster-cabP;float far=dot(to,to);
  got+=clusterGlow*nightState[0].x*max(0.,.25+dot(cabN,to)/sqrt(far+.0004))/(1.+far*140.);
 }
 // What shines shows the windows, and the dark cabin between them.
 vec3 ray=reflect(-cabE,cabN),out_=ray*mat3(intoCabin);
 float see=opening(cabP+cabG*.003,ray,.03+rough*rough*.75)*smoothstep(.0,.14,free);
 vec3 outside_=${light?'TOWN_AIR*mix(.32,.92,smoothstep(-.05,.3,out_.y))':'townSky(out_,.02+rough*.8)'};
 vec3 around=mix(dome*(.10+.45*free)*vec3(1.05,1.,.92),outside_,see);
 float facing=clamp(dot(cabN,cabE),0.,1.),glance=pow(1.-facing,5.);
 vec3 base=mix(vec3(.040),tone,skin.y);
 vec3 mirrored=base+(1.-base)*glance*(1.-rough)*(1.-rough*.35);
 float tight=2./pow(max(rough,.09),4.)-2.;
 float glint=min(6.,(tight+2.)*.125*pow(max(0.,dot(ray,toSun)),max(1.,tight)));
 vec3 result=tone*got*(1.-skin.y)+mirrored*(around*(1.-.45*rough)+sunny*glint*step(0.,grazing));
 // Fibres of cloth catch the light at the edge.
 result+=tone*got*skin.z*pow(1.-facing,3.);
 // Print and symbols that are lit from behind after dark.
 result+=lit*mix(vec3(.30*step(.001,cabGlow.r+cabGlow.g)),cabGlow,nightState[0].x)*tone*smoothstep(.10,.55,max(tone.r,max(tone.g,tone.b)))*1.2;
 #ifdef PANE
  // Clear glass: only its reflection is drawn.
  diffuseColor.a=clamp(.012+(.045+.9*glance)*mix(.25,1.,see),0.,.8);
  result=around+sunny*glint*.2/max(diffuseColor.a,.02);
 #endif
 outgoingLight=result;
`;
// The windscreen seen from inside: the lit top of the dashboard mirrored in it, dust and wiper marks towards the sun.
const screenShade=`
 vec3 cabP=cabPos,cabE=normalize((intoCabin*vec4(cameraPosition,1.)).xyz-cabP),cabN=normalize(cabNormal);
 if(dot(cabN,cabE)<0.)cabN=-cabN;
 vec3 dome=vec3(1.),sunlight=vec3(0.),toSun=vec3(0.,1.,0.);
 #if NUM_HEMI_LIGHTS > 0
  dome=hemisphereLights[0].skyColor*.3183;
 #endif
 vec3 ray=reflect(-cabE,cabN);float shine=.05+.8*pow(1.-abs(dot(cabN,cabE)),5.);
 // Where the reflected ray meets the top of the dashboard.
 float t=ray.y<-.02?(cabP.y-skin.x)/-ray.y:9.;vec3 q=cabP+ray*t;
 float hit=(1.-smoothstep(.25,.75,t))*smoothstep(pane.y-.02,pane.y+.05,q.z)*(1.-smoothstep(skin.y-.10,skin.y,q.z));
 vec3 top=diffuseColor.rgb*dome*.9;float lightAt=0.;
 #if NUM_DIR_LIGHTS > 0
  toSun=mat3(intoCabin)*(directionalLights[0].direction*mat3(viewMatrix));
  float open_=1.;
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2
   open_=sunShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowBias,vDirectionalShadowCoord[0],1.);
  #endif
  sunlight=directionalLights[0].color*.3183*open_;
  top+=diffuseColor.rgb*sunlight*max(0.,toSun.y)*opening(vec3(q.x,skin.x+.01,q.z),toSun,.02);
 #endif
 vec3 veil=top*hit*shine*1.5;
 // Dust: finer than a pixel far off, a few specks close by. It lights up only against the sun.
 vec3 g=texture(grain,vec3(cabP.xy*3.1,5.)).rgb,s=texture(grain,vec3(cabP.xy*7.7+.3,0.)).rgb;
 float speck=smoothstep(.62,.9,g.b)*.5+smoothstep(.55,.95,s.b)*.25+.35;
 float wiped=1.-.55*smoothstep(.62,.58,length((cabP.xy-vec2(-.28,pane.x-.05))*vec2(.92,1.35)))-.4*smoothstep(.55,.51,length((cabP.xy-vec2(.32,pane.x-.05))*vec2(.92,1.35)));
 float toward=max(0.,dot(-cabE,toSun));
 veil+=(sunlight*(.010*pow(toward,3.)+.09*pow(toward,24.))+dome*.0022)*speck*clamp(wiped,.35,1.);
 // The tinted band and the black print around the edge.
 float up=(cabP.y-pane.x)/(pane.z-pane.x);
 float tint=smoothstep(.90,1.,up)*.30;
 diffuseColor.a=clamp(max(tint,max(veil.r,max(veil.g,veil.b))*1.15),0.,.9);
 outgoingLight=veil/max(diffuseColor.a,.002);
`;
const cut=/#include <(lights_phong_fragment|lights_fragment_begin|lights_fragment_maps|lights_fragment_end)>/g;

/**
 * The look of one cabin. `shell` has screen [y,z below, y,z above], belt and rail [y, half width], roof, post
 * (z of the B pillar), rear, dash (height and rear edge of its top) and glow (colour of its lights after dark).
 */
export function cabinFinish(shell){
 const {screen,belt,rail,roof,post,rear=1.1}=shell;
 const into={value:new T.Matrix4()},last=new T.Matrix4();last.elements[0]=NaN;
 const shared={intoCabin:into,cabinLight:{value:open()},
  pane:{value:new T.Vector4(...screen)},walls:{value:new T.Vector4(...belt,...rail)},posts:{value:new T.Vector4(roof,post,rear,.05)},
  cluster:{value:new T.Vector3(...shell.cluster??[-.355,.86,-.3])},clusterGlow:{value:new T.Color(...shell.glow??[.02,.02,.02])}};
 const made=new Set();
 function material(color,{layer=PLASTIC,tiles=22,relief=0,tone=0,rough=.6,metal=0,sheen=0,map=null,defines={},body=shade,...rest}={}){
  const m=new T.MeshPhongMaterial({color,map,side:T.DoubleSide,...rest}),smooth=light||!relief&&!tone;
  m.defines={NO_SNOW:1,...smooth&&{SMOOTH:1},...defines};
  const own={look:{value:new T.Vector4(layer,tiles,relief,tone)},skin:{value:new T.Vector3(rough,metal,sheen)},lit:{value:new T.Color(1,1,1)},...!light&&{grain:{value:grains()}}};
  m.userData.cabin=own;
  m.defaultAttributeValues={glow:[0,0,0]};m.forceSinglePass=true;
  m.customProgramCacheKey=()=>body===shade?'cabin':'cabin-screen';
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,shared,own);
   s.vertexShader=`uniform mat4 intoCabin;attribute vec3 glow;varying vec3 cabPos,cabNormal,cabLocal,cabFace,cabGlow;\n`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    {mat4 m=intoCabin*modelMatrix;cabPos=(m*vec4(position,1.)).xyz;cabNormal=mat3(m)*normal;cabLocal=position;cabFace=normal;cabGlow=glow;}`);
   s.fragmentShader=s.fragmentShader.replace('void main() {',townAir+declare+'void main() {').replace(cut,'').replace('#include <opaque_fragment>',body+'\n#include <opaque_fragment>');
  };
  made.add(m);return m;
 }
 /** Everything in `group` follows the car. Call when the last mesh is in place. `apart` meshes do not stop any light. */
 function settle(group,apart=()=>false){
  const drop=daylight(group,shell,o=>apart(o),map=>{shared.cabinLight.value.dispose();shared.cabinLight.value=map});
  const follow=()=>{if(!last.equals(group.matrixWorld)){last.copy(group.matrixWorld);into.value.copy(last).invert()}};
  group.traverse(o=>{
   if(!o.isMesh)return;
   o.castShadow=false;
   if(!o.material.userData.cabin)return;
   o.receiveShadow=true;o.onBeforeRender=follow;
  });
  // The grid belongs to one of the materials, so it goes when the car goes.
  const [first]=made;first?.addEventListener('dispose',()=>{drop();shared.cabinLight.value.dispose()});
 }
 return {material,settle,shell,
  /** The pane of the windscreen itself. `color` is the top of the dashboard. */
  windscreen:color=>material(color,{rough:shell.dash?.[0]??.9,metal:shell.dash?.[1]??-.3,body:screenShade,transparent:true,depthWrite:false}),
  glass:()=>material(0x000000,{rough:.05,transparent:true,depthWrite:false,defines:{PANE:1}})};
}

/** The surfaces most cabins are made of. `tints` replaces single colours. */
export function cabinMaterials(look,shades={}){
 const tints=Object.fromEntries(Object.entries(shades).map(([k,v])=>[k,[16,8,0].reduce((sum,b)=>{const c=v>>b&255;return sum|Math.min(255,Math.round(c*(1+.40*Math.max(0,1-c/140))))<<b},0)]));
 const {material}=look,c={charcoal:0x3a3b3d,black:0x1d1e20,trim:0x2a2b2d,leather:0x29292b,edge:0x6a6d70,chrome:0xd2d6d9,satin:0x9a9ea2,
  pillar:0x8d8b84,headliner:0xa3a199,carpet:0x17181a,cloth:0x33363a,thread:0x4a4a4c,rubber:0x0c0d0e,wood:0x5a2f16,...tints};
 return {
  charcoal:material(c.charcoal,{tiles:20,relief:.34,tone:.10,rough:.62}),                    // soft top of the dashboard
  black:material(c.black,{tiles:26,relief:.16,rough:.52}),                                   // hard plastic
  trim:material(c.trim,{tiles:24,relief:.20,rough:.50}),                                     // moulded panels
  leather:material(c.leather,{layer:LEATHER,tiles:16,relief:.42,tone:.14,rough:.46}),
  edge:material(c.edge,{rough:.36,metal:.35}),
  chrome:material(c.chrome,{rough:.12,metal:1}),
  satin:material(c.satin,{layer:BRUSHED,tiles:14,relief:.22,tone:.10,rough:.34,metal:.85}),
  pillar:material(c.pillar,{layer:CLOTH,tiles:15,relief:.22,tone:.10,rough:.85,sheen:.15}),
  headliner:material(c.headliner,{layer:FELT,tiles:9,relief:.30,tone:.12,rough:.95,sheen:.2}),
  carpet:material(c.carpet,{layer:FELT,tiles:8,relief:.8,tone:.35,rough:1,sheen:.3}),
  cloth:material(c.cloth,{layer:CLOTH,tiles:9,relief:.55,tone:.22,rough:.9,sheen:.35}),
  hide:material(c.cloth,{layer:LEATHER,tiles:15,relief:.40,tone:.14,rough:.48}),             // leather of seats and doors
  thread:material(c.thread,{rough:.8}),
  rubber:material(c.rubber,{rough:.7}),
  gloss:material(0x070809,{rough:.10})
 };
}
export {ultra};
