import * as T from 'three';
import {H} from './height.js';
// Flames from the exhaust of a petrol car, see backfire.js. The ends of the tailpipes as in smoke.js:
// sideways, height, back from the middle. A flame hangs on the car, so it is worked out anew every frame.
const pipes={s4:[[-.456,.279,2.22],[-.374,.279,2.22]],audi80:[[-.42,.222,2.30]],audi80r:[[.22,.262,2.38]],passat:[[-.46,.225,2.34]],superb:[[-.50,.262,2.50],[.50,.262,2.50]],tt:[[-.33,.285,1.96],[.33,.285,1.96]],e39:[[-.505,.262,2.42],[-.425,.262,2.42]],
 cls500:[[-.61,.275,2.44],[.61,.275,2.44]]};
const NEAR=160,MOST=10,DOTS=15; // dots along one flame, the first is its glow
export function flames(scene){
 const limit=MOST*DOTS,live=[],pos=new Float32Array(limit*3),data=new Float32Array(limit*3),geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
 geo.setAttribute('puff',new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage)); // size, how far out (-1 is the glow), strength
 const cloud=new T.Points(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{scale:{value:600}},
  vertexShader:'attribute vec3 puff;uniform float scale;varying vec2 v;void main(){v=puff.yz;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(300.,puff.x*scale/max(.1,-p.z));}',
  // Blue at the pipe, yellow, then orange at the tip. It adds light, but also covers part of what is behind it:
  // against a bright road by day a flame of light alone would be white.
  fragmentShader:`varying vec2 v;
  void main(){
   float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;
   float body=v.x<0.?pow(1.-d,2.5):smoothstep(1.,.1,d);
   vec3 c=v.x<0.?vec3(1.,.36,.07):mix(mix(vec3(.45,.62,1.5),vec3(2.25,.92,.24),smoothstep(0.,.22,v.x)),vec3(1.7,.34,.03),smoothstep(.25,.95,v.x));
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   float a=body*v.y;gl_FragColor=vec4(gl_FragColor.rgb*a,v.x<0.?0.:a*.75);
  }`}));
 cloud.name='Priekule · izpūtēja liesmas';cloud.frustumCulled=false;cloud.renderOrder=5;cloud.visible=false;scene.add(cloud);
 /** `cars`: [{id,kind,x,z,dir,bang}], bang is how strong a pop goes off in this frame. */
 return (dt,cars,camera,height,night=0)=>{
  for(const c of cars){
   const ends=pipes[c.kind];if(!ends||!c.bang||Math.hypot(c.x-camera.position.x,c.z-camera.position.z)>NEAR)continue;
   // Of two pipes sometimes only one spits.
   const only=ends.length>1&&Math.random()<.35?Math.floor(Math.random()*ends.length):-1;
   ends.forEach((at,i)=>{
    if(only>=0&&i!==only)return;if(live.length>=MOST)live.shift();
    live.push({id:c.id,at,age:0,life:.10+.13*c.bang*(.7+.6*Math.random()),long:(.26+.85*c.bang**1.5)*(.85+.3*Math.random()),fat:.75+.65*c.bang,bend:Math.random()-.5,power:.6+.4*c.bang});
   });
  }
  let n=0,k=0;
  for(const p of live){
   const c=cars.find(c=>c.id===p.id),q=p.age/p.life;p.age+=dt;if(!c||q>=1)continue;live[k++]=p;
   const f=Math.sin(c.dir),g=-Math.cos(c.dir),grown=Math.min(1,.55+q*2.5),fade=(1-q)**.7,flick=.85+.3*Math.random();
   for(let i=0;i<DOTS;i++){
    // It leaves the pipe and thins out; what burns last has already come loose from it.
    const s=i?(i-1)/(DOTS-2):0,out=i?p.long*grown*(q*.35+s*(1-q*.35)):.10,wide=i?.05+.10*Math.sin(Math.PI*Math.min(1,.22+s*.8))*(.7+.5*q):0;
    const side=p.at[0]+p.bend*.14*s*s,back=p.at[2]+out+(i?0:.12),x=c.x-f*back-g*side,z=c.z-g*back+f*side;
    pos[n*3]=x;pos[n*3+1]=H(c.x-f*p.at[2],c.z-g*p.at[2])+p.at[1]+.10*s*s*p.long+(c.up||0);pos[n*3+2]=z;
    data[n*3]=i?wide*flick*2*p.fat:.9+1.1*p.power;data[n*3+1]=i?s:-1;data[n*3+2]=(i?.42*(1-.5*s):.10+.22*night)*fade*p.power;n++;
   }
  }
  live.length=k;geo.setDrawRange(0,n);cloud.visible=n>0;cloud.material.uniforms.scale.value=height*1.1;
  if(n)geo.attributes.position.needsUpdate=geo.attributes.puff.needsUpdate=true;
 };
}
