import * as T from 'three';
import {H} from './height.js';
import {footing} from './tread.js';
import {winter} from './season.js';
import {specs} from './specs.js';
import {light,pick} from './device.js';
const NEAR=120,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
/**
 * How hard the front and the rear tyres of a car smoke on dry asphalt, 0..1 each. It follows
 * how fast the rubber rubs over the road in m/s: locked, spinning or sliding sideways.
 */
export function rubbing(c,drive='rear'){
 const v=Math.abs(c.speed),angle=Math.abs(Math.sin(c.slip||0)),side=angle>.12?v*(angle-.06):0;
 const spin=c.gas?Math.abs(c.spin||0):0,smoke=rub=>clamp((rub-1.6)/7);
 const driven=Math.hypot(side,spin),rear=c.locked||c.hand?v:drive==='front'?Math.hypot(side,c.gas?c.spinRear||0:0):driven;
 return [smoke(drive==='front'?driven*.8:side*.45),smoke(rear)];
}
/** White smoke from the tyres of every car near the camera, in one point cloud. */
export function tyreSmoke(scene){
 if(winter)return ()=>{};
 const limit=pick(80,150,320),live=[],heat=new Map();
 const pos=new Float32Array(limit*3),data=new Float32Array(limit*3),geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
 geo.setAttribute('puff',new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage));
 const cloud=new T.Points(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{scale:{value:600},night:{value:0}},
  // A puff right at the camera would cover the whole picture, so it fades out there.
  vertexShader:'attribute vec3 puff;uniform float scale;varying vec2 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=vec2(puff.y*smoothstep(.8,3.5,-p.z),puff.z);gl_Position=projectionMatrix*p;gl_PointSize=min(420.,puff.x*scale/max(.1,-p.z));}',
  fragmentShader:`uniform float night;varying vec2 v;
  void main(){
   vec2 p=(gl_PointCoord-.5)*2.;float d=length(p),a=atan(p.y,p.x)+v.y*6.3;
   d+=.10*sin(a*3.)+.06*sin(a*5.+v.y*9.)+.06*sin(p.x*7.+v.y*20.)*cos(p.y*6.);
   float body=smoothstep(1.,.05,d);if(body*v.x<.004)discard;
   gl_FragColor=vec4(mix(vec3(.80,.81,.82)-.10*p.y,vec3(.15,.155,.17),night),v.x*body);
  }`}));
 cloud.name='Priekule · riepu dūmi';cloud.frustumCulled=false;cloud.renderOrder=4;cloud.visible=false;scene.add(cloud);
 function emit(dt,id,c,shape,drive){
  let h=heat.get(id);if(!h)heat.set(id,h={warm:[0,0],owed:[0,0]});
  const far=!shape?.axles||c.ghost||Math.hypot(c.x-cloud.userData.x,c.z-cloud.userData.z)>NEAR;
  const rub=far?[0,0]:rubbing(c,drive);
  const f=Math.sin(c.dir),g=-Math.cos(c.dir),going=c.dir+(c.slip||0),tx=Math.sin(going)*c.speed,tz=-Math.cos(going)*c.speed;
  for(const i of [0,1]){
   // Only a wheel that stands on asphalt smokes.
   let left=false,right=false;
   if(!far&&(rub[i]||h.warm[i]>.04)){
    const a=shape.axles[i],x=c.x-f*a,z=c.z-g*a,w=shape.track;
    left=footing(x+g*w,z-f*w)===0;right=footing(x-g*w,z+f*w)===0;
   }
   if(!left&&!right)rub[i]=0;
   // Rubber has to get hot first, and smokes a moment longer.
   h.warm[i]+=(rub[i]-h.warm[i])*(1-Math.exp(-dt*(rub[i]>h.warm[i]?5:7)));
   const warm=h.warm[i];if(warm<.04){h.owed[i]=0;continue}
   h.owed[i]=Math.min(8,h.owed[i]+dt*(18+72*warm)*(light?.45:1));
   while(h.owed[i]>=1){
    h.owed[i]--;
    const s=Math.random()<.5?-1:1,late=Math.random()*dt,z=shape.axles[i];
    if(!(s<0?left:right))continue;
    const x=c.x-f*z-g*s*shape.track-tx*late,Z=c.z-g*z+f*s*shape.track-tz*late,back=(1+3*warm)*Math.random();
    if(live.length>=limit)live.shift();
    live.push({x,z:Z,y:H(x,Z)+.16,vx:tx*.42-f*back+(Math.random()-.5)*1.5,vz:tz*.42-g*back+(Math.random()-.5)*1.5,vy:.35+Math.random()*.6,
     age:0,life:1+Math.random()*.9+warm*1.7,size:.32+Math.random()*.25,grow:1.5+warm*2.5,thick:.16+warm*.42,turn:Math.random()});
   }
  }
 }
 /** `shapeOf(id)` gives the model of another car, with its axles and track. */
 return (dt,car,shape,others,shapeOf,camera,height,night=0)=>{
  if(dt>0){
   cloud.userData.x=camera.position.x;cloud.userData.z=camera.position.z;
   emit(dt,'me',car,shape,(car.spec||specs[car.kind])?.drive);
   for(const o of others)emit(dt,o.id,o,shapeOf(o.id),(o.spec||specs[o.kind])?.drive);
   if(heat.size>others.length+1){const here=new Set(others.map(o=>o.id));for(const id of heat.keys())if(id!=='me'&&!here.has(id))heat.delete(id)}
  }
  let n=0;
  for(const p of live){
   p.age+=dt;if(p.age>p.life)continue;
   const k=Math.exp(-dt*1.8);p.vx=p.vx*k+dt*.35;p.vz=p.vz*k+dt*.12;p.vy*=Math.exp(-dt*.5);
   p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
   const q=p.age/p.life,size=p.size+p.grow*q**.7;
   pos[n*3]=p.x;pos[n*3+1]=p.y+size*.22;pos[n*3+2]=p.z;
   data[n*3]=size;data[n*3+1]=p.thick*(1-q)**1.3*Math.min(1,p.age*12);data[n*3+2]=p.turn;live[n++]=p;
  }
  live.length=n;geo.setDrawRange(0,n);cloud.visible=n>0;
  cloud.material.uniforms.scale.value=height*1.1;cloud.material.uniforms.night.value=night;
  if(n)geo.attributes.position.needsUpdate=geo.attributes.puff.needsUpdate=true;
 };
}
