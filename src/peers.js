import {available,loadCar} from './car-assets.js';
import * as T from 'three';
import {clamp} from './height.js';
import {stance} from './cushion.js';
import {hop} from './jump.js';
import {makeCar} from './cars.js';
import {dimensions} from './vehicle-dimensions.js';
import {lampGlass} from './night.js';
import {wrap} from './town.js';
import {pick,poor} from './device.js';
import {DOING} from './net.js';
import {farCar,isFar} from './far-car.js';

/** What stands over the car of another player: his name and how strong the car is. */
const called=o=>o.ps?o.name+' · '+o.ps+' ZS':o.name;
/** The name over a car, and above it in a colour of its own what the player is busy with ({text,color}). */
export function label(name,doing=null){
 const c=document.createElement('canvas'),g=c.getContext('2d'),font='600 52px "Segoe UI",Roboto,sans-serif',small='700 44px "Segoe UI",Roboto,sans-serif',up=doing?76:0;
 g.font=font;let w=Math.ceil(g.measureText(name).width+48);const own=w;
 g.font=small;const chip=doing?Math.ceil(g.measureText(doing.text).width+40):0;w=Math.max(w,chip);
 c.width=w;c.height=80+up;
 if(doing){
  g.font=small;g.textAlign='center';g.textBaseline='middle';
  g.fillStyle=doing.color;g.beginPath();g.roundRect((w-chip)/2,0,chip,68,34);g.fill();
  g.fillStyle='#15161b';g.fillText(doing.text,w/2,37);
 }
 g.translate((w-own)/2,up);g.font=font;g.textAlign='center';g.textBaseline='middle';
 g.fillStyle='#15161bc8';g.beginPath();g.roundRect(0,0,own,80,24);g.fill();
 g.fillStyle='#fff';g.fillText(name,own/2,43);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,fog:false}));
 sprite.renderOrder=6;sprite.userData.aspect=w/80;sprite.userData.rows=c.height/80;return sprite;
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
const looks=o=>[o.kind,o.color,o.plate,o.rust||0,!!o.ghost,o.neon,o.livery,!!o.police,o.kit].join('|');
// Finished models kept for the next race, and for the car that has just gone out of sight and often comes back.
// The weakest phone has no memory to spare.
const KEEP=poor?0:pick(1,3,6);
/**
 * Simplified cars of the other players, with their names overhead. `prepare(group)` starts building the
 * shaders of a new model and returns a function that tells whether they are there.
 */
