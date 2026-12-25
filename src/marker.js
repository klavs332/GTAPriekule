import * as T from 'three';
import {H} from './height.js';
import {blocked,closest} from './town.js';
import {label} from './peers.js';
import {missions,GATIS,NEAR,STARTER} from './missions.js';

/** Gatis with a glass, waiting beside the road at the last errand. */
function friend(){
 const g=new T.Group(),paint=color=>new T.MeshStandardMaterial({color,roughness:.85});
 const jeans=paint(0x27374f),shirt=paint(0x7d2a24),skin=paint(0xd9a583),hair=paint(0x4a3424),beer=paint(0xe0a02c),foam=paint(0xfff6df);
 const part=(geometry,material,x,y,z,turn=0)=>{const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.rotation.z=turn;m.castShadow=m.userData.moves=true;g.add(m);return m};
 const limb=(r,l)=>new T.CapsuleGeometry(r,l,3,8);
 for(const s of [-1,1])part(limb(.085,.68),jeans,s*.1,.43,0);
 const torso=part(limb(.19,.36),shirt,0,1.13,0);torso.scale.z=.72;
 part(new T.SphereGeometry(.125,12,10),skin,0,1.6,0);
 const cap=part(new T.SphereGeometry(.135,12,8,0,Math.PI*2,0,1.5),hair,0,1.62,.015);cap.rotation.x=.2;
 part(limb(.055,.5),shirt,-.27,1.08,0,-.18);
 // The raised arm turns at the shoulder and carries the glass.
 const arm=new T.Group();arm.position.set(.22,1.34,0);g.add(arm);
 const hold=(geometry,material,x,y)=>{const m=new T.Mesh(geometry,material);m.position.set(x,y,0);m.castShadow=m.userData.moves=true;arm.add(m)};
 hold(limb(.055,.46),shirt,0,.24);hold(new T.SphereGeometry(.06,8,6),skin,0,.54);
 hold(new T.CylinderGeometry(.052,.042,.17,10),beer,0,.67);hold(new T.CylinderGeometry(.056,.054,.045,10),foam,0,.77);
 const name=label('Gatis');name.position.y=2.55;name.scale.set(.5*name.userData.aspect,.5,1);g.add(name);
 return {group:g,arm};
}

/** A free spot beside the road at an errand. */
function beside(m,near=5){
 for(let r=near;r<10;r+=1)for(let a=0;a<12;a++){
  const x=m.x+Math.sin(a*.524)*r,z=m.z-Math.cos(a*.524)*r,q=closest(x,z);
  if(!blocked(x,z,.8)&&!(q.s&&q.d<q.s.r.w/2+.8))return [x,z];
 }
 return null;
}
export const SACKS=6;
/** Tied burlap sacks: a heap on the ground, or a load on the roof of a car. */
function sacks(places){
 const group=new T.Group();
 const outline=[[0,0],[.2,.01],[.27,.1],[.28,.25],[.24,.4],[.13,.5],[.055,.54],[.1,.62],[.07,.64],[0,.6]].map(p=>new T.Vector2(...p));
 const shape=new T.LatheGeometry(outline,12),tie=new T.TorusGeometry(.06,.016,5,12);
 const cord=new T.MeshStandardMaterial({color:0x5b3c20,roughness:1});
 places.forEach(([x,y,z,turn,lying],i)=>{
  const sack=new T.Group(),cloth=new T.MeshStandardMaterial({color:[0xb8925a,0xa98350,0xc4a06a][i%3],roughness:1});
  const knot=new T.Mesh(tie,cord);knot.position.y=.54;knot.rotation.x=Math.PI/2;
  sack.add(new T.Mesh(shape,cloth),knot);
  sack.position.set(x,y,z);sack.rotation.set(lying?Math.PI/2:0,turn,0,'YXZ');
  if(lying)sack.scale.z=.72;
  sack.traverse(o=>{if(o.isMesh){o.castShadow=o.userData.moves=true;o.renderOrder=3}});
  group.add(sack);
 });
 return {group,show(from,to){group.children.forEach((s,i)=>s.visible=i>=from&&i<to)}};
}

