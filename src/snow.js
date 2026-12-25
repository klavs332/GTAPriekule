import * as T from 'three';
import {H} from './height.js';
import {winter,december,night} from './season.js';
import {light} from './device.js';

/** Marks left by the four wheels: pressed snow in winter, rubber in summer. */
export function tracks(scene){
 const limit=winter?640:260,lanes=4;
 const pos=new Float32Array(limit*lanes*12),alpha=new Float32Array(limit*lanes*4),index=[];
 for(let i=0;i<limit*lanes;i++)index.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3);
 const geo=new T.BufferGeometry();
 const P=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage),A=new T.BufferAttribute(alpha,1).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',P);geo.setAttribute('strength',A);geo.setIndex(index);
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,
  uniforms:{tint:{value:new T.Color(winter?0x6f7f90:0x101113)}},
  vertexShader:'attribute float strength;varying float s;void main(){s=strength;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 tint;varying float s;void main(){gl_FragColor=vec4(tint,s);\n#include <colorspace_fragment>\n}'});
 const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.renderOrder=1;scene.add(mesh);
 let head=0,last=null;
 function reset(){last=null}
 function clear(){alpha.fill(0);A.needsUpdate=true;last=null}
 function add(car,shape,type){
  const f=[Math.sin(car.dir),-Math.cos(car.dir)],g=[-f[1],f[0]],slip=Math.abs(car.slip);
  const mark=winter?(type===2?.5:.30)+Math.min(.28,slip*.5+Math.abs(car.spin||0)*.03):type===0&&(slip>.13||car.locked)?Math.min(.5,slip*1.7+.12):0;
  const width=.1+Math.min(.12,slip*.16);
  // Rear wheels retrace the front ones unless the car turns or slides.
  const wide=slip>.035||Math.abs(car.steer)>.07,now=[],hard=[];
  for(const z of shape.axles)for(const s of [-1,1]){
   const x=car.x-f[0]*z+g[0]*s*shape.track,Z=car.z-f[1]*z+g[1]*s*shape.track;
   hard.push(z<0&&!wide?0:mark);
   now.push([x-g[0]*width,Z-g[1]*width,x+g[0]*width,Z+g[1]*width]);
  }
  if(!last){last={now,hard,mark};return}
  const d=Math.hypot(now[0][0]-last.now[0][0],now[0][1]-last.now[0][1]);
  if(d<.34)return;
  if(d<4&&(mark||last.mark)){
   const at=head*lanes;
   for(let i=0;i<lanes;i++){
    const o=(at+i)*12,k=(at+i)*4,p=last.now[i],q=now[i];
    for(const [j,x,z] of [[0,p[0],p[1]],[1,p[2],p[3]],[2,q[0],q[1]],[3,q[2],q[3]]]){
     pos[o+j*3]=x;pos[o+j*3+1]=H(x,z)+.022;pos[o+j*3+2]=z;
     alpha[k+j]=j<2?last.hard[i]:hard[i];
    }
   }
   P.addUpdateRange(at*12,lanes*12);A.addUpdateRange(at*4,lanes*4);
   P.needsUpdate=A.needsUpdate=true;
   head=(head+1)%limit;
  }
  last={now,hard,mark};
 }
 mesh.onAfterRender=()=>{P.clearUpdateRanges();A.clearUpdateRanges()};
 return {add,reset,clear};
}