export function peers(scene,prepare=()=>()=>true){
 const shown=new Map(),spare=new Map(); // spare: looks -> [model]
 let expected=[],timer=0;
 function make(o){
  const auto=makeCar(o.kind,{remote:true,color:o.color,plate:o.plate,rust:o.rust,neon:o.neon,kit:o.kit,livery:o.livery,patrol:!!o.police});
  if(o.ghost)haunt(auto.group);
  auto.group.rotation.order='YXZ';
  return {auto,ready:prepare(auto.group)};
 }
 function put(key,model){if(!spare.has(key))spare.set(key,[]);spare.get(key).push(model)}
 function take(key){const list=spare.get(key),model=list?.pop();if(list&&!list.length)spare.delete(key);return model}
 /** Throws away the oldest models that nobody waits for. */
 function trim(){
  const wanted=new Set(expected.map(looks));let n=0;for(const list of spare.values())n+=list.length;
  for(const key of [...spare.keys()])while(n>KEEP&&spare.has(key)&&!wanted.has(key)){const old=take(key);old.far?.dispose();old.auto.dispose();n--}
 }
 /** Cars that will soon be on the road, {kind,color,plate,livery,rust,ghost}: built one by one while a menu is open. */
 function expect(list){
  expected=list;clearTimeout(timer);trim();
  const missing=[],count=new Map();
  for(const o of list){
   const key=looks(o),n=(count.get(key)||0)+1;count.set(key,n);
   if((spare.get(key)?.length||0)+[...shown.values()].filter(p=>p.key===key).length<n)missing.push(o);
  }
  // First the menu itself appears.
  const next=()=>{
   const o=missing.shift();
   if(o)put(looks(o),make(o));
   else{
    let waiting=false;
    for(const models of spare.values())for(const m of models)if(m.ready){if(m.ready())m.ready=null;else waiting=true}
    if(!waiting)return;
   }
   timer=setTimeout(next,40);
  };
  // Prepare one at a time after the bytes arrive. A different card
  // cancels the work, and the Start button can retry a broken request.
  Promise.all(missing.map(o=>loadCar(o.kind))).then(()=>{
   if(expected===list)timer=setTimeout(next,60);
  }).catch(()=>{});
 }
 function untag(p){if(!p.tag)return;scene.remove(p.tag);p.tag.material.map.dispose();p.tag.material.dispose();p.tag=null}
 function drop(id){
  const p=shown.get(id);shown.delete(id);
  scene.remove(p.auto.group);untag(p);
  p.far?.show(false);put(p.key,{auto:p.auto,ready:p.ready,far:p.far,farReady:p.farReady});trim();
 }
 function update(dt,list,camera){
  const present=new Set(list.map(p=>p.id));
  for(const id of [...shown.keys()])if(!present.has(id))drop(id);
  let built=false,named=false;
  for(const o of list){
   let p=shown.get(o.id);
   if(p&&(p.kind!==o.kind||p.name!==o.name||p.color!==o.color||p.rust!==o.rust||p.neon!==o.neon||p.kit!==o.kit)){drop(o.id);p=null}
   if(!p){
    const key=looks(o);let model=take(key);
    if(!model){
     if(built||!available(o.kind,true))continue; // one new model a frame keeps the game smooth
     built=true;model=make(o);
    }
    p={key,kind:o.kind,name:o.name,color:o.color,rust:o.rust,neon:o.neon,kit:o.kit,v:o.speed,dir:o.dir,fly:{},roll:0,pitch:0,...model,doing:0,ps:0,tag:null};
    p.height=o.height||0;p.auto.raise(p.height,true);p.auto.rims(p.rims=o.rims||0);
    scene.add(p.auto.group);shown.set(o.id,p);
   }
   // One name a frame: each is a picture of its own. A still picture gets all of them.
   if((!named||!dt)&&(!p.tag||p.doing!==(o.doing||0)||p.ps!==(o.ps||0))){
    named=true;untag(p);p.doing=o.doing||0;p.ps=o.ps||0;p.tag=label(called(o),DOING[p.doing]);scene.add(p.tag);
   }
   if(p.height!==(o.height||0))p.auto.raise(p.height=o.height||0);
   if(p.rims!==(o.rims||0))p.auto.rims(p.rims=o.rims||0);
   const {x,z,dir}=o,{y,pitch,bank}=stance(x,z,dir),body=p.auto.group;
   // Nor does the network tell heights: over the roundabout they follow from the way it goes.
   Object.assign(p.fly,{x,z,dir,speed:o.speed});hop(p.fly,Math.min(dt,.1));
   const up=p.fly.air?.y||0;
   const away=Math.hypot(x-camera.position.x,z-camera.position.z);
   // Drawn before its shaders are finished, it would stop the whole picture until they are.
   if(p.ready?.())p.ready=null;
   body.visible=away<300&&!p.ready;if(p.tag)p.tag.visible=away<220&&away>5;
   if(away>=300)continue;
   // Its far shape is made when it is first needed, a millisecond in a frame. A ghost is see-through, there every part would show.
   if(!o.ghost&&!p.ready){
    const far=isFar(away,camera.fov,p.far?.shown);
    if(far&&!p.far?.mesh&&!built){built=true;p.far??=farCar(p.auto);if(p.far.work())p.farReady=prepare(p.far.mesh)}
    if(p.farReady?.())p.farReady=null;
    p.far?.show(far&&!p.farReady);
   }
   body.position.set(x,y+.027+up,z);
   body.rotation.set(pitch+(p.fly.air?.pitch||0),-dir,bank,'YXZ');
   if(dt>0){
    // Only poses come over the network, so the lean follows from how they change.
    const k=1-Math.exp(-dt*6),side=o.speed*wrap(dir-p.dir)/dt,push=(o.speed-p.v)/dt;
    p.roll+=(clamp(-side*.008,-.08,.08)-p.roll)*k;p.pitch+=(clamp(push*.0045,-.045,.03)-p.pitch)*k;
    p.v=o.speed;p.dir=dir;p.auto.lean(p.roll,p.pitch,0);
   }
   p.auto.update(dt,o.speed,o.steer,o.braking,false,o.hand?-o.speed:0,lampGlass());
   const size=clamp(away*.036,.3,4);
   const top=dimensions[o.kind]?.height??1.7;
   if(p.tag){p.tag.position.set(x,y+up+top+size*(.2+p.tag.userData.rows/2),z);p.tag.scale.set(size*p.tag.userData.aspect,size*p.tag.userData.rows,1)}
  }
 }
 return {update,expect,/** The model of a car, once it is built. */shape:id=>shown.get(id)?.auto,/** A film camera beside the road: no names, and nobody drives through the lens. */
  film(eye){for(const p of shown.values()){if(p.tag)p.tag.visible=false;const at=p.auto.group.position;if(Math.hypot(at.x-eye.x,at.z-eye.z)<8)p.auto.group.visible=false}},
  hide(value){for(const p of shown.values()){p.auto.group.visible=!value;if(p.tag)p.tag.visible=!value}}};
}
