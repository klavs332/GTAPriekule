import * as T from 'three';
import {H,clamp} from './height.js';
import {makeCar} from './cars.js';
import {dimensions} from './vehicle-dimensions.js';
import {lampGlass} from './night.js';
import {wrap} from './town.js';

export function label(name){
 const c=document.createElement('canvas'),g=c.getContext('2d'),font='600 52px "Segoe UI",Roboto,sans-serif';
 g.font=font;const w=Math.ceil(g.measureText(name).width+48);
 c.width=w;c.height=80;g.font=font;g.textAlign='center';g.textBaseline='middle';
 g.fillStyle='#0b1b26c8';g.beginPath();g.roundRect(0,0,w,80,24);g.fill();
 g.fillStyle='#fff';g.fillText(name,w/2,43);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,fog:false}));
 sprite.renderOrder=6;sprite.userData.aspect=w/80;return sprite;
}
/** Makes a finished car see-through: the player's own best run. */
export function haunt(group){
 group.traverse(o=>{
  if(!o.isMesh)return;
  o.castShadow=o.receiveShadow=false;
  for(const m of [].concat(o.material)){
   // Windows that work out their own opacity would stay dark.
   if(m.transparent&&m.userData.finish)o.visible=false;
   if(!m.userData.haunted){m.userData.haunted=true;m.opacity*=.35;m.transparent=true;m.needsUpdate=true}
  }
 });
}
/** Simplified cars of the other players, with their names overhead. */
export function peers(scene){
 const shown=new Map();
 function drop(id){
  const p=shown.get(id);shown.delete(id);
  scene.remove(p.auto.group,p.tag);p.auto.dispose();p.tag.material.map.dispose();p.tag.material.dispose();
 }
 function update(dt,list,camera){
  const present=new Set(list.map(p=>p.id));
  for(const id of [...shown.keys()])if(!present.has(id))drop(id);
  let built=false;
  for(const o of list){
   let p=shown.get(o.id);
   if(p&&(p.kind!==o.kind||p.name!==o.name||p.color!==o.color||p.rust!==o.rust)){drop(o.id);p=null}
   if(!p){
    if(built)continue; // one new model a frame keeps the game smooth
    built=true;
    p={kind:o.kind,name:o.name,color:o.color,rust:o.rust,v:o.speed,dir:o.dir,roll:0,pitch:0,auto:makeCar(o.kind,{remote:true,color:o.color,plate:o.plate,rust:o.rust}),tag:label(o.name)};
    if(o.ghost)haunt(p.auto.group);
    p.auto.group.rotation.order='YXZ';scene.add(p.auto.group,p.tag);shown.set(o.id,p);
   }
   const {x,z,dir}=o,y=H(x,z),f=Math.sin(dir),g=-Math.cos(dir),body=p.auto.group;
   const away=Math.hypot(x-camera.position.x,z-camera.position.z);
   body.visible=away<300;p.tag.visible=away<220&&away>5;
   if(!body.visible)continue;
   body.position.set(x,y+.027,z);
   body.rotation.set(Math.atan((H(x+f*1.35,z+g*1.35)-H(x-f*1.35,z-g*1.35))/2.7),-dir,Math.atan((H(x-g*.84,z+f*.84)-H(x+g*.84,z-f*.84))/1.68));
   if(dt>0){
    // Only poses come over the network, so the lean follows from how they change.
    const k=1-Math.exp(-dt*6),side=o.speed*wrap(dir-p.dir)/dt,push=(o.speed-p.v)/dt;
    p.roll+=(clamp(-side*.008,-.08,.08)-p.roll)*k;p.pitch+=(clamp(push*.0045,-.045,.03)-p.pitch)*k;
    p.v=o.speed;p.dir=dir;p.auto.lean(p.roll,p.pitch,0);
   }
   p.auto.update(dt,o.speed,o.steer,o.braking,false,o.hand?-o.speed:0,lampGlass());
   const size=clamp(away*.036,.3,4);
   const top=dimensions[o.kind]?.height??1.7;
   p.tag.position.set(x,y+top+size*.7,z);p.tag.scale.set(size*p.tag.userData.aspect,size,1);
  }
 }
 return {update,/** The model of a car, once it is built. */shape:id=>shown.get(id)?.auto,/** A film camera beside the road: no names, and nobody drives through the lens. */
  film(eye){for(const p of shown.values()){p.tag.visible=false;const at=p.auto.group.position;if(Math.hypot(at.x-eye.x,at.z-eye.z)<8)p.auto.group.visible=false}},
  hide(value){for(const p of shown.values()){p.auto.group.visible=p.tag.visible=!value}}};
}
