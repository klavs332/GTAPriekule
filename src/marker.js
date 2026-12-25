import * as T from 'three';
import {H} from './height.js';
import {blocked,closest} from './town.js';
import {cornerAt} from './corners.js';
import {label} from './peers.js';
import {nightDeclare,nightUniforms} from './night.js';
import {missions,NEAR} from './missions.js';

/** Gatis with a glass, waiting beside the road at the last errand and at his workshop. */
export function friend(){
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
  const m=missions.at(-1);
  search:for(let r=5;r<10;r+=1)for(let a=0;a<12;a++){
   const x=m.x+Math.sin(a*.524)*r,z=m.z-Math.cos(a*.524)*r,q=closest(x,z);
   if(blocked(x,z,.8)||q.s&&q.d<q.s.r.w/2+.8||cornerAt(x,z,.8))continue;
   gatis.group.position.set(x,H(x,z),z);gatis.group.rotation.y=Math.atan2(x-m.x,z-m.z)+Math.PI;break search;
  }
 }
 let shown=-1,clock=0;
 const limit=36,puffs=[],at=new Float32Array(limit*3),data=new Float32Array(limit*2),geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(at,3).setUsage(T.DynamicDrawUsage));
 geo.setAttribute('puff',new T.BufferAttribute(data,2).setUsage(T.DynamicDrawUsage));
 const cloud=new T.Points(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{scale:{value:600},...nightUniforms},
  vertexShader:'attribute vec2 puff;uniform float scale;varying float a;void main(){a=puff.y;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(160.,puff.x*scale/-p.z);}',
  fragmentShader:nightDeclare+'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.86,.88,.87)*mix(1.,.35,nightState[0].x),a*smoothstep(1.,.1,d));}'}));
 cloud.frustumCulled=false;cloud.renderOrder=4;cloud.visible=false;scene.add(cloud);
 let owed=0;
 /** `i` is the current errand, another place {x,z} or -1, `act` the icon of what is going on at it. */
 function update(dt,i,act,car,height){
  clock+=dt;
  if(i!==shown){
   shown=i;const m=typeof i==='object'?i:missions[i];group.visible=!!m;gatis.group.visible=!!m&&i===missions.length-1;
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
 return {update,hide(){group.visible=gatis.group.visible=cloud.visible=false;shown=-2}};
}