/** Dust on gravel and grass, tyre smoke on asphalt, or water mist on a wet night. */
function dust(scene){
 const limit=light?56:170,live=[];
 const pos=new Float32Array(limit*3),puff=new Float32Array(limit*4),tint=new Float32Array(limit*3);
 const geo=new T.BufferGeometry();
 for(const [name,list,n] of [['position',pos,3],['puff',puff,4],['tint',tint,3]])geo.setAttribute(name,new T.BufferAttribute(list,n).setUsage(T.DynamicDrawUsage));
 // Scattered light has no direction, so one sum of the lamps in the scene is enough.
 const lit=new T.Color(0),sun=scene.children.find(o=>o.isDirectionalLight);
 if(sun)lit.add(sun.color.clone().multiplyScalar(sun.intensity*.55/Math.PI));
 scene.children.forEach(o=>{
  if(o.isHemisphereLight)lit.add(o.color.clone().lerp(o.groundColor,.35).multiplyScalar(o.intensity/Math.PI));
 });
 const grey=Math.min(.92,lit.r*.3+lit.g*.6+lit.b*.1);
 lit.multiplyScalar(grey/Math.max(.001,lit.r*.3+lit.g*.6+lit.b*.1)).lerp(new T.Color(grey,grey,grey),.45);
 // Lamps and headlights keep the mist from turning into black smoke.
 if(night)for(const k of 'rgb')lit[k]=Math.max(.34,lit[k]);
 const colours=(night?[0x7b90b0,0x7b90b0,0x7b90b0]:december?[0xc9ccd0,0x9c8a74,0x6f6350]:[0xd6d6d4,0xcdb08a,0x8d7a58]).map(c=>new T.Color(c).multiply(lit));
 const points=new T.Points(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),high:{value:600}},
  vertexShader:`#include <fog_pars_vertex>
  attribute vec4 puff;attribute vec3 tint;uniform float high;varying vec4 p;varying vec3 c;
  void main(){
   vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
   // Never a wall in front of the eye: near puffs fade and stop growing.
   gl_PointSize=min(high*.30,puff.x*high*.5*projectionMatrix[1][1]/max(.1,-mvPosition.z));
   p=puff;p.y*=smoothstep(.8,4.,-mvPosition.z);c=tint;
   #include <fog_vertex>
  }`,
  fragmentShader:`#include <fog_pars_fragment>
  varying vec4 p;varying vec3 c;
  void main(){
   vec2 q=(gl_PointCoord-.5)*2.;float w=atan(q.y,q.x);
   float d=length(q)*(1.+.13*sin(w*3.+p.w)+.09*sin(w*5.-p.w*2.3)),soft=smoothstep(1.,.0,d);
   // The lower half thins out where the ground cuts through the sprite.
   float a=p.y*soft*smoothstep(-.02,.26,p.z-q.y*.5);
   if(a<.003)discard;
   gl_FragColor=vec4(c*(1.04-.16*q.y),a);
   #include <colorspace_fragment>
   #include <fog_fragment>
  }`}));
 points.frustumCulled=false;points.renderOrder=4;points.visible=false;scene.add(points);
 // The mirrors draw the same cloud into a much lower picture.
 const view=new T.Vector4();
 points.onBeforeRender=renderer=>{points.material.uniforms.high.value=renderer.getCurrentViewport(view).w;points.material.uniformsNeedUpdate=true};
 let owed=0;
 return (dt,car,shape,height,type=0)=>{
  const v=Math.abs(car.speed),slide=Math.abs(Math.sin(car.slip))*v,locked=car.locked&&v>3?Math.min(1,v/11):0,launch=car.gas?Math.max(0,1-v/6):0;
  let energy;
  if(night)energy=Math.max(0,Math.min(1,(v-9)/16))*(type===2?.4:1);
  else if(type===1)energy=Math.min(1,Math.max(0,v-3.5)*.045+slide*.10+launch*.35+locked*.3)*(december?.45:1);
  else if(type===2)energy=Math.min(.5,Math.max(0,slide-.8)*.09+launch*.2+locked*.25)*(december?.6:1);
  else energy=Math.min(1,Math.max(0,slide-1.2)*.16+Math.max(0,locked-.25)*.9);
  owed=energy>.02?Math.min(6,owed+dt*energy*(light?30:95)):0;
  const smoke=!type&&!night,fx=Math.sin(car.dir),fz=-Math.cos(car.dir),tx=Math.sin(car.dir+car.slip)*car.speed,tz=-Math.cos(car.dir+car.slip)*car.speed;
  while(owed>=1){
   owed--;if(live.length>=limit)live.shift();
   const s=Math.random()<.5?-1:1,z=shape.axles[Math.random()<(smoke?.92:.75)?1:0],back=Math.random()*dt;
   const x=car.x-fx*z-fz*s*shape.track-tx*back,Z=car.z-fz*z+fx*s*shape.track-tz*back,own=.86+Math.random()*.28;
   const drift=night?.45:smoke?.20:.42,wild=night?.7:1.1;
   live.push({x,y:.12,z:Z,vx:tx*drift+(Math.random()-.5)*wild,vz:tz*drift+(Math.random()-.5)*wild,vy:night?.25+Math.random()*.35:.35+Math.random()*(smoke?.7:.55),
    age:0,life:night?.45+Math.random()*.5:(smoke?1.1:1.2)+Math.random()*1.1,size:night?.4:.55+Math.random()*.35,grow:night?1.3:type===2?1.5:2.3+Math.random()*.8,
    thick:(night?.17:smoke?.33:type===2?.20:.40)*(.55+.45*energy),seed:Math.random()*6.28,c:colours[type],own});
  }
  let n=0;
  for(const p of live){
   p.age+=dt;if(p.age>p.life)continue;
   const k=Math.exp(-dt*1.6),f=p.age/p.life;p.vx*=k;p.vz*=k;p.vy*=Math.exp(-dt*.9);
   // A light breeze carries off what hangs in the air.
   p.x+=(p.vx+.35*f)*dt;p.z+=(p.vz+.2*f)*dt;p.y+=p.vy*dt;
   const size=p.size+p.grow*Math.sqrt(f),lift=p.y+size*.16;
   pos.set([p.x,H(p.x,p.z)+lift,p.z],n*3);
   puff.set([size,p.thick*(1-f)**1.4*Math.min(1,p.age*16),lift/size,p.seed],n*4);
   tint.set([p.c.r*p.own,p.c.g*p.own,p.c.b*p.own],n*3);live[n++]=p;
  }
  live.length=n;geo.setDrawRange(0,n);points.visible=n>0;
  if(n)for(const name of ['position','puff','tint'])geo.attributes[name].needsUpdate=true;
 };
}

