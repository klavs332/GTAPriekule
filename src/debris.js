import * as T from 'three';
import {H} from './height.js';
import {flecks} from './flecks.js';
import {part} from './device.js';
const {pick}=part('dumi');

const paints=[0xb4b9bd,0x8e2a24,0x2f4a6b,0xe4e3dc,0x3c4a40];
// One reusable draw call for short-lived splinters, leaves and hot flecks.
export function fragments(scene){
 const hot=flecks(scene),limit=160,live=[],matrix=new T.Object3D(),colour=new T.Color();
 const batch=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),limit);
 batch.frustumCulled=false;batch.visible=false;batch.count=0;
 batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
 // There from the start, or the shader would be built anew in the frame of the first crash.
 batch.instanceColor=new T.InstancedBufferAttribute(new Float32Array(limit*3),3);batch.instanceColor.setUsage(T.DynamicDrawUsage);
 scene.add(batch);
 function reset(){live.length=batch.count=0;batch.visible=false}
 // Tempered glass showers outwards from the hole, following the yaw and lean of the body.
 function shatter(chassis,size,pane,hole){
   const side=pane===1?0:pane<4?-1:1,at=new T.Vector3(),v=new T.Vector3(),spin=chassis.getWorldQuaternion(new T.Quaternion());
   const count=pick(16,25,36);
   for(let i=0;i<count;i++){
     if(live.length>=limit)live.shift();
     const along=hole.x+(Math.random()*2-1)*hole.z,across=(Math.random()-.5)*4,out=.8+Math.random()*2.2;
     at.set(side?side*size.half*.88:along,hole.y+(Math.random()-.5)*.23,side?along:size.rear*.74).applyMatrix4(chassis.matrixWorld);
     v.set(side?side*out:across,Math.random()*3-.6,side?across:out).applyQuaternion(spin);
     const r=.016+Math.random()*.031;
     live.push({x:at.x,y:at.y,z:at.z,vx:v.x,vy:v.y,vz:v.z,roll:Math.random()*6,spin:(Math.random()-.5)*36,
       age:0,life:1.45+Math.random()*.94,colour:[0xdaf6ff,0xa0c7d5,0x6795a5][i%3],w:r*.7,h:r,d:r*.18,lies:true});
   }
 }
 // Two cars, or a car and a house. Chips of a wall fly back at the car, what `lies` skids to a stop.
 function crash({kind,x,z,dx,dz,speed}){
   const car=kind==='car',floor=H(x,z),paint=paints[Math.floor(Math.random()*paints.length)];
   const n=Math.min(24,Math.round(7+speed*.9)),glass=car&&speed>7?Math.min(16,Math.round(speed*1.2-3)):0;
   for(let i=0;i<n+glass;i++){
     if(live.length>=limit)live.shift();
     const crumb=i>=n,spark=!crumb&&(car?i%3>0:i%4===3),lies=!spark;
     const side=(Math.random()-.5)*(crumb?5:9),forward=(Math.random()-(car?.25:.8))*Math.min(10,speed*.7);
     const size=crumb?.018+Math.random()*.022:.04+Math.random()*(car?.11:.08);
     live.push({x,y:floor+(crumb?.8:car?.5:.4)+Math.random()*(car?.3:.7),z,
       vx:forward*dx-side*dz,vz:forward*dz+side*dx,vy:(crumb?.4:1)+Math.random()*(crumb?2.2:spark?4.6:3.2),
       roll:Math.random()*6,spin:(Math.random()-.5)*(crumb?24:36),age:0,
       life:(crumb?1.7:spark?.31:car?1.1:.8)*(.7+Math.random()*(crumb?.6:1)),
       colour:crumb?(i%2?0xd3e6e2:0xb2cdca):spark?(i%2?0xffbe52:0xfff0ac):
         car?(i%2?paint:0x24272a):[0xcfc6b4,0xa4583f,0xb3aca0][i%3],
       w:size*(spark?.11:crumb?1:.8),h:size,d:size*(spark?.12:crumb?.8:car?.14:.6),lies});
   }
 }
 // A burst from the point where the Getz catches the bank. Hot metal streaks
 // along its velocity, the broken glass and scraps of painted trim tumble.
 const up=new T.Vector3(0,1,0),velocity=new T.Vector3();
 function scatter({x,z,dx,dz,speed}){
   const count=pick(35,51,74),floor=H(x,z);
   for(let i=0;i<count;i++){
     if(live.length>=limit)live.shift();
     const streak=i%5<2,glass=!streak&&i%5!==4;
     const side=(Math.random()-.5)*(streak?16:10),forward=(Math.random()-.32)*speed;
     const size=(.5+Math.random())*(streak?.28:glass?.047:.106);
     live.push({x,y:floor+.09+Math.random()*.22,z,
       vx:forward*dx-side*dz,vz:forward*dz+side*dx,vy:1.6+Math.random()*(streak?5.4:4.2),
       roll:Math.random()*6,spin:(Math.random()-.5)*35,age:0,streak,lies:!streak,
       life:(streak?.32:glass?1.38:2.1)*(.72+Math.random()*.62),
       colour:streak?(i%2?0xff932d:0xffe890):glass?(i%2?0xe0f9ff:0x82adb9):i%2?0xffc510:0x22262a,
       w:streak?.013:size*.62,h:size,d:streak?.013:size*.14});
   }
 }
 function emit(hit){
   const {kind,x,z,dx,dz,speed}=hit;
   if(kind==='tower'||kind==='rubble')return; // tower-fall.js has its own
   if(kind==='car')hot.sparks(Math.min(30,Math.round(speed*1.1)),x,H(x,z)+.5,z,dx*speed*.5,dz*speed*.5);
   if(kind==='getz')return scatter(hit);
   if(kind==='car'||kind==='wall')return crash(hit);
   const metal=['sign','lamp','rail'].includes(kind),grass=kind==='hedge'||kind==='tree';
   const n=Math.min(32,Math.round(9+speed*1.1)),floor=H(x,z);
   if(metal)hot.sparks(Math.min(46,Math.round(speed*2.6)),x,floor+.5,z,dx*speed*.5,dz*speed*.5);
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
     if(p.y<y){p.y=y;p.vy=Math.abs(p.vy)*.24;p.spin*=.48;if(p.lies){const grip=Math.exp(-step*9);p.vx*=grip;p.vz*=grip}}
     matrix.position.set(p.x,p.y,p.z);
     if(p.streak)matrix.quaternion.setFromUnitVectors(up,velocity.set(p.vx,p.vy,p.vz).normalize());
     else matrix.rotation.set(p.roll,p.roll*.5,p.roll*.36);
     matrix.scale.set(p.w,p.h,p.d).multiplyScalar(Math.min(1,(1-p.age/p.life)*4));
     matrix.updateMatrix();batch.setMatrixAt(count,matrix.matrix);
     batch.setColorAt(count,colour.setHex(p.colour));live[count++]=p;
   }
   batch.visible=count>0;live.length=batch.count=count;
   if(count)batch.instanceColor.needsUpdate=batch.instanceMatrix.needsUpdate=true;
 }
 return {update,reset,shatter};
}
