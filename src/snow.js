import * as T from 'three';
import {H} from './height.js';
import {winter} from './season.js';
import {light} from './device.js';
import {footing} from './tread.js';
import {ICE} from './town.js';
import {nightDeclare,nightUniforms} from './night.js';

/** Snow pressed by the four wheels in winter. The marks of summer are in marks.js. */
export function tracks(scene){
 const limit=640,lanes=4;
 const pos=new Float32Array(limit*lanes*12),alpha=new Float32Array(limit*lanes*4),index=[];
 for(let i=0;i<limit*lanes;i++)index.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3);
 const geo=new T.BufferGeometry();
 const P=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage),A=new T.BufferAttribute(alpha,1).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',P);geo.setAttribute('strength',A);geo.setIndex(index);
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,
  uniforms:{tint:{value:new T.Color(0x6f7f90)},...nightUniforms},
  vertexShader:'attribute float strength;varying float s;void main(){s=strength;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:nightDeclare+'uniform vec3 tint;varying float s;void main(){gl_FragColor=vec4(tint*nightState[0].w,s);\n#include <colorspace_fragment>\n}'});
 const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.renderOrder=1;scene.add(mesh);
 let head=0,last=null;
 function reset(){last=null}
 function clear(){alpha.fill(0);A.needsUpdate=true;last=null}
 function add(car,shape){
  const f=[Math.sin(car.dir),-Math.cos(car.dir)],g=[-f[1],f[0]],slip=Math.abs(car.slip);
  const more=Math.min(.28,slip*.5+Math.abs(car.spin||0)*.03);let mark=0;
  const width=.1+Math.min(.12,slip*.16);
  // Rear wheels retrace the front ones unless the car turns or slides.
  const wide=slip>.035||Math.abs(car.steer)>.07,now=[],hard=[];
  for(const z of shape.axles)for(const s of [-1,1]){
   const x=car.x-f[0]*z+g[0]*s*shape.track,Z=car.z-f[1]*z+g[1]*s*shape.track;
   const deep=(footing(x,Z)===2?.5:.30)+more;mark=Math.max(mark,deep);
   hard.push(z<0&&!wide?0:deep);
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

/** Snow in winter, airborne dirt at Līgo in summer. One small point cloud. */
export function spray(scene){
 const limit=light?90:230,live=[];
 const pos=new Float32Array(limit*3),data=new Float32Array(limit*2);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
 geo.setAttribute('puff',new T.BufferAttribute(data,2).setUsage(T.DynamicDrawUsage));
 const points=new T.Points(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{scale:{value:600},tint:{value:winter?new T.Vector3(.88,.92,.96):new T.Vector3(.74,.685,.615)},...nightUniforms},
  vertexShader:'attribute vec2 puff;uniform float scale;varying float a;void main(){a=puff.y;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(130.,puff.x*scale/-p.z);}',
  fragmentShader:nightDeclare+'uniform vec3 tint;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(tint*mix(1.,.38,nightState[0].x),a*smoothstep(1.,.15,d));}'}));
 points.frustumCulled=false;points.visible=false;points.renderOrder=4;scene.add(points);
 let owed=0;
 return (dt,car,shape,height,dirt)=>{
  if(!winter&&!dirt&&!live.length)return;
  points.material.uniforms.scale.value=height*1.1;
  const v=Math.abs(car.speed),energy=Math.min(1,Math.abs(Math.sin(car.slip))*v*.13+Math.min(1,Math.abs(car.spin||0)*.10)*(car.gas?1:0)+Math.max(0,v-11)*.012);
  const amount=winter?energy:dirt?Math.min(1,energy*.64+Math.max(0,v-3)*.035):0;
  owed=Math.min(14,owed+dt*amount*150);
  const fx=Math.sin(car.dir),fz=-Math.cos(car.dir),tx=Math.sin(car.dir+car.slip)*car.speed,tz=-Math.cos(car.dir+car.slip)*car.speed;
  while(owed>=1){
   owed--;
   const s=Math.random()<.5?-1:1,z=shape.axles[Math.random()<(car.spinRear?.5:.8)?1:0]; // with four-wheel drive all four throw it
   const x=car.x-fx*z-fz*s*shape.track,Z=car.z-fz*z+fx*s*shape.track,ground=footing(x,Z);
   if(winter?ground===ICE:ground<1||ground>=2)continue; // only a wheel that stands on it throws it up
   if(live.length>=limit)live.shift();
   live.push({x,y:H(x,Z)+.12,z:Z,vx:tx*.42-fx*(car.spin||0)*.35+(Math.random()-.5)*2.2,vz:tz*.42-fz*(car.spin||0)*.35+(Math.random()-.5)*2.2,
    vy:.5+Math.random()*(1+energy*2.3),age:0,life:.55+Math.random()*.75,size:.26+Math.random()*.42});
  }
  let n=0;
  for(const p of live){
   p.age+=dt;if(p.age>p.life)continue;
   const k=Math.exp(-dt*1.9);p.vx*=k;p.vz*=k;p.vy-=dt*(winter?3.6:1.16);
   p.x+=p.vx*dt;p.z+=p.vz*dt;p.y=Math.max(H(p.x,p.z)+.05,p.y+p.vy*dt);
   pos.set([p.x,p.y,p.z],n*3);const f=p.age/p.life;
   data.set([p.size*(winter?1+f*2.1:1.4+f*6),(winter?.38:.16)*(1-f)*Math.min(1,p.age*14)],n*2);live[n++]=p;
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
 const uniforms={time:{value:0},eye:{value:new T.Vector3()},scale:{value:600},...nightUniforms};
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
  fragmentShader:nightDeclare+'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.95,.97,1.)*mix(1.,.42,nightState[0].x),.85*a*smoothstep(1.,.3,d));}'}));
 points.frustumCulled=false;points.renderOrder=5;scene.add(points);
 return (dt,camera,height)=>{
  uniforms.time.value+=dt;uniforms.eye.value.copy(camera.position);uniforms.scale.value=height;
 };
}
