import * as T from 'three';
import {H} from './height.js';
import {flecks} from './flecks.js';

// One reusable draw call for short-lived splinters, leaves and hot flecks.
export function fragments(scene){
 const hot=flecks(scene),limit=160,live=[],matrix=new T.Object3D(),colour=new T.Color();
 const batch=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),limit);
 batch.frustumCulled=false;batch.visible=false;batch.count=0;
 batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
 scene.add(batch);
 function reset(){live.length=batch.count=0;batch.visible=false}
 function emit({kind,x,z,dx,dz,speed}){
   const metal=['sign','lamp','rail'].includes(kind),grass=kind==='hedge'||kind==='tree';
   const n=Math.min(32,Math.round(9+speed*1.1)),floor=H(x,z);
   if(metal||kind==='car'||kind==='wall')hot.sparks(Math.min(46,Math.round(speed*(metal?2.6:1.3))),x,floor+.5,z,dx*speed*.5,dz*speed*.5);
   for(let i=0;i<n;i++){
     if(live.length>=limit)live.shift();
     const side=(Math.random()-.5)*(metal?12:8),forward=(Math.random()-.13)*Math.min(10,speed*.7);
     const leaf=grass&&(i%2||kind==='hedge'),spark=metal&&i%3;
     const size=.04+Math.random()*.11;
     live.push({x,y:floor+(leaf?1.4:metal?.67:.38)+Math.random()*.34,z,
       vx:forward*dx-side*dz,vz:forward*dz+side*dx,vy:1+Math.random()*4.6,
       roll:Math.random()*6,spin:(Math.random()-.5)*40,age:0,
       life:(spark?.31:leaf?1.1:.51)*(.7+Math.random()),
       colour:leaf?(i%3?0x789534:0x47632a):spark?(i%2?0xffbe52:0xfff0ac):
         metal?0x899093:(i%2?0xbb8b57:0xe1bb87),
       w:size*(spark?.11:leaf?.49:.27),h:size,d:size*(spark?.12:.16),leaf});
   }
 }
 function update(dt,hits=[]){
   if(!live.length&&!hits.length)return;
   for(const hit of hits)emit(hit);
   let count=0;
   for(const p of live){
     const step=dt;
     p.age+=step;if(p.age>=p.life)continue;
     const drag=Math.exp(-step*(p.leaf?2.25:.9));
     p.vx*=drag;p.vz*=drag;p.x+=step*p.vx;p.z+=step*p.vz;
     p.y+=step*(p.vy-4.905*step);p.vy=p.vy*drag-step*9.81;p.roll+=p.spin*step;
     const y=H(p.x,p.z)+.025;
     if(p.y<y){p.y=y;p.vy=Math.abs(p.vy)*.24;p.spin*=.48}
     matrix.position.set(p.x,p.y,p.z);matrix.rotation.set(p.roll,p.roll*.5,p.roll*.36);
     matrix.scale.set(p.w,p.h,p.d).multiplyScalar(Math.min(1,(1-p.age/p.life)*4));
     matrix.updateMatrix();batch.setMatrixAt(count,matrix.matrix);
     batch.setColorAt(count,colour.setHex(p.colour));live[count++]=p;
   }
   batch.visible=count>0;live.length=batch.count=count;
   if(count)batch.instanceColor.needsUpdate=batch.instanceMatrix.needsUpdate=true;
 }
 return {update,reset};
}
