import * as T from 'three';
import {finish} from './car-finish.js';
import {detail} from './bodywork.js';

// Coordinates run along the bumper from the badge, then vertically, in metres.
// Use the same rounded opening for the paint mask, light tray and clear cover.
export const aperture=[
 [.346,.635],[.350,.678],[.370,.711],[.410,.737],[.485,.750],[.625,.761],
 [.720,.763],[.775,.753],[.805,.732],[.818,.698],[.810,.653],[.786,.622],
 [.738,.606],[.65,.602],[.476,.604],[.383,.609],[.357,.617]
];

// Each opening runs from the bottom inner corner around the top edge.
export const vents=[
 [[0,.609],[0,.735],[.286,.734],[.358,.729],[.342,.669],[.336,.611]],
 [[0,.300],[0,.397],[.388,.396],[.405,.384],[.401,.314],[.391,.300]],
 [[.453,.315],[.46,.378],[.477,.391],[.698,.39],[.74,.382],[.766,.357],[.758,.327],[.742,.312],[.69,.303],[.471,.302]]
];

// The Golf's painted shell has a second UV map marking window cut-outs,
// rubber and open light sockets. Keep that map independent of the paint coat.
export function golfSkin([map,mask],street,lights,arches,glass=false){
 const m=new T.MeshPhongMaterial({map,shininess:glass?320:410,specular:0x303030,side:T.DoubleSide,transparent:glass,depthWrite:!glass});
 m.defines={NO_SNOW:1};m.userData.finish=mask;
 finish(m,glass?'glass':'paint',street);
 const before=m.onBeforeCompile;
 m.customProgramCacheKey=()=>glass?'golf-glass':arches?'golf-body':'golf-roof';
 m.onBeforeCompile=(sh,r)=>{
  before.call(m,sh,r);
  sh.uniforms.trimMap={value:mask};
  sh.uniforms.golfLights=lights;
  if(arches)sh.uniforms.wells={value:new T.Vector4(...arches)};
  sh.fragmentShader='uniform sampler2D trimMap;uniform vec3 golfLights;uniform vec4 wells;\n'+sh.fragmentShader
   .replace('#include <map_fragment>',`
    vec3 trim=texture2D(trimMap,vMapUv).rgb;
    ${arches?`
     if(min(length(carPoint.zy-wells.xz),length(carPoint.zy-wells.yz))<wells.w)discard;
     if(carPoint.z< -1.7&&trim.b>.45)discard;
    `:''}
    ${glass?'if(trim.r<.86)discard;':'if(trim.r>=.86)discard;'}
    #include <map_fragment>
   `)
   .replace('#include <opaque_fragment>',`
    ${glass?`
     if(carPoint.z>1.49&&gl_FrontFacing){
      float stop=1.-smoothstep(.88,1.,max(abs(carPoint.x/.151),abs((carPoint.y-1.321)/.009)));
      float brake=smoothstep(.35,1.,golfLights.x);
      outgoingLight+=stop*vec3(1.,.021,.003)*(.038+1.6*brake);
     }
    `:`
     float rubber=1.-smoothstep(.23,.48,trim.r);
     outgoingLight=mix(outgoingLight,diffuseColor.rgb*(.54*irradiance+.14),rubber);
    `}
    ${arches?`
     // Two-tone prismatic clusters around the rear quarter and a clear
     // reverse cell. Filter the moulded prisms at ordinary chase distance.
     if(carPoint.z>1.5&&trim.g>.03){
      float x=abs(carPoint.x),y=carPoint.y;
      vec2 uv=vec2(x-.57*carPoint.z,y)*vec2(247.,260.);
      vec2 cuts=cos(uv*6.283)*(1.-smoothstep(vec2(.15),vec2(.55),fwidth(uv)));
      float cells=.95+.26*cuts.x+.14*cuts.y;
      vec2 p=vec2(x-.64,y-.757)*vec2(12.,23.);
      float bulb=exp(-dot(p,p));
      float white=trim.b;
      float brake=smoothstep(.28,1.,golfLights.x)*smoothstep(.56,.78,trim.g);
      float running=.23*golfLights.y;
      vec3 filament=vec3(1.,.026,.007)*(running+brake*(.48+1.52*bulb));
      filament+=vec3(.18,.18,.06)*brake*bulb*bulb;
      vec3 lens=mix(outgoingLight,diffuseColor.rgb*(.53*irradiance+.12),.72);
      outgoingLight=(.08*outgoingLight+cells*(lens+mix(filament,vec3(1.,.96,.79)*golfLights.z,white)));
     }
    `:''}
    #include <opaque_fragment>
   `);
 };
 return m;
}

