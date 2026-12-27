import * as T from 'three';
import {silhouettes,preload} from './hangar-small.js';
import {ROOM} from './career.js';
import {handOver} from './memory.js';
import {sample} from './shader-work.js';

// Twice along the same aisle. At either end the next car is across from this one.
const half=ROOM.most/2,step=4.35,end=half*step/2+3;
export function bay(i){
 const side=i<half?1:-1,k=side===1?i:ROOM.most-i-1;
 return {side,x:side*(7.3+.24*Math.sin(i*8)),z:(k-(half-1)/2)*step,yaw:side*(1.57+.11*Math.cos(i*3))};
}
export function hangar(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(51,1,.08,85),boxes=[],lit=[];
 scene.background=new T.Color(0x152334);scene.fog=new T.FogExp2(0x243450,.023);
 scene.add(new T.HemisphereLight(0xe4f3ff,0xd4ccd0,1.66));
 const sun=new T.DirectionalLight(0xffeed9,1.52);sun.position.set(-4,10,6);scene.add(sun);
 const roof=[];
 const steel=0x203047,gold=0xffb543,ice=0xacf3ff;
 const box=(c,x,y,z,w,h,d,on=false)=>(y>=5?roof:on?lit:boxes).push([c,x,y,z,w,h,d]);
 box(0x475568,0,-.1,0,23,.2,end*2);box(steel,0,6,0,23,.2,end*2);
 for(const s of [-1,1]){
  box(0x35435a,11.3*s,3,0,.2,6,end*2);
  box(steel,s*11.12,1,0,.18,2,end*2);
  box(gold,s*11,1.9,0,.03,.075,end*2,true);
  box(steel,0,3,s*end,23,6,.2);
  for(let k=0;k<16;k++)box(0x596a7e,0,.15+k*.3,s*(end-.13),7,.27,.12);
  for(const x of [-3.6,3.6])box(gold,x,2.38,s*(end-.21),.09,4.76,.08,true);
  box(ice,s*3.1,5.35,0,.1,.07,end*2,true);
  box(gold,s*3.65,.012,0,.05,.01,end*2);
 }
 const sheet=document.createElement('canvas');sheet.width=2048;sheet.height=1024;
 const ctx=sheet.getContext('2d');ctx.fillStyle='#18273b';ctx.fillRect(0,0,2048,1024);
 const numbers=handOver(new T.CanvasTexture(sheet));numbers.colorSpace=T.SRGBColorSpace;
 const signs=new T.MeshBasicMaterial({map:numbers});
 const shadows=[],cars=new T.Group();scene.add(cars);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 p; void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 p; void main(){vec2 q=abs(p);gl_FragColor=vec4(.008,.01,.015,.69*(1.-smoothstep(.48,1.,length(q*q))));}'});
 const pad=new T.PlaneGeometry(5.8,2.85).rotateX(-Math.PI/2);
 for(let i=0;i<ROOM.most;i++){
  const {side:s,z}=bay(i),a=i%5,b=Math.floor(i/5);
  ctx.fillStyle='#ffb543';ctx.font='bold 174px Arial';ctx.fillText(String(i+1).padStart(2,'0'),410*a+18,b*256+187);
  ctx.fillStyle='#b9eaff';ctx.font='bold 30px Arial';ctx.fillText('PULVERIS',410*a+230,b*256+123);
  const g=new T.PlaneGeometry(2.85,1.78),uv=g.attributes.uv;
  for(let j=0;j<4;j++)uv.setXY(j,(a+uv.getX(j))/5,(3-b+uv.getY(j))/4);
  const sign=new T.Mesh(g,signs);sign.position.set(s*10.86,3.1,z);sign.rotation.y=-s*Math.PI/2;scene.add(sign);
  box(0x313e52,s*7.42,.006,z,6.6,.01,step-.23);
  for(const t of [-1,1]){
   box(steel,10.82*s,2.95,z+2*t,.42,5.9,.18);
   box(ice,10.56*s,2.85,z+2*t,.06,4.3,.055,true);
   box(0xfed18c,7.3*s,.017,z+1.79*t,6.25,.012,.06);
   box(ice,s*7,5.09,z+t*1.45,5.9,.055,.12,true);
  }
  for(let k=0;k<8;k++)box(0x465a72,11.12*s,4,z-1.75+k*.5,.1,3.8,.038);
  box(0x152338,10.94*s,.65,z,.25,1.26,3.76);
  for(let k=0;k<5;k++)box(0x344961,s*10.78,.22+k*.22,z,.06,.18,3.48);
  box(ice,s*10.74,1.34,z,.07,.04,3.48,true);
  box(steel,s*5.6,5.6,z-step/2,11.2,.48,.22);
  box(0x1b2533,s*10,.1,z,.23,.2,2);
  const shadow=new T.Mesh(pad,mat);shadows.push(shadow);scene.add(shadow);
 }
 let ceiling;
 for(const items of [boxes,lit,roof]){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),items===lit?new T.MeshBasicMaterial():new T.MeshLambertMaterial(),items.length);
  items.forEach(([c,x,y,z,w,h,d],i)=>{mesh.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));mesh.setColorAt(i,new T.Color(c))});
  if(items===roof)ceiling=mesh;scene.add(mesh);
 }
 const rim=new T.PointLight(0x90dfff,48,11),key=new T.PointLight(0xffdbac,54,12);scene.add(rim,key);
 const mark=new T.Mesh(new T.BoxGeometry(.13,.04,3.6),new T.MeshBasicMaterial({color:gold}));scene.add(mark);
 const small=silhouettes();scene.add(sample(small.material,'auto kopskatā'));
 const empty=new T.Scene();empty.background=scene.background;
 let z,angle,at;
 return {scene,camera,
  /** Nothing but the colour of the air: that needs no shader. */
  dark(renderer){renderer.render(empty,camera)},
  clear(){cars.clear();at=z=undefined},
  draw(renderer,aspect,dt,index,list,model,wide){
   const target=bay(index),sign=target.side,goal=sign*(Math.PI/2+.42*Math.tanh(target.z/6));
   if(z===undefined){angle=goal;z=target.z}
   if(index!==at){at=index;mark.position.set(sign*4.12,.025,target.z)}
   const k=1-Math.exp(-dt*8);
   angle+=Math.atan2(Math.sin(goal-angle),Math.cos(goal-angle))*k;z+=(target.z-z)*k;
   const side=Math.sin(angle),along=Math.cos(angle),dist=aspect<1?8:6.95;
   const x=side*7.85,depth=z+along*dist;
   camera.position.set(x-side*dist,1.65,depth);
   camera.aspect=aspect;camera.fov=aspect<1?68:50;
   camera.setViewOffset(aspect*1000,1000,0,aspect<1?125:164,aspect*1000,1000);
   camera.lookAt(x,.86,z);
   rim.position.set(x,3,z-3);key.position.set(x*.54,3.8,z+2);
   preload();small.begin();
   for(const g of cars.children)g.visible=false;
   for(let k=0;k<ROOM.most;k++){
    const i=(index+k)%ROOM.most,p=bay(i),o=list[i],shadow=shadows[i];
    if(!o||!wide&&Math.abs(z-p.z)>15){shadow.visible=false;continue}
    const m=(!wide&&model(o))||small.model(o);

    shadow.visible=!!m;if(!m)continue;
    const g=m.auto.group;
    if(g.parent!==cars)cars.add(g);
    m.at='hall';g.visible=true;g.position.set(p.x,.05,p.z);g.rotation.set(0,p.yaw+(o.nose?Math.PI:0),0);
    g.updateMatrix();shadow.position.set(p.x,.028,p.z);shadow.rotation.y=p.yaw-Math.PI/2;
   }
   ceiling.visible=!wide;
   scene.fog.density=wide?.005:.023;
   if(wide){
    const landscape=aspect>1;
    camera.position.set(0,1.84*Math.max(landscape?12:25,(landscape?25:12)/aspect),.01);
    camera.clearViewOffset();camera.far=camera.position.y+20;camera.fov=65;camera.rotation.set(-Math.PI/2,landscape?Math.PI/2:0,0,'YXZ');
    camera.updateProjectionMatrix();
   }else if(camera.far!==85){camera.far=85;camera.updateProjectionMatrix()}
   renderer.render(scene,camera);
  }
 };
}
