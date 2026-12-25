import * as T from 'three';
import {finish} from './car-finish.js';

// The upper brake lens, amber indicator and lower running light follow
// the same horizontal ribs around the side of the car.
const rear=`
 float u=lampUV.x,v=lampUV.y;
 vec2 grid=lampUV*vec2(65.,66.);
 vec2 cuts=cos(grid*6.283185)*(1.-smoothstep(vec2(.15),vec2(.55),fwidth(grid)));
 float rib=cos(v*125.664)*(1.-smoothstep(.2,.6,fwidth(v)*20.));
 float prism=1.+.19*cuts.x+.12*cuts.y+.13*cuts.x*cuts.y+.09*rib;
 float day=clamp(irradiance.g*.53,.036,1.);
 float brake=smoothstep(.35,1.,golfLights.x);
 float beam=.19*golfLights.y;
 float centre=abs(v-.655);
 float strip=1.-smoothstep(.096,.109,centre);
 float seam=1.-smoothstep(.003,.018,abs(centre-.105));
 float upper=smoothstep(.753,.77,v);
 vec2 p=vec2((u-.35)*4.7,(v-.872)*10.);
 float stop=exp(-dot(p,p));
 vec2 q=vec2((u-.41)*6.,(v-.193)*7.);
 float running=exp(-dot(q,q));
 float returnLight=smoothstep(.49,.69,u);
 float edge=min(min(u,1.-u),min(v,1.-v));
 float rim=smoothstep(.0,.075,edge);
 float transmission=(.56+.44*rim)*(.89+.26*returnLight-.35*seam);
 vec3 red=vec3(.31,.006,.014)*day*(.94+.28*upper+.62*stop+.64*running);
 red+=vec3(1.,.017,.003)*(beam*(.59+running)+brake*upper*(.42+1.6*stop));
 red+=vec3(.21,.14,.054)*stop*stop*brake;
 vec3 amber=vec3(.66,.112,.006)*day*(.71+.27*returnLight+.28*exp(-abs(u-.36)*8.));
 // The reversing lamp has a small clear inset at the inner bottom corner.
 vec2 box=abs(lampUV-vec2(.123,.153))-vec2(.096,.108);
 float border=max(box.x,box.y);
 float white=1.-smoothstep(-.006,.004,border);
 vec2 cell=(lampUV-vec2(.123,.153))*vec2(13.,10.);
 float hot=exp(-dot(cell,cell));
 vec3 clearLens=vec3(.41,.405,.38)*day*(.63+.45*hot+.31*cuts.x+.12*cuts.y);
 clearLens+=vec3(1.,.93,.79)*golfLights.z*(.6+hot);
 vec3 lens=mix(mix(red,amber,strip),clearLens,white);
 lens*=.69+.31*smoothstep(.0,.016,abs(border));
 // Thin gasket around the lens, continuous with the hatch shut line.
 float seal=smoothstep(.003,.012,edge);
 outgoingLight=(.78*outgoingLight+lens*prism*transmission)*(.12+.88*seal);
`;

const highStop=`
 if(outerPane<0.)discard;
 diffuseColor.a=mix(diffuseColor.a,1.,.42);
 outgoingLight*=vec3(.85,.84,.80);
 if(carPoint.z>1.46){
  float s=abs(carPoint.x);
  float mask=1.-smoothstep(.9,1.,max(s/.145,abs(carPoint.y-1.339)/.011));
  float brake=smoothstep(.35,1.,golfLights.x);
  outgoingLight=mix(outgoingLight,vec3(1.,.017,.004)*(.065+.025*cos(420.*s)+1.85*brake),mask);
  diffuseColor.a=max(diffuseColor.a,mask);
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
 lens('tail',0x401015,128,1,rear);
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
