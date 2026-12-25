import * as T from 'three';
import {finish} from './car-finish.js';
import {ultra} from './device.js';

// Golf IV smoked lenses. The flutes are moulded into the cover while the
// bulbs and their reflectors sit behind it. Fade the small facets
// before they can alias in the driving camera.
const rear=`
 float u=lampUV.x,v=lampUV.y;
 // A 15 mm setback produces a small parallax shift as the camera moves.
 float shift=.042*sign(carPoint.x)*dot(cross(viewMatrix[1].xyz,normal),geometryViewDir);
 float x=u-shift;
 // Long horizontal flutes over the bulb cups, smaller squares over
 // the lower reflector. The vertical dividers are behind the cover.
 vec2 grid=lampUV*vec2(35.,34.);
 vec2 cuts=cos(grid*6.283185)*(1.-smoothstep(vec2(.18),vec2(.55),fwidth(grid)));
 vec2 fine=cos(grid*12.56637)*(1.-smoothstep(vec2(.09),vec2(.28),fwidth(grid)));
 float rib=.053*cuts.x+.021*fine.x+.175*cuts.y-.145*fine.y+.053*cuts.x*cuts.y;
 float day=clamp(irradiance.g*.53,.034,1.);
 float brake=smoothstep(.35,1.,golfLights.x);
 float beam=.21*golfLights.y;
 float edge=min(1.6*min(u,1.-u),min(v,1.-v));
 float seal=smoothstep(.002,.032,edge);
 float aa=clamp(fwidth(v)*.52,.004,.06);
 float seam=abs(v-.567)-.185;
 float strip=1.-smoothstep(-aa,aa,seam);
 float upper=smoothstep(.746,.758,v);
 float join=1.-smoothstep(.0,.017,abs(seam));
 // The reflector at the bottom has finer cuts and a ruby red backing.
 float reflector=1.-smoothstep(.169,.18,v);
 float prism=1.+mix(rib,.25*fine.x+.26*fine.y+.18*fine.x*fine.y,reflector);
 float cells=x*17.+.12*sin(6.283185*v);
 float slot=fract(cells);
 float ribs=(1.-smoothstep(.0,.14,min(slot,1.-slot)))*(1.-smoothstep(.10,.31,fwidth(cells)));
 vec2 p=vec2((x-.249)*5.4,(v-.867)*9.4);
 vec2 q=vec2((x-.278)*5.7,(v-.267)*10.);
 float stop=exp(-dot(p,p)),running=exp(-dot(q,q));
 float returnLight=smoothstep(.46,.79,u);
 float bowl=mix(running,stop,upper);
 float ring=1.-smoothstep(.0,.12,abs(bowl-.29));
 vec3 red=vec3(.422,.003,.009)*day*(.36+.31*upper+1.45*bowl+.31*ring+.57*reflector+.26*returnLight);
 red+=vec3(1.,.013,.002)*(beam*(.17+.28*upper+.96*running)*(1.-reflector)+brake*upper*(.21+1.83*stop));
 red+=vec3(.19,.132,.029)*stop*stop*brake;
 // Clear reversing reflector and amber bulb share the smoked band.
 vec2 cell=vec2((x-.114)*13.,(v-.567)*6.7);
 float hot=exp(-dot(cell,cell));
 float white=1.-smoothstep(.197,.211,u);
 vec3 clearLens=vec3(.15,.145,.128)*day*(.41+.84*hot+.111*cuts.x+.16*cuts.y);
 clearLens+=vec3(1.,.92,.76)*golfLights.z*(.45+1.38*hot);
 vec2 turn=vec2((x-.358)*9.2,(v-.579)*8.);
 vec3 smoke=vec3(.037,.035,.038)*(.4+.46*returnLight+.12*cuts.x-.09*fine.y);
 smoke+=vec3(.039,.015,.003)*exp(-dot(turn,turn));
 vec3 band=mix(smoke*day,clearLens,white)*(.48+.52*smoothstep(0.,.017,abs(u-.204)));
 // The moulding between the two smoked rows fades into the clear cell.
 float bar=1.-smoothstep(.003,.022+aa,abs(v-.565));
 band*=1.-.68*bar*(1.-white);
 // A return in the housing separates the side-facing and rear cells.
 float corner=1.-smoothstep(.001,.022+aa,abs(x-.528+.105*v));
 band+=day*vec3(.036,.024,.021)*smoothstep(.55,.65,u)*(1.-smoothstep(.53,.58,v));
 band*=1.-.72*corner;
 band*=1.-.34*ribs;
 vec3 lens=mix(red,band,strip);
 float border=max(join,1.-smoothstep(.001,.012,abs(v-.175)));
 // Catch the light along the bevel and the fluted inner optics.
 float bevel=1.-smoothstep(.0,.012,abs(edge-.028));
 float glint=max(0.,cuts.y*(.77+.23*cuts.x));
 outgoingLight=outgoingLight*(1.12+.31*glint)+lens*prism*(1.-.72*border)*(.13+.87*seal);
 outgoingLight+=day*ribs*vec3(.043,.024,.019)*smoothstep(.35,.8,bowl)*(1.-strip);
 outgoingLight+=day*vec3(.043,.038,.033)*(.60*bevel+glint*glint*(.21+strip*.39));
`;