/** Ring and light column at the errand, Gatis, and smoke from the driver's window. */
export function markers(scene){
 const glow=(opacity,side=T.DoubleSide)=>new T.MeshBasicMaterial({color:0x24dcc9,transparent:true,opacity,depthWrite:false,side,fog:false});
 const steps=56,ground=new T.BufferGeometry(),pos=new Float32Array((steps+1)*6),index=[];
 for(let i=0;i<steps;i++)index.push(i*2,i*2+1,i*2+2,i*2+2,i*2+1,i*2+3);
 ground.setAttribute('position',new T.BufferAttribute(pos,3));ground.setIndex(index);
 const ring=new T.Mesh(ground,glow(.75)),column=new T.Mesh(new T.CylinderGeometry(1.1,1.1,70,16,1,true),glow(.2));
 ring.frustumCulled=false;ring.renderOrder=2;column.renderOrder=3;
 const gatis=friend(),group=new T.Group();
 group.add(ring,column);group.visible=gatis.group.visible=false;scene.add(group,gatis.group);
 {
  const m=missions[GATIS],at=beside(m);
  if(at){const [x,z]=at;gatis.group.position.set(x,H(x,z),z);gatis.group.rotation.y=Math.atan2(x-m.x,z-m.z)+Math.PI}
 }
 // One heap waits at each stop of the first job, and one rides on the roof.
 const heaps=missions[STARTER].stops.map(m=>{
  const heap=sacks([[-.55,0,0,.3],[0,0,.1,1.2],[.55,0,-.05,2],[-.25,0,.6,.7],[.3,0,.62,2.6],[.05,.42,.32,.4,true]]),[x,z]=beside(m)||[m.x,m.z];
  heap.group.position.set(x,H(x,z),z);heap.show(0,0);scene.add(heap.group);return heap;
 });
 const load=sacks([[-.3,.2,-.2,0,true],[.3,.2,-.15,.1,true],[-.3,.2,.45,-.1,true],[.3,.2,.5,.05,true],[-.1,.55,-.02,.5,true],[.15,.55,.4,-.4,true]]);
 load.show(0,0);
 let bearer=null,moved=0;
 function haul(i,leg,part,body,inside){
  if(i===STARTER)moved=Math.min(SACKS,Math.floor(part*SACKS+.001));
  else{
   // The delivered heap stays in the centre until another errand starts.
   load.show(0,0);heaps[0].show(0,0);if(i>=0||moved<SACKS-1)heaps[1].show(0,0);else heaps[1].show(0,SACKS);
   return;
  }
  heaps[0].show(leg?SACKS:moved,SACKS);heaps[1].show(0,leg?moved:0);
  load.show(0,leg?SACKS-moved:moved);load.group.visible=!inside;
  if(!body||body===bearer)return;
  // Cars differ in height, so look for the roof from above.
  load.group.removeFromParent();body.updateMatrixWorld(true);
  const down=new T.Vector3(0,-1,0).transformDirection(body.matrixWorld);
  const hit=new T.Raycaster(new T.Vector3(0,4,.35).applyMatrix4(body.matrixWorld),down).intersectObject(body,true)[0];
  load.group.position.set(0,hit?4-hit.distance:1.42,.2);body.add(load.group);bearer=body;
 }
 let shown=null,clock=0;
 const limit=36,puffs=[],at=new Float32Array(limit*3),data=new Float32Array(limit*2),geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(at,3).setUsage(T.DynamicDrawUsage));
 geo.setAttribute('puff',new T.BufferAttribute(data,2).setUsage(T.DynamicDrawUsage));
 const cloud=new T.Points(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{scale:{value:600}},
  vertexShader:'attribute vec2 puff;uniform float scale;varying float a;void main(){a=puff.y;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(160.,puff.x*scale/-p.z);}',
  fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.86,.88,.87,a*smoothstep(1.,.1,d));}'}));
 cloud.frustumCulled=false;cloud.renderOrder=4;cloud.visible=false;scene.add(cloud);
 let owed=0;
 /** `i` is the current errand or -1, `leg` its stop, `act` the icon of what is going on there and `part` how far it is. */
 function update(dt,i,act,car,height,{leg=0,part=0,finish=null,body=null,inside=false}={}){
  clock+=dt;
  haul(i,leg,part,body,inside);
  const goal=missions[i]?.stops?.[leg]??missions[i]??finish;
  if(goal!==shown){
   shown=goal;const m=goal;group.visible=!!m;gatis.group.visible=i===GATIS;
   if(m){
    for(let k=0;k<=steps;k++)for(const [j,r] of [[0,NEAR-.7],[1,NEAR]]){
     const a=k/steps*Math.PI*2,x=m.x+Math.sin(a)*r,z=m.z-Math.cos(a)*r;
     pos.set([x,H(x,z)+.09,z],(k*2+j)*3);
    }
    ground.attributes.position.needsUpdate=true;
    column.position.set(m.x,H(m.x,m.z)+35,m.z);
   }
  }
  if(group.visible){
   column.material.opacity=act?.05:.17+.05*Math.sin(clock*3);
   ring.material.opacity=act?.35:.6+.15*Math.sin(clock*3);
  }
  if(gatis.group.visible)gatis.arm.rotation.z=act?-.12+.1*Math.sin(clock*4):-.35+.3*Math.sin(clock*5);
  if(act==='cig')owed=Math.min(4,owed+dt*4);else owed=0;
  while(owed>=1){
   owed--;if(puffs.length>=limit)puffs.shift();
   const f=Math.sin(car.dir),g=-Math.cos(car.dir),x=car.x+g*.95+f*.1,z=car.z-f*.95+g*.1;
   puffs.push({x,y:H(x,z)+1.25,z,vx:g*.35+(Math.random()-.5)*.25,vz:-f*.35+(Math.random()-.5)*.25,age:0,life:2.2+Math.random()*1.6});
  }
  if(!puffs.length){cloud.visible=false;return}
  let n=0;
  for(const p of puffs){
   p.age+=dt;if(p.age>p.life)continue;
   p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=dt*.5;
   const k=p.age/p.life;at.set([p.x,p.y,p.z],n*3);data.set([.3+k*1.5,.34*(1-k)*Math.min(1,p.age*4)],n*2);puffs[n++]=p;
  }
  puffs.length=n;geo.setDrawRange(0,n);cloud.visible=n>0;cloud.material.uniforms.scale.value=height*1.1;
  geo.attributes.position.needsUpdate=geo.attributes.puff.needsUpdate=true;
 }
 return {update,hide(){group.visible=gatis.group.visible=cloud.visible=false;shown=undefined}};
}