export function golfFinish(mats,street){
 for(const [role,surface] of Object.entries({paint:'paint',mirror:'mirror',alloy:'alloy',steel:'hardware',disc:'rotor',black:'black'})){
  finish(mats[role],surface,role==='paint'||role==='mirror'?street:null);
 }
 mats.alloy.color.set(0xb9bdc3);
 mats.black.color.set(0x121418);
}

// One draw for the eight reflectors. A separate local coordinate on every
// vertex keeps the optical cuts centred as the glass turns around the wing.
function silver(lights){
 const m=finish(new T.MeshPhongMaterial({side:T.DoubleSide,shininess:110}),'alloy');
 m.defines={NO_SNOW:1};
 const before=m.onBeforeCompile;
 m.customProgramCacheKey=()=>'golf-optics';
 m.onBeforeCompile=(sh,r)=>{
  before.call(m,sh,r);
  sh.uniforms.golfLights=lights;
  sh.vertexShader='attribute vec3 bulb;varying vec3 lens;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlens=bulb;');
  sh.fragmentShader='varying vec3 lens;uniform vec3 golfLights;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 xy=lens.xy;
   float d=length(xy),angle=atan(xy.y,xy.x+.00001);
   float edge=.5+.5*cos(angle*44.)*(1.-smoothstep(.015,.085,fwidth(angle)));
   vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
   vec3 road=incident(ray,2.4);
   float daylight=clamp(irradiance.g*.6,.035,1.);
   float sky=smoothstep(-.23,.26,ray.y);
   vec3 mirror=.34*road+vec3(.92,.97,1.)*daylight*(.062+.32*sky);
   vec3 metal=mirror*(.78+.22*cos(angle*18.)+.31*edge);
   metal+=vec3(.91,.97,1.)*daylight*(.05+.28*smoothstep(-.1,.63,-xy.y));
   metal=mix(metal,.35*mirror,smoothstep(.76,.8,d));
   metal+=mirror*(.61+.56*edge)*exp(-abs(d-.888)*33.);
   metal*=1.-.94*smoothstep(.94,1.,d);
   vec3 cap=mirror*vec3(.63,.65,.68);
   if(lens.z<.5){
    cap=.24*mirror+vec3(.039,.042,.058)*daylight;
    cap+=vec3(.09,.16,.21)*exp(-abs(d-.218)*39.)+.61*exp(-dot(xy-vec2(.08,.14),xy-vec2(.08,.14))*370.);
   }
   if(lens.z>2.5)cap=vec3(.85,.345,.11)*daylight;
   if(lens.z>1.5&&lens.z<2.5)cap=vec3(.057,.086,.093)*daylight+.22*road;
   float size=lens.z>1.5?.56:(lens.z<.5?.285:.16);
   outgoingLight=mix(cap,metal,smoothstep(size-.04,size,d));
   outgoingLight+=daylight*.6*exp(-abs(d-size)*48.);
   float beam=smoothstep(.12,.98,golfLights.y);
   if(lens.z<.5)outgoingLight+=vec3(1.,.88,.66)*beam*(.57+3.1*exp(-6.*d*d));
   #include <opaque_fragment>
  `);
 };
 return m;
}

// Shared normals smooth the clear cover on the closed loops, while
// separate rows keep the small steps in each reflector visible up close.
function loft(rows,tag,closed=true){
 const pos=[],index=[],n=rows[0].length,bulb=[];
 for(const row of rows)for(const p of row){
  pos.push(p[0],p[1],p[2]);
  if(tag!=null)bulb.push(p[3],p[4],tag);
 }
 const different=(i,j)=>pos[i*3]!==pos[j*3]||pos[i*3+1]!==pos[j*3+1]||pos[i*3+2]!==pos[j*3+2];
 for(let k=1;k<rows.length;k++)for(let j=0;j<(closed?n:n-1);j++){
  const a=k*n+j,b=k*n+(j+1)%n;
  if(different(a-n,b-n))index.push(a-n,b-n,a);
  if(different(a,b))index.push(b-n,b,a);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 if(tag!=null)g.setAttribute('bulb',new T.Float32BufferAttribute(bulb,3));
 g.setIndex(index);g.computeVertexNormals();return g;
}

// Radial ends and softly rolled shoulders on the bumper and door guards.
// Finishing them in the paint batch keeps the original draw count.
export function golfBand(parts,at,L,material,a,b,lo,hi,h,side,rise){
 const low=detail.grid<1,len=b-a,r=Math.min(.024,(hi-lo)*.43);
 const n=Math.max(2,Math.ceil(len/(low?.098:.044)));
 const stations=Array.from({length:n+1},(_,i)=>r+(len-2*r)*i/n);
 if(a>.003)stations.unshift(0,.27*r);else stations[0]=0;
 if(b<L-.003)stations.push(len-.27*r,len);else stations[stations.length-1]=len;
 const shape=low?[[0,-.2],[.24,1],[.8,1],[1,-.2]]:[[0,-.22],[.078,.61],[.23,.94],[.65,1],[.895,.75],[1,-.22]];
 parts.add(loft(shape.map(([f,g])=>stations.map(d=>{
  const u=Math.min(a>.003?d:r,b<L-.003?len-d:r,r)/r;
  const half=.5+.5*Math.sqrt(u*(2-u));
  const y=lo+(hi-lo)*(.5+(f-.5)*half)+rise*d/len;
  return at(a+d,y,h*(g*(.45+.55*u)-.67*(1-u)),side);
 })),null,false),material);
}

function grille(parts,mats,at,sign,low){
 const point=(s,y,d)=>at(s,y,d,sign);
 for(const [id,p] of vents.entries()){
  const top=id===0,outer=id===2,segments=low?4:9;
  const start=p[0][0],end=Math.max(...p.map(v=>v[0]));
  const base=top?.61:.301,high=top?.735:.394;
  const edge=[];
  for(let i=0;i<p.length;i++){
   const [s,y]=p[i],[S,Y]=p[(i+1)%p.length],n=1+Math.floor(Math.abs(S-s)*segments*3);
   for(let j=0;j<n;j++)edge.push([s+(S-s)*j/n,y+(Y-y)*j/n]);
  }
  const rim=(k,d)=>edge.map(([s,y])=>point(s+(outer?s-start-(end-start)*.5:s*.5)*k,y+(y-.5*(base+high))*k,d));
  parts.add(loft([rim(.036,-.007),rim(.012,.002),rim(-.028,.002),rim(-.059,-.012)]),mats.paint);
  parts.add(loft([rim(-.055,-.01),rim(-.13,-.049),rim(-1,-.061)]),mats.dark);
  // Leave the central spine behind the VW badge clear. The slats slope
  // downwards into the radiator cavity with a narrow rolled leading edge.
  const profile=top?[[-.009,-.024],[-.006,.009],[-.004,.016],[.003,.016],[.007,.010],[.015,-.026]]:
   [[-.005,-.022],[-.004,.002],[.002,.004],[.009,-.018]];
  for(const y of top?[.648,.693]:[.325,.349,.373]){
   const left=top?.047:outer?.46:0,right=top?.339+(y-.647)*.2:outer?.748:.398;
   const rows=profile.map(([v,d])=>Array.from({length:segments+1},(_,i)=>{
    const t=i/segments;return point(left+(right-left)*t,y+v-.003*t*t,d);
   }));
   parts.add(loft(rows,null,false),top?mats.paint:mats.black);
  }
  if(!low)for(let s=start+.076;s<end-.04;s+=.089){
   const points=[base+.004,high-.005].map(y=>point(s,y,-.021));
   parts.rod(mats.dark,...points,.004,4);
  }
 }
}

// The tail lens sweeps around the corner of the wing. A curved clear skin
// picks up the sky over the coloured prisms on the underlying body surface.
function tailGlass(parts,at,body,cover,side,low){
 const rows=low?5:9,cols=low?9:18;
 const grid=Array.from({length:rows+1},(_,j)=>{
  const v=j/rows,y=.707+.243*v;
  const right=body.sz(1.592+.144*v),left=body.length-.481-.043*v*v;
  return Array.from({length:cols+1},(_,i)=>{
   const u=i/cols,d=.003+.011*Math.sin(u*Math.PI)*Math.sin(v*Math.PI);
   return at(left+(right-left)*u,y,d,side);
  });
 });
 parts.add(loft(grid,null,false),cover);
}

export function golfNose({body,mats,parts,lights,at,band}){
 const low=detail.grid<1,{paint,dark,black}=mats;
 const cover=finish(new T.MeshPhongMaterial({color:0x8c939a,side:T.DoubleSide,transparent:true,opacity:.175,depthWrite:false,shininess:260}),'clear');
 cover.defines={NO_SNOW:1};cover.forceSinglePass=true;
 const reflectors=silver(lights);
 const curve=new T.CatmullRomCurve3(aperture.map(p=>new T.Vector3(...p,0)),true);
 const path=curve.getPoints(aperture.length*(low?1:3)).slice(0,-1);
 for(const sign of [-1,1]){
  const loop=(scale,offset)=>path.map(({x,y})=>at(.581+(x-.581)*scale,.68+(y-.68)*scale,offset,sign));
  const centre=loop(0,.01);
  parts.add(loft([loop(1.027,-.011),loop(1.014,.003),loop(.985,.005),loop(.97,-.011)]),dark);
  parts.add(loft([loop(.973,-.004),loop(.951,-.012),loop(.92,-.024),loop(.91,-.069),loop(0,-.081)]),mats.alloy);
  parts.add(loft([loop(1,.004),loop(.94,.008),loop(.57,.011),centre]),cover);
  // Dipped and main beams, fog projector and amber indicator.
  for(const [id,s,y,rx,ry] of [[0,.646,.682,.086,.069],[1,.436,.679,.062,.057],[2,.532,.644,.032,.030],[3,.534,.717,.030,.026]]){
   const profile=low?[[0,24],[.77,9],[.9,5],[1,17],[1,60]]:
    [[0,18],[.16,17],[.21,33],[.48,29],[.77,12],[.805,9],[.87,6],[.92,7],[1,16],[1,69]];
   const count=low?14:id<2?36:20;
   const rows=profile.map(([r,d])=>Array.from({length:count},(_,i)=>{
    const a=2*Math.PI*i/count,u=r*Math.cos(a),v=r*Math.sin(a);
    const p=at(s+rx*u,y+ry*v,0,sign);
    p[2]+=d*.001;return [...p,u,v];
   }));
   parts.add(loft(rows,id),reflectors);
  }
  grille(parts,mats,at,sign,low);
  tailGlass(parts,at,body,cover,sign,low);
  // Body-colour edges of the lower intakes and rolled lip of the valance.
  band(paint,0,.757,.282,.299,.009,sign,.002);
  band(black,0,body.sz(-1.659),.183,.218,.019,sign,.017);
 }
}

// Raised metalwork over a deep black dish. The front roundel leans back with
// the grille, while the smaller badge on the tailgate is almost vertical.
export function golfBadges(parts,mats){
 const low=detail.grid<1;
 for(const [sign,r,y,z,lean] of [[-1,.068,.676,-2.092,.27],[1,.051,.886,1.936,.12]]){
  const n=low?24:48;
  const ring=(radius,d)=>Array.from({length:n},(_,i)=>{
   const a=2*Math.PI*i/n,h=Math.sin(a)*radius*r;
   return [Math.cos(a)*radius*r,y+h*Math.cos(lean)+d*Math.sin(lean),z+sign*(d*Math.cos(lean)-h*Math.sin(lean))];
  });
  const dish=[ring(1.045,-.031),ring(1.044,-.004),ring(.99,.001),ring(.85,.002),ring(0,.004)];
  parts.add(loft(dish),mats.dark);
  parts.add(loft([ring(1,-.005),ring(.99,.004),ring(.95,.006),ring(.872,.006),ring(.855,.004),ring(.855,0)]),mats.alloy);
  const v=[[-.552,.68],[-.42,.768],[0,.112],[.42,.768],[.552,.68],[.116,.038],[-.116,.038]];
  const w=[[-.82,.319],[-.745,.458],[-.41,-.49],[-.113,-.038],[.113,-.038],[.41,-.49],[.745,.458],[.82,.319],[.485,-.707],[.341,-.78],[0,-.214],[-.341,-.78],[-.485,-.707]];
  for(const path of [v,w]){
   const shape=new T.Shape(path.map(([x,y])=>new T.Vector2(x*r,y*r)));
   const g=new T.ExtrudeGeometry(shape,{depth:.006,bevelEnabled:!low,bevelSegments:1,bevelSize:.001,bevelThickness:.001});
   g.rotateX(-lean);
   if(sign<0)g.rotateY(Math.PI);
   parts.add(g,mats.alloy,[0,y+.001,z+sign*.002]);
  }
 }
}