const highStop=`
 if(outerPane<0.)discard;
 ${ultra?'':`diffuseColor.a=mix(diffuseColor.a,1.,.42);
 outgoingLight*=vec3(.53,.61,.66);`}
 if(carPoint.z>1.46){
  // The ceramic border follows the taper and rounded corners of the glass.
  float s=abs(carPoint.x),y=carPoint.y;
  vec2 edge=vec2(.629-s-.56*(y-1.026),min(y-1.027,1.381-.080*s*s-y));
  float rim=length(max(vec2(.066)-edge,0.))-.033;
  float aa=clamp(.6*fwidth(y),.001,.008);
  float frit=smoothstep(-aa,aa,rim);
  float slot=max(s-.129+.34*(1.343-y),abs(y-1.343)-.009);
  float housing=1.-smoothstep(.008,.012,slot);
  float mask=1.-smoothstep(-aa,aa,slot);
  float brake=smoothstep(.35,1.,golfLights.x);
  float ribs=cos(470.*s)*(1.-smoothstep(.003,.008,fwidth(s)));
  float level=(.074*nightState[0].w+1.43*brake)*(1.+.33*ribs);
  float black=max(frit,housing);
  outgoingLight*=(.78+.11*smoothstep(1.09,1.37,y))*(1.-.76*black);
  outgoingLight=mix(outgoingLight,.42*outgoingLight+vec3(1.,.017,.004)*level,mask);
  diffuseColor.a=mix(diffuseColor.a,1.,black);
 }
`;

export function golfLamps(mats,lights,street){
 function lens(role,color,shininess,opacity,code){
  const m=new T.MeshPhongMaterial({color,shininess,side:role==='glass'?T.FrontSide:T.DoubleSide,opacity,transparent:opacity<1,depthWrite:opacity===1});
  m.name=role;m.defines={NO_SNOW:1};m.forceSinglePass=true;
  finish(m,role,role==='glass'?street:null);
  if(code){
   const before=m.onBeforeCompile;
   m.customProgramCacheKey=()=>'golf-'+role;
   m.onBeforeCompile=(sh,r)=>{
    before.call(m,sh,r);
    sh.uniforms.golfLights=lights;
    // The model includes an inward facing copy of each window. Exclude
    // it so the reflection and stop strip only appear on the outside.
    const glass=role==='glass';
    const varying=glass?'varying float outerPane;\n':'varying vec2 lampUV;\n';
    const set=glass?'outerPane=dot(normal.xz,position.xz-vec2(0.,.27));':'lampUV=tailUV;';
    sh.vertexShader=(glass?'':'attribute vec2 tailUV;\n')+varying+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+set);
    sh.fragmentShader=varying+'uniform vec3 golfLights;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`{ ${code} }\n#include <opaque_fragment>`);
   };
  }
  mats[role]=m;
 }
 lens('tail',0x340b0e,128,1,rear);
 lens('glass',0x0a0f14,305,.8,highStop);
 lens('clear',0x8c939a,260,.19);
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

// The first row is a single point in the centre of the bowl.
function loft(rows,tag){
 const pos=[],index=[],n=rows[1].length,bulb=[];
 for(const [k,row] of rows.entries()){
  const start=pos.length/3;
  for(const [x,y,z,u,v] of row){
   pos.push(x,y,z);
   bulb.push(u,v,tag);
  }
  if(k===0)continue;
  for(let j=0;j<n;j++){
   const a=start+j,b=start+(j+1)%n;
   if(k===1)index.push(0,b,a);
   else index.push(a-n,b-n,a,b-n,b,a);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('bulb',new T.Float32BufferAttribute(bulb,3));
 g.setIndex(index);g.computeVertexNormals();return g;
}

// Recess the dipped, main, fog and indicator bowls into the original
// housing. Depth follows both the rake and the curve of its clear cover.
export function golfReflectors(parts,lights,low){
 const reflectors=silver(lights);
 const profile=low?[[0,24],[.77,14],[.9,10],[1,17],[1,60]]:
  [[0,18],[.16,17],[.21,33],[.48,29],[.77,14],[.805,12],[.87,10],[.92,12],[1,16],[1,69]];
 const bulbs=[[.624,.685,.070,.065],[.453,.672,.055,.052],[.531,.646,.027,.024],[.531,.709,.027,.024]];
 for(const sign of [-1,1])for(const [id,[cx,cy,rx,ry]] of bulbs.entries()){
  const count=low?(id<2?14:10):(id<2?30:18);
  const rows=profile.map(([r,d])=>Array.from({length:r?count:1},(_,i)=>{
   const a=2*Math.PI*i/count,u=r*Math.cos(a),v=r*Math.sin(a);
   const x=cx+rx*u,y=cy+ry*v,dx=x-.54,dy=y-.68;
   const z=-1.973+.315*dx+.494*dy+.35*dx*dx+.75*dy*dy+3.1*Math.max(0,x-.627)**2;
   return [sign*x,y,z+d*.001,u,v];
  }));
  parts.add(loft(rows,id),reflectors);
 }
}
