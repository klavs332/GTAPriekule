import * as T from 'three';
import {directionUV,probe} from './car-finish.js';

// Millimetres at the edge of the opening. The first triple identifies the
// original station, the second is the matching point on the facelift lens.
const stations=[
 [345,562,1944,335,565,1947],[355,604,1930,355,605,1931],
 [366,645,1913,379,637,1913],[379,662,1905,409,659,1897],
 [394,669,1899,449,669,1878],[680,668,1792,678,671,1792],
 [707,666,1773,706,670,1774],[730,672,1754,733,667,1757],
 [752,671,1742,755,660,1746],[768,648,1738,770,647,1738],
 [776,617,1738,776,632,1737],[778,597,1743,774,617,1741],
 [770,583,1750,765,602,1752],[757,577,1762,749,588,1766],
 [721,561,1794,716,572,1797],[641,561,1840,641,555,1841],
 [630,557,1845,630,554,1846],[612,551,1851,612,553,1852],
 [594,548,1857,594,553,1857],[575,551,1863,575,554,1863],
 [557,559,1868,557,558,1868],[549,565,1870,544,562,1872],
 [511,564,1882,511,569,1881],[474,564,1894,474,562,1895],
 [465,558,1897,464,559,1898],[447,550,1903,447,557,1902],
 [432,547,1909,432,556,1907],[419,550,1912,419,556,1911],
 [401,558,1917,405,557,1916],[394,564,1919,385,560,1924]
];

// Keep the bonnet's rolled edge and the inner return of the wing together.
export function seatLamp(p,i){
 const s=Math.sign(p.getX(i)),x=Math.abs(p.getX(i)-.001)*1000,y=p.getY(i)*1000,z=-p.getZ(i)*1000;
 if(x<336||x>787||y<540||y>690)return;
 let best,dist=39;
 for(const a of stations){
  const d=(x-a[0])**2+(y-a[1])**2+.23*(z-a[2])**2;
  if(d<dist){dist=d;best=a}
 }
 if(best){
  const [u,v,w,X,Y,Z]=best;
  p.setXYZ(i,p.getX(i)+s*(X-u)*.001,(y+Y-v)*.001,(w-z-Z)*.001);
 }
}

// Rubber channels where the wing meets the bonnet and where the lower
// headlamp trim rests on the bumper. The paths include the returns at the
// indicator and the edge of the wheel arch. All points are in body mm.
export function panelSeams(parts,dark){
 const bonnet=[[679,672,1793],[690,684,1777],[701,709,1744],[709,727,1706],
  [715,741,1668],[720,749,1627],[732,774,1516],[738,794,1417],[741,803,1343],
  [742,811,1270],[743,824,1144],[744,839,1017],[744,859,796],[744,868,741]];
 const sill=[[0,518,1978],[162,518,1971],[314,521,1967],[340,528,1956],
  [395,531,1934],[430,532,1923],[463,532,1911],[512,532,1895],[556,533,1880],
  [592,533,1867],[620,533,1858],[649,529,1848],[729,533,1798],[761,548,1775],
  [776,552,1763],[796,554,1745],[816,553,1728],[835,551,1712],[855,550,1695],[875,548,1678]];
 const divider=[[729,533,1798],[730,549,1792],[730,565,1787],[729,579,1786]];
 for(const side of [-1,1])for(const path of [bonnet,sill,divider]){
  const points=path.map(([x,y,d])=>new T.Vector3((side*x+.7)*.001,y*.001,-d*.001));
  parts.add(new T.TubeGeometry(new T.CatmullRomCurve3(points),path.length*2,path===bonnet?.00175:.00145,5),dark);
 }
}

// A common curve for the body seal, lens, divider and recessed backing.
export function lampBorder(side,lod=0){
 const v=(x,y,z)=>new T.Vector3((1+side*x)*.001,y*.001,-z*.001);
 const keys=stations.map(([,,,x,y,z])=>v(x,y,z)),curve=new T.CatmullRomCurve3(keys,true);
 const n=lod?1:3,rim=[];
 for(let i=0;i<keys.length;i++)for(let j=0;j<n;j++){
  rim.push(i===4?keys[4].clone().lerp(keys[5],j/n):curve.getPoint((i+j/n)/keys.length));
 }
 // On the facelift sedan the divider starts inboard of the bonnet gap.
 const top=keys[5].clone().lerp(keys[4],.092);
 const split=Array.from({length:4*n+1},(_,i)=>{
  const t=i/(4*n),p=top.clone().lerp(keys[15],t);
  p.x+=side*.013*Math.sin(Math.PI*t);p.z-=.002*Math.sin(Math.PI*t);return p;
 });
 const face=[...rim.slice(0,5*n),...split,...rim.slice(15*n+1)];
 const corner=[...rim.slice(5*n,15*n),...split.slice().reverse()];
 return {rim,split,face,corner,v};
}

