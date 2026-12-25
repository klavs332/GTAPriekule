import * as T from 'three';
import {H} from './height.js';
import {winter} from './season.js';
import {light} from './device.js';
import {specs} from './specs.js';
import {ICE} from './town.js';
import {nightDeclare,nightUniforms} from './night.js';

/** Marks left by the four wheels: rubber, loose earth, bent grass or snow. */
export function tracks(scene){
 const limit=winter?640:260,lanes=4;
 const pos=new Float32Array(limit*lanes*12),print=new Float32Array(limit*lanes*16),index=[];
 for(let i=0;i<limit*lanes;i++)index.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3);
 const geo=new T.BufferGeometry();
 const P=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage),A=new T.BufferAttribute(print,4).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',P);geo.setAttribute('imprint',A);geo.setIndex(index);
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,
  uniforms:{tints:{value:(winter?[0x667990,0x897d70,0x8294aa,0xb4ccd9]:[0x101113,0x634731,0x394621]).map(c=>new T.Color(c))},...nightUniforms},
  vertexShader:`attribute vec4 imprint;uniform vec3 tints[${winter?4:3}];varying vec4 ink;varying vec2 tread;
   void main(){
    ink=vec4(tints[int(imprint.y)],imprint.x);tread=imprint.zw;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:nightDeclare+`varying vec4 ink;varying vec2 tread;
   void main(){
    float edge=1.-smoothstep(.68,1.,abs(tread.x));
    float repeat_=tread.y*8.-abs(tread.x)*.42;
    float groove=smoothstep(.22,.37,abs(fract(repeat_)-.5))*(1.-smoothstep(.14,.46,fwidth(repeat_)));
    gl_FragColor=vec4(ink.rgb*nightState[0].w,ink.a*edge*(1.-.33*groove));
    #include <colorspace_fragment>
   }`});
 const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.renderOrder=1;scene.add(mesh);
 let head=0,last=null;
 function reset(){last=null}
 function clear(){print.fill(0);A.clearUpdateRanges();A.needsUpdate=true;last=null}
 function add(car,shape,ground){
  const f=[Math.sin(car.dir),-Math.cos(car.dir)],g=[-f[1],f[0]],slip=Math.abs(car.slip);
  const churn=Math.min(1,slip*2+Math.abs(car.spin||0)*.10);
  const skid=slip>.13||car.locked||car.scrub>.75?Math.min(.5,slip*1.7+.12):0;
  const strength=winter?[.28+.22*churn,.33+.23*churn,.52+.24*churn,.08*churn]:
    [skid,.14+.32*churn,.19+.23*churn];
  const mark=ground.some(t=>strength[t]>0);
  const width=.1+Math.min(.12,slip*.16);
  // Rear wheels retrace the front ones unless the car turns or slides.
  const wide=slip>.035||Math.abs(car.steer)>.07,now=[],hard=[];
  for(const z of shape.axles)for(const s of [-1,1]){
   const x=car.x-f[0]*z+g[0]*s*shape.track,Z=car.z-f[1]*z+g[1]*s*shape.track;
   hard.push(z<0&&!wide?0:strength[ground[hard.length]]);
   now.push([x-g[0]*width,Z-g[1]*width,x+g[0]*width,Z+g[1]*width]);
  }
  if(!last){last={now,hard,mark,ground,metres:0};return}
  const d=Math.hypot(now[0][0]-last.now[0][0],now[0][1]-last.now[0][1]);
  if(d<.34)return;
  const metres=last.metres+d;
  if(d<4&&(mark||last.mark)){
   const at=head*lanes;
   for(let i=0;i<lanes;i++){
    const o=(at+i)*12,k=(at+i)*4,p=last.now[i],q=now[i];
    for(const [j,x,z] of [[0,p[0],p[1]],[1,p[2],p[3]],[2,q[0],q[1]],[3,q[2],q[3]]]){
     pos[o+j*3]=x;pos[o+j*3+1]=H(x,z)+.022;pos[o+j*3+2]=z;
     const offset=(k+j)*4;
     print[offset]=j<2?last.hard[i]:hard[i];
     print[offset+1]=j<2?last.ground[i]:ground[i];
     print[offset+2]=j%2?1:-1;print[offset+3]=j<2?last.metres:metres;
    }
   }
   P.addUpdateRange(at*12,lanes*12);A.addUpdateRange(at*16,lanes*16);
   P.needsUpdate=A.needsUpdate=true;
   head=(head+1)%limit;
  }
  last={now,hard,mark,ground,metres:metres%128};
 }
 mesh.onAfterRender=()=>{P.clearUpdateRanges();A.clearUpdateRanges()};
 return {add,reset,clear};
}

/** Powder, gravel dust and clippings, only from wheels on that surface. One small point cloud. */
export function spray(scene){
 const limit=light?90:230,live=[];
 const pos=new Float32Array(limit*3),data=new Float32Array(limit*3);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
 geo.setAttribute('puff',new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage));
 const points=new T.Points(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{scale:{value:600},tint:{value:winter?new T.Vector3(.88,.92,.96):new T.Vector3(.74,.685,.615)},...nightUniforms},
  vertexShader:'attribute vec3 puff;uniform float scale;varying vec2 v;void main(){v=puff.yz;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(130.,puff.x*scale/max(.1,-p.z));}',
  fragmentShader:nightDeclare+`uniform vec3 tint;varying vec2 v;
   void main(){
    vec2 p=gl_PointCoord-.5;
    float d=length(vec2(p.x*(1.+v.y),p.y))*2.;
    vec3 shade=mix(tint,vec3(.39,.45,.16),v.y);
    gl_FragColor=vec4(shade*mix(1.,.38,nightState[0].x),v.x*(1.-smoothstep(.15,1.,d)));
   }`}));
 points.frustumCulled=false;points.visible=false;points.renderOrder=4;scene.add(points);
 const owed=[0,0,0,0];
 return (dt,car,shape,height,ground)=>{
  points.material.uniforms.scale.value=height*1.1;
  const v=Math.abs(car.speed),side=Math.abs(Math.sin(car.slip))*v;
  const fx=Math.sin(car.dir),fz=-Math.cos(car.dir),tx=Math.sin(car.dir+car.slip)*car.speed,tz=-Math.cos(car.dir+car.slip)*car.speed;
  const front=(car.spec||specs[car.kind])?.drive==='front';
  for(let i=0;i<4;i++){
   const type=ground?.[i];
   if(type==null||type===ICE||!winter&&type===0){owed[i]=0;continue}
   const grass=!winter&&type===2,rear=i>=2;
   const spin=rear?(car.locked||!front?car.spin:car.spinRear):front&&!car.locked?car.spin:0;
   const energy=Math.min(1,side*.13+Math.abs(spin||0)*.1);
   const roll=Math.max(0,v-3);
   const amount=winter?energy+roll*(type===2?.045:.009):grass?energy*.56+roll*.014:energy*.64+roll*.032;
   owed[i]=Math.min(4,owed[i]+dt*Math.min(1,amount)*37);
   while(owed[i]>=1){
    owed[i]--;if(live.length>=limit)live.shift();
    const s=i%2?1:-1,z=shape.axles[+rear],late=Math.random()*dt;
    const x=car.x-fx*z-fz*s*shape.track-tx*late,Z=car.z-fz*z+fx*s*shape.track-tz*late;
    const kick=(spin||0)*.35;
    live.push({x,y:H(x,Z)+.12,z:Z,vx:tx*.42-fx*kick+(Math.random()-.5)*2.2,vz:tz*.42-fz*kick+(Math.random()-.5)*2.2,
     vy:.5+Math.random()*(1+energy*2.3),age:0,grass,life:grass?.25+Math.random()*.25:.55+Math.random()*.75,
     size:grass?.02+Math.random()*.055:.26+Math.random()*.42});
   }
  }
  let n=0;
  for(const p of live){
   p.age+=dt;if(p.age>p.life)continue;
   const k=Math.exp(-dt*1.9);p.vx*=k;p.vz*=k;p.vy-=dt*(p.grass?9.81:winter?3.6:1.16);
   p.x+=p.vx*dt;p.z+=p.vz*dt;p.y=Math.max(H(p.x,p.z)+.05,p.y+p.vy*dt);
   pos.set([p.x,p.y,p.z],n*3);const f=p.age/p.life;
   const growth=p.grass?1:winter?1+f*2.1:1.4+f*6;
   data.set([p.size*growth,(p.grass?.94:winter?.38:.16)*(1-f)*Math.min(1,p.age*14),+p.grass],n*3);
   live[n++]=p;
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
