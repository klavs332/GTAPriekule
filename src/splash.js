// The water thrown up by a car that falls into a pond, the foam and bubbles over it, and the rings that run out from it.
import * as T from 'three';
import {H} from './height.js';
import {puffCloud} from './puffs.js';
import {hollow,waterAt} from './water-bed.js';
import {part} from './device.js';
const {pick}=part('dumi');
import {sinking,DOWN} from './sink.js';
const RINGS=4,rand=(a,b)=>a+Math.random()*(b-a);
export function splashes(scene){
 let level=0,owed=0,last=null,next=0;
 const cloud=puffCloud(scene,{name:'Priekule · šļakatas',limit:pick(90,140,260,420),tint:[.90,.95,.97],dark:[.17,.20,.22],
  solid:.75,clear:[.6,2.5],drag:.6,wind:[0,0],lift:-9.8,grow:.8,fade:1.1,soon:25,rise:.1,floor:()=>level});
 // Soft at both rims, like a low wave.
 const shape=new T.RingGeometry(.72,1,56,4).rotateX(-Math.PI/2),at=shape.attributes.position,tone=new Float32Array(at.count*4).fill(1);
 for(let i=0;i<at.count;i++)tone[i*4+3]=Math.sin(Math.PI*Math.min(1,Math.max(0,(Math.hypot(at.getX(i),at.getZ(i))-.72)/.28)))**1.5;
 shape.setAttribute('color',new T.BufferAttribute(tone,4));
 const rings=Array.from({length:RINGS},()=>{
  const ring=new T.Mesh(shape,new T.MeshBasicMaterial({color:0xdfeaea,vertexColors:true,transparent:true,opacity:0,depthWrite:false}));
  ring.name='Priekule · aplis ūdenī';ring.visible=false;ring.renderOrder=3;ring.age=9;scene.add(ring);return ring;
 });
 function spray(car,much,front){
  const f=Math.sin(car.dir),g=-Math.cos(car.dir),v=car.speed;
  for(let i=0,n=Math.round(pick(38,60,120)*much);i<n;i++){
   const side=Math.random()<.5?-1:1,a=front*rand(.3,2.1),b=side*rand(.3,1);
   cloud.add(car.x+f*a-g*b,level+.1,car.z+g*a+f*b,f*v*rand(.1,.6)-g*side*rand(.6,3.2)*much,rand(1.8,6.6)*Math.sqrt(much),g*v*rand(.1,.6)+f*side*rand(.6,3.2)*much,
    rand(.8,1.6),rand(.15,.45),rand(.5,1.4),rand(.45,.9));
  }
 }
 return (dt,car,height)=>{
  const s=sinking(car);
  if(s){
   if(s!==last){
    level=(hollow?waterAt(car.x,car.z):null)??H(car.x,car.z)+.04;owed=next=0;
    spray(car,Math.min(1.7,.55+s.speed*.06),s.way);
   }
   // Foam along the sides, and the air that comes out of the cabin at the end.
   const late=s.time>1.6;
   for(owed+=dt*pick(16,26,44)*(1-.6*s.time/DOWN);owed>=1;owed--){
    const a=Math.random()*6.283,r=late?rand(.1,1):rand(.8,1.3),x=Math.cos(a)*r,z=Math.sin(a)*r*1.9,f=Math.sin(car.dir),g=-Math.cos(car.dir);
    cloud.add(car.x+f*z-g*x,level,car.z+g*z+f*x,rand(-.4,.4),late?rand(.6,1.7):rand(.2,1),rand(-.4,.4),rand(.6,1.4),rand(.10,.25),rand(.3,.7),rand(.25,.5));
   }
   if(s.time>=next){
    const ring=rings.reduce((a,b)=>b.age>a.age?b:a);next=s.time+.75;ring.age=0;ring.position.set(car.x,level+.025,car.z);
   }
  }else if(last){cloud.clear();for(const r of rings)r.age=9} // back on the road
  last=s;
  for(const r of rings){r.age+=dt;const t=r.age/2.6;r.visible=t<1;if(t<1){r.scale.setScalar(1.8+4.6*t);r.material.opacity=.3*(1-t)**1.5*Math.min(1,t*8)}}
  cloud.update(dt,height);
 };
}
