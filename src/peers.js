import {available,loadCar} from './car-assets.js';
import * as T from 'three';
import {clamp} from './height.js';
import {stance} from './cushion.js';
import {hop} from './jump.js';
import {carSteps} from './cars.js';
import {gradual} from './steps.js';
import {dimensions} from './vehicle-dimensions.js';
import {lampGlass} from './night.js';
import {wrap} from './town.js';
import {light,pick,poor} from './device.js';
import {oneCar} from './one-car.js';
import {left} from './steps.js';
import {DOING} from './net.js';
import {farCar,isFar,wholeCars} from './far-car.js';

/** The name over a car, and above it in a colour of its own what the player is busy with ({text,color}). */
export function label(name,doing=null,dev=false){
 const c=document.createElement('canvas'),g=c.getContext('2d'),font='600 52px "Segoe UI",Roboto,sans-serif',small='700 44px "Segoe UI",Roboto,sans-serif',up=doing?76:0;
 const badge=dev?151:0;g.font=font;let w=Math.ceil(g.measureText(name).width+48+badge);const own=w;
 g.font=small;const chip=doing?Math.ceil(g.measureText(doing.text).width+40):0;w=Math.max(w,chip);
 c.width=w;c.height=80+up;
 if(doing){
  g.font=small;g.textAlign='center';g.textBaseline='middle';
  g.fillStyle=doing.color;g.beginPath();g.roundRect((w-chip)/2,0,chip,68,34);g.fill();
  g.fillStyle='#15161b';g.fillText(doing.text,w/2,37);
 }
 g.translate((w-own)/2,up);g.font=font;g.textAlign='center';g.textBaseline='middle';
 g.fillStyle='#15161bc8';g.beginPath();g.roundRect(0,0,own,80,24);g.fill();
 if(dev){
  g.fillStyle='#ffd350';g.beginPath();g.roundRect(9,8,badge-4,64,16);g.fill();
  g.font='900 48px "Segoe UI",sans-serif';g.fillStyle='#241600';g.fillText('DEV',82,42,126);
 }
 g.font=font;g.fillStyle=dev?'#ffdc68':'#fff';g.fillText(name,(own+badge)/2,43);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,fog:false}));
 sprite.renderOrder=6;sprite.userData.aspect=w/80;sprite.userData.rows=c.height/80;return sprite;
}
/**
 * Makes a finished car see-through: the player's own best run. Every part gets a plain material of its colour. Paint, tyres and lamps have shaders of their own,
 * and a see-through thing needs another one of each: up to 29 for this one car, just when the race begins. These few do for the ghost of any car.
 */
export function haunt(group){
 const veils=new Map();
 function veil(m){
  if(veils.has(m))return veils.get(m);
  const flat=m.isMeshBasicMaterial,ghost=new (flat?T.MeshBasicMaterial:T.MeshPhongMaterial)({name:m.name,map:m.map||null,side:m.side,opacity:m.opacity*.35,transparent:true,forceSinglePass:true,blending:m.blending,depthWrite:m.depthWrite});
  // The same objects, so that the brake lamps still light up.
  ghost.color=m.color;if(!flat){ghost.defines={NO_SNOW:1};if(m.emissive)ghost.emissive=m.emissive}
  veils.set(m,ghost);return ghost;
 }
 group.traverse(o=>{
  if(!o.isMesh)return;
  o.castShadow=o.receiveShadow=false;
  const list=[].concat(o.material);
  // Windows that work out their own opacity would stay dark.
  if(list.some(m=>m.transparent&&m.userData.finish))o.visible=false;
  o.material=Array.isArray(o.material)?list.map(veil):veil(o.material);
 });
}
// The far shape knows only the rims it was made with: with others it is made again.
const worn=p=>[p.rims,p.rimStyle,p.rimColor,p.offset,p.rearOffset].join('|');
const refit=p=>{if(p.far&&p.far.worn!==worn(p)){p.far.show(false);p.far.dispose();p.far=p.farReady=null}};
const looks=o=>[o.kind,o.color,o.plate,o.rust||0,!!o.ghost,o.neon,o.livery,!!o.police,o.kit].join('|');
// Finished models kept for the next race, and for the car that has just gone out of sight and often comes back.
// The weakest phone has no memory to spare.
const KEEP=poor?0:pick(1,3,6);
// A new car takes a tenth of a second to build, on a phone much longer. It is made in small steps, so many milliseconds in a frame:
// while driving, for a car that is close already, and while the camera stands still, as before a start.
const CALM=3,NEAR=5,STILL=10,CLOSE=90;
const PARTED=6; // seconds a car is far away before the joined one is thrown away, see one-car.js
/**
 * Simplified cars of the other players, with their names overhead. `prepare(group)` starts building the
 * shaders of a new model and returns a function that tells whether they are there.
 */