/** Snow thrown up by sliding or spinning wheels. One small additive-free point cloud. */
export function spray(scene){
 if(!winter)return dust(scene);
 const limit=light?90:230,live=[];
 const pos=new Float32Array(limit*3),data=new Float32Array(limit*2);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
 geo.setAttribute('puff',new T.BufferAttribute(data,2).setUsage(T.DynamicDrawUsage));
 const points=new T.Points(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{scale:{value:600}},
  vertexShader:'attribute vec2 puff;uniform float scale;varying float a;void main(){a=puff.y;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(130.,puff.x*scale/-p.z);}',
  fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.88,.92,.96,a*smoothstep(1.,.15,d));}'}));
 points.frustumCulled=false;points.renderOrder=4;scene.add(points);
 let owed=0;
 return (dt,car,shape,height)=>{
  points.material.uniforms.scale.value=height*1.1;
  const v=Math.abs(car.speed),energy=Math.min(1,Math.abs(Math.sin(car.slip))*v*.13+Math.min(1,Math.abs(car.spin||0)*.10)*(car.gas?1:0)+Math.max(0,v-11)*.012);
  owed=Math.min(14,owed+dt*energy*150);
  const fx=Math.sin(car.dir),fz=-Math.cos(car.dir),tx=Math.sin(car.dir+car.slip)*car.speed,tz=-Math.cos(car.dir+car.slip)*car.speed;
  while(owed>=1){
   owed--;if(live.length>=limit)live.shift();
   const s=Math.random()<.5?-1:1,z=shape.axles[Math.random()<.8?1:0];
   const x=car.x-fx*z-fz*s*shape.track,Z=car.z-fz*z+fx*s*shape.track;
   live.push({x,y:H(x,Z)+.12,z:Z,vx:tx*.42-fx*(car.spin||0)*.35+(Math.random()-.5)*2.2,vz:tz*.42-fz*(car.spin||0)*.35+(Math.random()-.5)*2.2,
    vy:.5+Math.random()*(1+energy*2.3),age:0,life:.55+Math.random()*.75,size:.26+Math.random()*.42});
  }
  let n=0;
  for(const p of live){
   p.age+=dt;if(p.age>p.life)continue;
   const k=Math.exp(-dt*1.9);p.vx*=k;p.vz*=k;p.vy-=dt*3.6;
   p.x+=p.vx*dt;p.z+=p.vz*dt;p.y=Math.max(H(p.x,p.z)+.05,p.y+p.vy*dt);
   pos.set([p.x,p.y,p.z],n*3);const f=p.age/p.life;
   data.set([p.size*(1+f*2.1),.38*(1-f)*Math.min(1,p.age*14)],n*2);live[n++]=p;
  }
  live.length=n;geo.setDrawRange(0,n);points.visible=n>0;
  if(n)geo.attributes.position.needsUpdate=geo.attributes.puff.needsUpdate=true;
 };
}

/** Falling flakes wrap around the camera entirely on the GPU. */
export function snowfall(scene){
 if(!winter)return ()=>{};
 const count=light?600:1500,seed=new Float32Array(count*3);
 for(let i=0;i<seed.length;i++)seed[i]=Math.random();
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(seed,3));
 const uniforms={time:{value:0},eye:{value:new T.Vector3()},scale:{value:600}};
 const points=new T.Points(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms,
  vertexShader:`uniform float time,scale;uniform vec3 eye;varying float a;
  void main(){
   vec3 box=vec3(34.,17.,34.),p=position*box;
   p.y-=time*(1.15+.7*position.x);
   p.xz+=vec2(sin(time*.7+position.y*40.),cos(time*.55+position.x*37.))*.5+vec2(time*.55,time*.2);
   p=mod(p-eye,box)-box*.5;
   vec4 v=viewMatrix*vec4(eye+p,1.);
   a=smoothstep(17.,9.,length(p.xz))*smoothstep(.5,2.,-v.z);
   gl_Position=projectionMatrix*v;gl_PointSize=clamp((.017+.02*position.z)*scale/-v.z,1.,9.);
  }`,
  fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.95,.97,1.,.85*a*smoothstep(1.,.3,d));}'}));
 points.frustumCulled=false;points.renderOrder=5;scene.add(points);
 return (dt,camera,height)=>{
  uniforms.time.value+=dt;uniforms.eye.value.copy(camera.position);uniforms.scale.value=height;
 };
}
