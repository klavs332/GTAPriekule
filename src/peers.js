import * as T from 'three';
import {H,clamp} from './height.js';
import {makeCar} from './cars.js';
import {winter,night} from './season.js';
import {otherCar} from './night.js';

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
   if(p&&(p.kind!==o.kind||p.name!==o.name)){drop(o.id);p=null}
   if(!p){
    if(built)continue; // one new model a frame keeps the game smooth
    built=true;
    p={kind:o.kind,name:o.name,auto:makeCar(o.kind,{remote:true}),tag:label(o.name)};
    p.auto.group.rotation.order='YXZ';scene.add(p.auto.group,p.tag);shown.set(o.id,p);
   }
   const {x,z,dir}=o,y=H(x,z),f=Math.sin(dir),g=-Math.cos(dir),body=p.auto.group;
   const away=Math.hypot(x-camera.position.x,z-camera.position.z);
   body.visible=away<300;p.tag.visible=away<220;
   if(!body.visible)continue;
   body.position.set(x,y+.027,z);
   body.rotation.set(Math.atan((H(x+f*1.35,z+g*1.35)-H(x-f*1.35,z-g*1.35))/2.7),-dir,Math.atan((H(x-g*.84,z+f*.84)-H(x+g*.84,z-f*.84))/1.68));
   p.auto.update(dt,o.speed,o.steer,o.braking,false,o.hand?-o.speed:0,winter||night?1:.1);otherCar(o.id,x,z,dir,o.braking);
   const size=clamp(away*.036,.3,4);
   p.tag.position.set(x,y+1.7+size*.7,z);p.tag.scale.set(size*p.tag.userData.aspect,size,1);
  }
 }
 return {update,hide(value){for(const p of shown.values()){p.auto.group.visible=p.tag.visible=!value}}};
}