export function peers(scene,prepare=()=>()=>true){
 const shown=new Map(),spare=new Map(),eye=new T.Vector3(),whole=wholeCars(); // spare: looks -> [model]
 let expected=[],timer=0,making=null,fresh=''; // the one car being built, {key,work}, and the looks of the last one until somebody has it
 function*make(o){
  const auto=yield*carSteps(o.kind,{remote:true,color:o.color,plate:o.plate,rust:o.rust,neon:o.neon,kit:o.kit,livery:o.livery,patrol:!!o.police&&!o.unmarked,height:o.height,rims:o.rims,rimStyle:o.rimStyle,rimColor:o.rimColor,offset:o.offset,rearOffset:o.rearOffset});
  if(o.ghost)haunt(auto.group);
  auto.group.rotation.order='YXZ';
  return {auto,ready:prepare(auto.group)};
 }
 /** Goes on for `ms` with the car at hand, or else starts on `o`. A finished one waits among the spare ones. Tells whether it is done. */
 function build(o,ms){
  if(!making)if(o)making={key:looks(o),work:gradual(make(o))};else return true;
  const {key,work}=making;
  // A car that cannot be built must not be tried again and again as the same broken work.
  try{if(!work.work(ms))return false}catch(e){making=null;throw e}
  making=null;fresh=key;put(key,work.made);return true;
 }
 function put(key,model){if(!spare.has(key))spare.set(key,[]);spare.get(key).push(model)}
 function take(key){const list=spare.get(key),model=list?.pop();if(list&&!list.length)spare.delete(key);if(key===fresh)fresh='';return model}
 /** Throws away the oldest models that nobody waits for. */
 function trim(){
  const wanted=new Set(expected.map(looks)).add(fresh);let n=0;for(const list of spare.values())n+=list.length;
  for(const key of [...spare.keys()])while(n>KEEP&&spare.has(key)&&!wanted.has(key)){const old=take(key);old.far?.dispose();old.auto.dispose();n--}
 }
 /** Cars that will soon be on the road, {kind,color,plate,livery,rust,ghost}: built one after the other while a menu is open. */
 function expect(list){
  expected=list;clearTimeout(timer);trim();
  const missing=[],count=new Map();
  for(const o of list){
   const key=looks(o),n=(count.get(key)||0)+1;count.set(key,n);
   if((spare.get(key)?.length||0)+[...shown.values()].filter(p=>p.key===key).length+(making?.key===key?1:0)<n)missing.push(o);
  }
  // First the menu itself appears.
  const next=()=>{
   if(making)build(null,NEAR);
   else if(missing.length)build(missing.shift(),NEAR);
   else{
    let waiting=false;
    for(const models of spare.values())for(const m of models)if(m.ready){if(m.ready())m.ready=null;else waiting=true}
    if(!waiting)return;
   }
   timer=setTimeout(next,making||missing.length?12:40);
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
  p.far?.show(false);p.one?.release();put(p.key,{auto:p.auto,ready:p.ready,far:p.far,farReady:p.farReady});trim();
 }
 function update(dt,list,camera){
  const present=new Set(list.map(p=>p.id));
  for(const id of [...shown.keys()])if(!present.has(id))drop(id);
  let built=false,named=false,next=null,near=Infinity;
  whole.clear();const view=camera.matrixWorld.elements;
  for(const o of list){
   const p=shown.get(o.id),dx=o.x-camera.position.x,dz=o.z-camera.position.z;
   // Not those behind the camera: they are not drawn.
   if(p&&!o.ghost&&dx*view[8]+dz*view[10]<3)whole.add(Math.sqrt(dx*dx+dz*dz),!!p.far?.shown);
  }
  for(const o of list){
   let p=shown.get(o.id);
   if(!p||p.kind!==o.kind||p.name!==o.name||p.color!==o.color||p.rust!==o.rust||p.neon!==o.neon||p.kit!==o.kit){
    const key=looks(o);
    if(p?.key===key){Object.assign(p,{name:o.name,color:o.color,rust:o.rust,neon:o.neon,kit:o.kit});untag(p)} // only the name is new
    else{
     let model=take(key);
     if(!model&&available(o.kind,true)){
      const away=Math.hypot(o.x-camera.position.x,o.z-camera.position.z);
      if(away<near){near=away;next=o} // the closest one first
      // A still picture has no later frame to finish it in.
      if(!dt&&!built){built=true;while(making&&making.key!==key)build(null,Infinity);build(o,Infinity);model=take(key)}
     }
     // Rust, a new colour or another car: the old one drives on until the new one can be seen.
     if(p&&model?.ready){if(model.ready())model.ready=null;else{put(fresh=key,model);model=null}}
     if(model){
      if(p)drop(o.id);
      p={key,kind:o.kind,name:o.name,color:o.color,rust:o.rust,neon:o.neon,kit:o.kit,v:o.speed,dir:o.dir,fly:{},roll:0,pitch:0,...model,doing:0,tag:null};
      p.height=o.height||0;p.auto.raise(p.height,true);p.auto.rims(p.rims=o.rims||0,p.rimStyle=o.rimStyle,p.rimColor=o.rimColor,p.offset=o.offset||0,p.rearOffset=o.rearOffset);refit(p);
      scene.add(p.auto.group);shown.set(o.id,p);
     }
     if(!p)continue;
    }
   }
   // One name a frame: each is a picture of its own. A still picture gets all of them.
   if((!named||!dt)&&(!p.tag||p.dev!==o.dev||p.doing!==(o.doing||0))){
    named=true;untag(p);p.doing=o.doing||0;p.tag=label(o.name,DOING[p.doing],p.dev=o.dev);scene.add(p.tag);
   }
   if(p.height!==(o.height||0))p.auto.raise(p.height=o.height||0);
   if(p.rims!==(o.rims||0)||p.rimStyle!==o.rimStyle||p.rimColor!==o.rimColor||p.offset!==(o.offset||0)||p.rearOffset!==o.rearOffset){p.auto.rims(p.rims=o.rims||0,p.rimStyle=o.rimStyle,p.rimColor=o.rimColor,p.offset=o.offset||0,p.rearOffset=o.rearOffset);refit(p)}
   const {x,z,dir}=o,{y,pitch,bank}=stance(x,z,dir),body=p.auto.group;
   // Nor does the network tell heights: over the roundabout they follow from the way it goes.
   Object.assign(p.fly,{x,z,dir,speed:o.speed});hop(p.fly,Math.min(dt,.1));
   p.auto.air=p.fly.air; // wheel spray follows the same jump as the visible car
   const up=p.fly.air?.y||0;
   const away=Math.hypot(x-camera.position.x,z-camera.position.z);
   // Drawn before its shaders are finished, it would stop the whole picture until they are.
   if(p.ready?.())p.ready=null;
   body.visible=away<300&&!p.ready;if(p.tag)p.tag.visible=away<220&&away>5;
   if(away>=300)continue;
   // Its far shape is made when it is first needed, a millisecond in a frame. A ghost is see-through, there every part would show.
   if(!o.ghost&&!p.ready){
    const was=!!p.far?.shown,far=isFar(away,camera.fov,was)||whole.far(away,was);
    if(far&&!p.far?.mesh&&!built){built=true;if(!p.far){p.one?.rest(true);p.far=Object.assign(farCar(p.auto),{worn:worn(p)});p.one?.rest(false)}if(p.far.work())p.farReady=prepare(p.far.mesh)}
    if(p.farReady?.())p.farReady=null;
    const small=far&&!p.farReady&&!!p.far?.mesh;
    if(small)p.one?.rest(true);
    p.far?.show(small);
    if(light){
     // On a phone a car close by is drawn as a few meshes and not as sixty, see one-car.js.
     if(small){if(p.one&&(p.parted=(p.parted||0)+dt)>PARTED){p.one.release();p.one=null}}
     else{
      p.parted=0;p.one??=oneCar(p.auto,prepare);p.one.rest(false);
      if(!far&&!p.one.joined&&!built){built=true;p.one.work(Math.min(1.5,left()))}
      p.one.update(dt);
     }
    }
   }
   body.position.set(x,y+.027+up,z);
   body.rotation.set(pitch+(p.fly.air?.pitch||0),-dir,bank,'YXZ');
   if(dt>0){
    // Only poses come over the network, so the lean follows from how they change.
    const k=1-Math.exp(-dt*6),side=o.speed*wrap(dir-p.dir)/dt,push=(o.speed-p.v)/dt;
    p.roll+=(clamp(-side*.008,-.08,.08)-p.roll)*k;p.pitch+=(clamp(push*.0045,-.045,.03)-p.pitch)*k;
    p.v=o.speed;p.dir=dir;p.auto.lean(p.roll,p.pitch+(p.fly.air?.lean||0),p.fly.air?.sag||0);
   }
   p.auto.update(dt,o.speed,o.steer,o.braking,false,o.hand?-o.speed:0,lampGlass());
   const size=clamp(away*.036,.3,4);
   const top=dimensions[o.kind]?.height??1.7;
   if(p.tag){p.tag.position.set(x,y+up+top+size*(.2+p.tag.userData.rows/2),z);p.tag.scale.set(size*p.tag.userData.aspect,size*p.tag.userData.rows,1)}
  }
  const still=eye.distanceToSquared(camera.position)<1e-4;eye.copy(camera.position);
  if(dt&&(next||making))build(next,still?STILL:near<CLOSE?NEAR:CALM);
 }
 return {update,expect,/** The model of a car, once it is built. */shape:id=>shown.get(id)?.auto,/** A film camera beside the road: no names, and nobody drives through the lens. */
  film(eye){for(const p of shown.values()){if(p.tag)p.tag.visible=false;const at=p.auto.group.position;if(Math.hypot(at.x-eye.x,at.z-eye.z)<8)p.auto.group.visible=false}},
  hide(value){for(const p of shown.values()){p.auto.group.visible=!value;if(p.tag)p.tag.visible=!value}}};
}
