import * as T from 'three';
import {wreckMarks} from './getz-wreck.js';

// Centre of the B pillar, height of the door glass and centre of the rear
// screen, in metres in the car. A coupe has only a small fixed quarter light.
const glazing={
 bmw:[.47,1.10,1.14],e46t:[.36,1.12,1.16],e39:[.40,1.13,1.20],e36ti:[.43,1.12,1.16],e36:[.43,1.12,1.16],e91:[.375,1.15,1.16],e91d:[.375,1.15,1.16],e90:[.375,1.15,1.16],m4:[.47,1.11,1.16],m5e60:[.33,1.16,1.22],g63:[.36,1.55,1.55],
 golf:[.30,1.14,1.19],golf3:[.27,1.12,1.16],gc8:[.3,1.08,1.16],gsx:[.29,1.03,1.1],c5:[.29,.94,1.01],civic:[.31,1.08,1.13],golf3t:[.27,1.12,1.16],bora:[.30,1.08,1.15],
 fabia:[.22,1.14,1.13],passat:[.305,1.155,1.20],b6:[.28,1.17,1.18],superb:[.21,1.18,1.24],audi80:[.21,1.10,1.15],audi80r:[.21,1.10,1.15],a4:[.28,1.15,1.18],s4:[.28,1.13,1.16],tt:[.53,1.08,1.12],
 xc60:[.19,1.32,1.34],cls500:[.22,1.19,1.24],t5:[-.56,1.53,1.55],getz:[.31,1.14,1.18],zigulis:[.40,1.11,1.15],twingo:[.42,1.08,1.14]
};

const cracks=`
 varying vec4 glassPoint;
 uniform sampler2D glassCracks;
 uniform vec4 glassHits[6];
 uniform float doorPost;
 // Join random points on a ring with straight cuts. The last meets the first.
 float fracture(float angle,float n){
  float t=angle*n;
  vec2 p=fract(mod(floor(t)+vec2(0.,1.),n)*.1031);
  p*=p+33.33;p=fract(p*p);
  return mix(p.x,p.y,fract(t))-.5;
 }
 void brokenGlass(inout vec3 light,inout float opacity,float pixel,float strength,float day){
  vec3 p=glassPoint.xyz;
  bool side=glassPoint.w>.6 && abs(p.x)>.4;
  // Leave the sunroof and the flat glass over the lights alone.
  if(p.y<.81 || (!side && p.z>-.06 && p.z<.60))return;
  int i=side ? (p.x<0.?2:4)+(p.z>doorPost?1:0) : (p.z<0.?0:1);
  vec4 hit=glassHits[i];
  if(hit.w<=0.)return;
  vec2 d=vec2(side?p.z:p.x,p.y)-hit.xy;
  // The Getz crack map has a star centred at (169,87) in a 768 x 384 canvas.
  // Aim its long rays into the pane. Compress in Y on the raked windscreen.
  vec2 uv=vec2(.220,.773)+d*vec2(hit.x>0.?-.57:.57,i==0?-1.85:-1.30);
  float level=max(0.,log2(max(.01,pixel*246.)));
  float lines=textureLod(glassCracks,uv,level).r;
  vec2 margin=min(uv,1.-uv);
  lines*=smoothstep(0.,.04,min(margin.x,margin.y));
  float frost=min(1.,lines*(1.35+level*.65));
  if(i==0){
   // Laminated glass holds together around a white stone chip.
   frost=max(frost,1.-smoothstep(.007,.032,length(d*vec2(1.,1.8))));
  }else{
   vec2 q=d/hit.zw;
   float a=atan(q.y,q.x+.00001)*.15915494+.5+float(i)*.27;
   float edge=length(q)-1.+.32*fracture(a,13.)+.24*fracture(a,41.)+.15*fracture(a,97.);
   if(edge<0.)discard;
   // Small facets catch the light along the surviving edge.
   float glint=.72+.56*fracture(a,67.);
   frost=max(frost,glint*(1.-smoothstep(.025,.19,edge)));
  }
  light=mix(light,vec3(.69,.85,.92)*day,frost);
  opacity=max(opacity,frost*strength);
 }
`;

/** The outside glass and the lighter copy drawn from the driver's seat share
 * one set of hits. The position follows the panels as dents.js folds them. */
export function breakableGlass({chassis},size,kind){
 const hits=Array.from({length:6},()=>new T.Vector4(0,0,0,0)),map={value:null},done=new Set();
 const [post,door,rear]=glazing[kind]||glazing.golf;
 chassis.traverse(o=>{
  const m=o.material;
  if(!m?.userData||done.has(m))return;
  const cabin=m.userData.cabin&&(m.defines?.PANE||o.name==='Vējstikls');
  const getz=m.userData.wear&&o.geometry.attributes.surface;
  if(!cabin&&!getz&&!m.userData.glass&&!(m.transparent&&m.userData.finish))return;
  done.add(m);
  const before=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'-fractures';
  m.onBeforeCompile=(sh,r)=>{
   before.call(m,sh,r);
   Object.assign(sh.uniforms,{glassHits:{value:hits},glassCracks:map,doorPost:{value:post}});
   if(cabin)sh.uniforms.glassOffset={value:o.parent.position};
   sh.vertexShader='varying vec4 glassPoint;\n'+(cabin?'uniform vec3 glassOffset;\n':'')+sh.vertexShader
    .replace('#include <begin_vertex>',`#include <begin_vertex>
     glassPoint=vec4(position${cabin?'+glassOffset':''},abs(normal.x));`);
   sh.fragmentShader=cracks+sh.fragmentShader.replace('#include <opaque_fragment>',`
    {
     float footprint=length(fwidth(glassPoint.xyz));
     ${getz?'if(abs(vSurface.x-2.)<.4 && wear<.5)':cabin?'if(cabPos.y<pane.z-.035)':''}
     brokenGlass(outgoingLight,diffuseColor.a,footprint,${cabin?'.36':'1.'},nightState[0].w);
    }
    #include <opaque_fragment>`);
  };
 });
 function repair(){for(const h of hits)h.set(0,0,0,0);map.value=null}
 return {
  post,
  // Centre (x or z, height) and radii of the hole, also used to scatter fragments.
  breakPane(index,x,z){
   const h=hits[index];
   if(!h||h.w)return;
   map.value??=wreckMarks();
   const clamp=T.MathUtils.clamp;
   if(index===0)h.set(clamp(x*.60,-.43,.43),door-.048,0,1);
   else if(index===1)h.set(clamp(x*.30,-.18,.18),rear,kind==='tt'?.37:.55*size.half,.116);
   else{
    const back=index%2,quarter=back&&kind==='tt';
    const radius=quarter?.134:back?.264:.30;
    const distance=clamp(back?z-post:post-z,radius+.045,radius+(quarter?.07:.23));
    h.set(post+(back?distance:-distance),door-(quarter?.063:0),radius,quarter?.067:.138);
   }
   return h;
  },
  repair,dispose:repair // materials belong to the car, the crack texture to getz-wreck.js
 };
}