// Loft the cover, its recessed tray and the separate turn signal reflector
// into the existing material batches. The fog lamps and side repeaters stay.
function*fitLenses(chassis,lod){
 const all={clear:[],black:[],blinker:[],alloy:[],lamp:[]};
 for(const s of [-1,1]){
  const {face,corner,v}=lampBorder(s,lod);
  for(const loop of [face,corner]){
   const tip=loop===corner,centre=tip?v(711,617,1796):v(510,612,1885);
   const build=(role,profile,depth)=>{
    const pos=[],idx=[],uv=[],n=loop.length;
    for(const [scale,d] of profile){
     const start=pos.length/3;
     for(const edge of loop){
      const p=centre.clone().lerp(edge,scale);
      pos.push(p.x,p.y,p.z+d*.001);
      uv.push((Math.abs(p.x-.001)-.637)*6.85,(.675-p.y)*8.);
     }
     if(start)for(let i=0;i<n;i++){
      const a=start+i,b=start+(i+1)%n;idx.push(a-n,b-n,a,b-n,b,a);
     }
    }
    const k=pos.length/3;
    pos.push(centre.x,centre.y,centre.z+depth*.001);uv.push(.5,.5);
    for(let i=0;i<n;i++)idx.push(k-n+i,k-n+(i+1)%n,k);
    if(s<0)idx.reverse();
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);g.computeVertexNormals();
    if(role==='clear'){
     // One polished surface across the two lamps. A triangle fan would
     // reflect the sky in streaks converging on its centre vertex.
     const dir=new T.Vector3(),{normal,uv}=g.attributes;
     for(let i=0;i<=k;i++){
      const x=Math.abs(pos[3*i]-.001),y=pos[3*i+1];
      const wrap=T.MathUtils.smoothstep(x,.616,.78);
      dir.set(s*(.29+.48*(x-.43)+.47*wrap),.205+3.6*(y-.61)+.14*wrap,-1).normalize();
      normal.setXYZ(i,dir.x,dir.y,dir.z);
      // Distance to the weather strip in the lens' local plane in mm.
      let d=99;
      if(i<n)d=0;
      else for(let j=0;j<n;j++){
       const a=loop[j],b=loop[(j+1)%n],dx=b.x-a.x,dy=b.y-a.y;
       const u=pos[3*i]-a.x,v=y-a.y;
       const t=T.MathUtils.clamp((u*dx+v*dy)/(dx*dx+dy*dy),0,1);
       d=Math.min(d,1000*Math.hypot(u-dx*t,v-dy*t));
      }
      uv.setXY(i,d,tip?1:0);
     }
    }
    all[role].push(g);
   };
   yield;build('clear',lod?[[1,-1],[.84,-2]]:[[1,-1],[.96,-2],[.84,-2],[.62,-2]],-2);
   yield;
   if(tip)build('blinker',[[1,2],[.8,6],[.51,13]],10);
   else build('black',[[1.025,2],[.99,5],[.95,21],[.93,84]],89);
  }
 }
 for(const [role,pieces] of Object.entries(all)){
  const g=chassis.getObjectByName('body '+role).geometry,a=g.attributes,p=a.position;
  if(role==='clear')g.setAttribute('uv',new T.BufferAttribute(new Float32Array(p.count*2),2));
  const old=g.index.array,idx=[];
  for(let i=0;i<old.length;i+=3){
   const j=old[i];
   if(p.getZ(j)<-1.69&&p.getY(j)>.54&&p.getY(j)<.68&&Math.abs(p.getX(j)-.001)>.326)continue;
   idx.push(j,old[i+1],old[i+2]);
  }
  let count=p.count;
  for(const piece of pieces){
   for(const i of piece.index.array)idx.push(i+count);
   count+=piece.attributes.position.count;
  }
  for(const [key,original] of Object.entries(a)){
   if(!pieces.length)break;
   const array=new original.array.constructor(count*original.itemSize);
   array.set(original.array);let off=original.array.length;
   for(const piece of pieces)if(piece.attributes[key]){
    const scale=key==='normal'?(array instanceof Int16Array?32767:array instanceof Float32Array?1:127):1;
    for(const value of piece.attributes[key].array)array[off++]=value*scale;
   }
   g.setAttribute(key,new T.BufferAttribute(array,original.itemSize,original.normalized));
  }
  g.setIndex(idx);
 }
}

// The E46's clear covers enclose two different optics on each side. Fit a
// convex projector, a recessed reflector and their chrome collars in one mesh.
// Profiles are radius and depth in mm, measured from the front of each bezel.
function inserts(lod){
 const pos=[],index=[],n=lod?16:40;
 const projector=[[0,-11],[15,-9],[26,-5],[31,2],[33,4],[35,0],[38,0],[40,4]];
 const reflector=[[0,9],[6,9],[9,27],[20,25],[31,17],[39,9]];
 const collar=[[42,5],[45,3],[46,0],[49,-1],[51,0],[53,1.5],[56,3],[56,64]];
 for(const s of [-1,1])for(const outer of [false,true]){
  const X=.00097+s*(outer?.588:.46),Y=.622,Z=outer?-1.819:-1.856;
  const rings=lod?[[0,0],[42,4],[50,0],[56,4],[56,64]]:[...(outer?projector:reflector),...collar];
  const centre=pos.length/3;
  pos.push(X,Y,Z+rings[0][1]*.001);
  for(const [r,d] of rings.slice(1)){
   const start=pos.length/3;
   for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n,x=r*.001*Math.cos(a),y=r*.0009*Math.sin(a);
    pos.push(X+x,Y+y,Z+d*.001+s*.16*x+.07*y);
    const k=start+i,j=start+(i+1)%n;
    if(start===centre+1)index.push(centre,j,k);
    else index.push(k-n,j-n,k, j-n,j,k);
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setIndex(index);g.computeVertexNormals();
 return g;
}

// Add light behind the car's existing lens textures. Keep the environment
// reflections applied by the common vehicle finish. All coordinates are local.
function optics(m,role,lights,code){
 const compile=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.customProgramCacheKey=()=>key+'-e46-'+role;
 m.onBeforeCompile=(shader,renderer)=>{
  compile.call(m,shader,renderer);
  shader.uniforms.e46Lights=lights;
  if(role==='lamp')shader.uniforms.opticRoad={value:probe};
  const flange=role==='cover'?'varying vec2 flange;\n':'';
  shader.vertexShader=flange+'varying vec3 optic;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\noptic=position;'+(flange?'flange=uv;':''));
  shader.fragmentShader=`
   ${flange}
   varying vec3 optic;
   uniform vec3 e46Lights;
   ${role==='lamp'?'uniform sampler2D opticRoad;'+directionUV:''}
   // Mip the fine vertical cuts in the prisms away as the car recedes.
   float ribs(float u){return cos(u*6.2831853)*(1.-smoothstep(.18,.5,fwidth(u)));}
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`{ ${code} }\n#include <opaque_fragment>`);
 };
}

export function*bmwLamps({chassis,cabin,lights,mats,lod,touring=false}){
 const {lamp,tail,blinker,clear,glass}=mats;
 clear.opacity=.17;
 yield*fitLenses(chassis,lod);yield;
 chassis.add(new T.Mesh(inserts(lod),lamp));
 // The touring carries its third brake lamp above the tailgate glass.
 if(!touring){
 // Recessed strip behind the sloping rear screen on the parcel shelf.
 const housing=new T.BoxGeometry(.278,.09,.18).translate(0,1.007,1.69);
 cabin.add(new T.Mesh(housing,mats.black));
 // Bond the emitter to the sloping screen. A bright stop lamp remains
 // legible even at a grazing angle through the tinted glass.
 optics(glass,'stop',lights,`
  float brake=smoothstep(.3,1.,e46Lights.x);
  vec2 p=vec2(optic.x/.132,(optic.y-1.034)/.0095);
  float strip=1.-smoothstep(.85,1.,max(abs(p.x),abs(p.y)));
  if(optic.z>1.65&&gl_FrontFacing){
   outgoingLight+=strip*(.018+brake*(1.08+.22*ribs(optic.x*104.)))*vec3(1.,.026,.009);
   outgoingLight+=brake*vec3(.17,.001,.0)*exp(-dot(p,p)*.33);
  }
 `);
 }
 // The dark moulding below the lens rises into a saddle between the bowls.
 optics(mats.black,'shroud',lights,`
  float x=abs(optic.x-.00097);
  if(optic.z< -1.69&&x>.32&&x<.69&&optic.y>.54&&optic.y<.675){
   float dx=abs(x-.524)-.064;
   float tray=optic.y-.553-.015*smoothstep(.03,.064,abs(dx));
   float lip=exp(-abs(tray-.005)*390.);
   float recess=length(vec2(dx,(optic.y-.622)/.9));
   float wall=.55+.45*smoothstep(.055,.078,recess);
   float bevel=.12*exp(-abs(recess-.062)*360.);
   vec3 tint=vec3(.93,.975,1.)*min(1.,irradiance.g*.5);
   float ridge=exp(-abs(tray-.017+.12*(x-.44))*1050.);
   outgoingLight=.084*outgoingLight+tint*((.01+.038*exp(-abs(tray)*45.))*wall+.06*lip+.24*bevel+.1*ridge);
  }
 `);
 optics(clear,'cover',lights,`
  if(optic.z<0.){
   vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
   float sky=smoothstep(.045,.5,ray.y);
   float grazing=1.-clamp(dot(geometryViewDir,normal),0.,1.);
   float light=min(1.,irradiance.g*.65);
   float edge=flange.x;
   float aa=clamp(fwidth(edge),.35,6.);
   float rim=1.-smoothstep(.0,1.05+aa,abs(edge-4.1));
   float trim=1.-smoothstep(.0,1.4+aa,abs(edge-6.));
   float shade=smoothstep(.649,.67,optic.y);
   vec3 wash=mix(vec3(.143,.148,.135),vec3(.62,.718,.715),sky)*light;
   // A reflection crossing both optics, interrupted by the rolled perimeter.
   vec3 reflection=incident(ray,1.65);
   vec3 coat=wash+mix(reflection,vec3(dot(reflection,vec3(.23,.65,.12))),.58)*.44;
   coat*=1.-.95*shade*shade;
   float dust=fract(52.982*fract(dot(floor(optic.xy*1580.),vec2(.06711,.00584))));
   float sparkle=smoothstep(.981,1.,dust)*(1.-smoothstep(.00068,.0016,length(fwidth(optic.xy))));
   coat+=light*sparkle;
   outgoingLight=rollOff(coat*(1.-.83*trim)+rim*light*.81);
   vec2 axis=vec2(abs(optic.x-.001)-.588,optic.y-.622);
   outgoingLight+=vec3(.73,.88,1.)*smoothstep(.15,.9,e46Lights.y)*.56*exp(-210.*dot(axis,axis));
   diffuseColor.a=clamp(.20+.21*sky+.43*grazing+.27*rim+.18*trim+.48*shade*shade+.42*sparkle-.09*flange.y,.13,.92);
  }
 `);
 optics(lamp,'lamp',lights,`
  float beam=smoothstep(.15,.9,e46Lights.y);
  float light=clamp(dot(reflectedLight.indirectDiffuse,vec3(.6,.9,.5)),.01,1.);
  vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
  vec3 env=radianceAt(opticRoad,directionUV(ray),2.);
  env=env/(.35+env);
  if(optic.y<.5){
   vec2 p=vec2(abs(optic.x-.00032)-.59255,optic.y-.33587)/vec2(.045,.0382);
   float d=length(p);
   float facets=.5+.5*ribs(p.x*6.+p.y*p.x*.5);
   float bowl=.048+.24*smoothstep(-.1,.55,-p.y)+.17*facets;
   bowl*=.38+.62*smoothstep(.12,.42,d);
   bowl+=.36*exp(-abs(d-.82)*26.)+.56*exp(-d*d*85.);
   outgoingLight=(vec3(.87,.94,1.)*bowl+.14*env)*light*(1.-smoothstep(.86,1.,d))+.036*min(outgoingLight,vec3(1.));
   outgoingLight+=vec3(1.,.81,.58)*beam*exp(-d*d*3.);
  }else{
   float x=abs(optic.x-.00097);
   bool outer=x>.524;
   vec2 p=vec2(x-(outer?.588:.46),(optic.y-.622)/.9);
   p*=1000.;
   float r=length(p),aa=min(16.,max(.2,fwidth(r)));
   float angle=atan(p.y,p.x);
   // The polished rims pick up fine highlights and the broad strip of sky
   // above the tree line. Keep the reflector silver even under dense leaves.
   light=clamp(irradiance.g*.58,.01,.84);
   env=mix(env,vec3(dot(env,vec3(.24,.64,.12))),.79);
   float up=p.y/max(r,1.);
   float sky=smoothstep(-.21,.32,ray.y);
   vec3 silver=vec3(.965,.99,1.)*(.033+.33*sky)+.54*env;
   vec3 shell=vec3(.008,.010,.011)+.023*env;
   vec3 face;
   if(!outer){
    // Broad curved mirror segments reflect different strips of the sky.
    // The crimped band around the reflector has much finer radial flutes.
    vec2 grid=vec2(length(p+vec2(64.,2.))*.053,(p.y-.14*p.x)*.066);
    vec2 tile=floor(grid),uv=fract(grid);
    float jitter=fract(52.982*fract(dot(tile,vec2(.06711,.00584))));
    float horizon=.47*uv.y+.31*(jitter-.5)+.46*ray.y+.024*p.y-.27;
    float lit=smoothstep(-.032,.04,horizon);
    float groove=smoothstep(.86,.99,max(uv.x,uv.y))*(1.-smoothstep(.75,1.9,aa));
    float shine=smoothstep(.66,.95,jitter)*smoothstep(.1,.24,uv.x);
    vec3 bowl=(.014+.082*env+lit*(.24+.66*jitter+.72*env)+shine*.34)*(1.-.81*groove);
    bowl+=vec3(.37,.4,.35)*exp(-abs(horizon)*28.);
    bowl*=.48+.52*smoothstep(5.,29.,r);
    float glint=exp(-abs(r-39.)*1.1);
    float flute=smoothstep(36.,41.,r);
    float cuts=ribs(angle*15.28);
    face=mix(shell+.19*env+.6*glint,bowl,smoothstep(6.,9.,r));
    face=mix(face,(silver+.04)*(.54+.53*cuts)+.37*glint,flute);
    face=mix(face,shell,smoothstep(49.,51.,r));
    face+=silver*.75*exp(-abs(r-51.)*1.4);
   }else{
    // Convex projector lens, stepped chrome collar and black outer barrel.
    face=vec3(.01,.021,.023)+vec3(.027,.047,.046)*sky+env*vec3(.12,.16,.17);
    face+=vec3(.25,.36,.41)*exp(-.89*abs(r-29.));
    face=mix(face,shell,smoothstep(30.,32.,r));
    float steps=.7+.3*ribs(angle*1.91);
    vec3 collar=silver*steps+.72*exp(-abs(r-33.)*1.28)+.23*smoothstep(.2,.8,up);
    face=mix(face,collar,smoothstep(30.,31.,r)*(1.-smoothstep(35.,37.,r)));
    float facet=smoothstep(.64,.77,steps+.28*sky);
    face+=silver*(.024+facet*1.4*smoothstep(.12,.83,up))*smoothstep(36.,39.,r);
    face+=silver*.54*exp(-abs(r-53.)*1.05);
   }
   outgoingLight=light*face;
   // The dipped beam fills the projector, with a warmer position bulb
   // inside the adjacent reflector. Light only grazes the chrome rims.
   if(outer){
    float cone=1.-smoothstep(26.-aa,30.+aa,r);
    outgoingLight+=vec3(.88,.96,1.)*beam*(cone*(.99+1.26*exp(-.006*r*r))+.17*exp(-r*r*.00082));
   }else{
    vec2 bulb=p+vec2(.5,22.);
    outgoingLight+=vec3(1.,.68,.37)*beam*(.9*exp(-dot(bulb,bulb)*.03)+.075*exp(-dot(bulb,bulb)*.00069));
   }
   // Concentric ridges in the barrel are visible through the glass from
   // the side, between the face of the insert and the recessed housing.
   float barrel=optic.z-(outer?-1.819:-1.856)-.00016*p.x-.000063*p.y;
   float thread=ribs(barrel*137.);
   vec3 surround=shell+silver*(.05+.095*thread)*smoothstep(-.64,.52,up);
   outgoingLight=mix(outgoingLight,max(vec3(.006),surround)*light,smoothstep(53.7,55.6,r));
  }
 `);
 // Project the original texture's prisms onto the facelift sedan's three
 // compartments. One height across the boot seam keeps the clear band level.
 const rearFinish=tail.onBeforeCompile;
 tail.onBeforeCompile=(shader,renderer)=>{
  rearFinish.call(tail,shader,renderer);
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   float rearX=abs(optic.x),rearY=optic.y-.009*smoothstep(.63,.74,rearX);
   float edge=clamp(.55*fwidth(rearY),.0007,.014);
   float lower=1.-smoothstep(.781-edge,.781+edge,rearY);
   float upper=smoothstep(.833-edge,.833+edge,rearY);
   float prism=.95+.08*ribs(rearX*104.)+.09*ribs(rearY*155.);
   float ruby=.3,silver=.42;
   #ifdef USE_MAP
    float u=.442+1.06*(rearX-.35);
    ruby=texture2D(map,vec2(u,clamp(.62-5.8*abs(rearY-.806),.09,.57))).r;
    silver=texture2D(map,vec2(u,clamp(.79+4.*(rearY-.806),.69,.89))).g;
   #endif
   float amber=exp(-1150.*(rearX-.607)*(rearX-.607));
   vec3 clearBand=vec3(1.,.99-.17*amber,.94-.41*amber)*(.33+1.55*silver);
   float reflector=.66+.13*ribs(rearX*360.)*ribs(rearY*390.);
   vec3 redBand=vec3(1.,.021,.013)*mix(reflector,.095+1.64*ruby,smoothstep(.739,.742,rearY));
   diffuseColor.rgb=prism*mix(clearBand,redBand,lower+upper);
  `);
 };
 optics(tail,'tail',lights,`
  vec2 cell=vec2((rearX-.608)*15.,(rearY-.871)*29.);
  vec2 reverse=vec2((rearX-.433)*27.,(rearY-.806)*55.);
  float bulb=exp(-dot(cell,cell)*1.5);
  float brake=smoothstep(.3,1.,e46Lights.x)*upper;
  float running=lower*(.10+.23*e46Lights.y);
  float filament=running*(.34+1.4*ruby)+brake*(.19+1.95*bulb)*(.52+sqrt(ruby));
  outgoingLight+=prism*filament*vec3(1.,.022,.006);
  outgoingLight+=brake*vec3(1.,.41,.10)*bulb*bulb*bulb*.39*prism;
  outgoingLight+=vec3(1.,.97,.83)*e46Lights.z*(1.-lower-upper)*exp(-dot(reverse,reverse))*prism*1.8;
 `);
 optics(blinker,'blinker',lights,`
  float x=abs(optic.x-.001),y=optic.y;
  vec2 p=vec2(x-.705,y-.622)*1000.;
  p.x-=.15*p.y;
  float r=length(p*vec2(1.05,.82));
  float rib=ribs((p.x+.004*p.y*p.y)*.137),cut=ribs((p.y-p.x*.12)*.249);
  float light=min(1.,irradiance.g*.8);
  vec2 tile=floor(vec2(p.x+.006*p.y*p.y,p.y)*vec2(.139,.175));
  float facet=fract(52.982*fract(dot(tile,vec2(.06711,.00584))));
  float bend=smoothstep(-.29,.17,-p.x*.027+facet-.52+.27*rib+.15*cut);
  vec3 chrome=outgoingLight*.86+light*vec3(.97,.98,.955)*(.046+.64*bend+.13*facet+.09*rib);
  vec2 amberZone=(p+vec2(1.+rib*5.,-1.+cut*3.))*vec2(.043,.051);
  float amber=exp(-dot(amberZone,amberZone))*(.45+.53*facet+.2*rib);
  vec3 bulb=mix(chrome,vec3(1.,.28,.018)*light,amber);
  vec3 side=light*vec3(.93,.965,1.)*(.35+.22*cut+.1*rib);
  outgoingLight=mix(bulb,side,smoothstep(37.,42.,r));
  outgoingLight+=light*(.63*exp(-abs(r-40.)*.62)+.45*exp(-abs(r-44.)*.72));
  outgoingLight*=1.-.86*exp(-abs(r-42.)*.88);
 `);
}
