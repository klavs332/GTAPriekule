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
import {pick,poor,touch} from './device.js';
import {DOING} from './net.js';
import {badgeLook} from './name-badge.js';
import {farCar,isFar,isFarthest,wholeCars} from './far-car.js';

// The plate over a car keeps its size on the screen, in CSS pixels like the panels of the HUD, and only gets a little smaller far away.
// A phone has less room: a smaller plate, and none for the cars far down the road.
const PLATE=touch?{dot:.76,least:.9,fade:85,end:110,words:0,name:40}:{dot:1,least:.8,fade:125,end:160,words:30,name:55};
// `words`: metres from the camera, closer than that it also says what the player is busy with. On a phone the colour has to do.
// `name`: further away than that only the arrow stays, so that the names do not cover each other and the road.
const HIGH=25,BOX=18,FINE=3; // the plate and the arrow under it, drawn with three dots to a unit
/** How large the plate is and how well it is seen from so far: share of the full size, and opacity. */
export const plateAt=away=>({size:1-(1-PLATE.least)*clamp((away-30)/80,0,1),seen:clamp((PLATE.end-away)/(PLATE.end-PLATE.fade),0,1)});
/** Opponents of the career come from somewhere, "Ilze no Pāvilostas". The first name is enough over the car. */
const shortName=o=>/^rival-/.test(o.id)?o.name.replace(/ no .*/,''):o.name;
const ON_ONE_WHEEL=.46; // radians: the others only learn that his front wheel is up
/**
 * The name over a car: a dark plate like the panels of the HUD with an arrow under it. The arrow of another player is blue as on the map
 * or in the colour of what he is busy with, `doing` ({text,color}), all others have a white one. `form`: 'words' writes that down as well, 'arrow' is the arrow alone.
 */
export function label(name,{doing=null,badge=null,player=false,form='name'}={}){
 const look=badgeLook(badge),c=document.createElement('canvas'),g=c.getContext('2d'),face='Bahnschrift,"Segoe UI",Roboto,sans-serif',font='600 13px '+face,small='600 11px '+face;
 const alone=form==='arrow',said=form==='words'&&doing?doing.text:'',pad=7;
 g.font=font;const own=Math.ceil(g.measureText(name).width);
 g.font=small;const more=said?Math.ceil(g.measureText(said).width)+6:0,sign=look?Math.ceil(g.measureText(look.text).width)+5:0;
 const w=alone?14:pad+sign+own+more+pad;
 c.width=w*FINE;c.height=HIGH*FINE;g.scale(FINE,FINE);g.textBaseline='middle';g.textAlign='left';
 if(!alone){
  g.fillStyle='#1a1716e0';g.beginPath();g.roundRect(0,0,w,BOX,4);g.fill();
  let x=pad;const write=(text,face,colour)=>{g.font=face;g.fillStyle=colour;g.fillText(text,x,BOX/2+.8)};
  if(look){write(look.text,small,look.over);x+=sign}
  write(name,font,'#f8fbfb');x+=own+6;
  if(said)write(said,small,doing.color);
 }
 g.beginPath();g.moveTo(w/2-5,BOX+1);g.lineTo(w/2+5,BOX+1);g.lineTo(w/2,HIGH-1);g.closePath();
 g.lineWidth=1.5;g.lineJoin='round';g.strokeStyle='#131111c0';g.stroke();
 g.fillStyle=doing?doing.color:player?'#57c7ff':'#f8fbfb';g.fill();
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,fog:false}));
 sprite.center.set(.5,0); // it stands on the roof and grows upwards
 sprite.renderOrder=6;sprite.userData.aspect=w/HIGH;return sprite;
}
/** Plain see-through materials for others, one for each: veil(material). `share` of the opacity stays. */
function veiler(share){
 const veils=new Map();
 return m=>{
  if(veils.has(m))return veils.get(m);
  const flat=m.isMeshBasicMaterial,ghost=new (flat?T.MeshBasicMaterial:T.MeshPhongMaterial)({name:m.name,map:m.map||null,side:m.side,opacity:m.opacity*share,transparent:true,forceSinglePass:true,blending:m.blending,depthWrite:m.depthWrite});
  // The same objects, so that the brake lamps still light up.
  ghost.color=m.color;if(!flat){ghost.defines={NO_SNOW:1};if(m.emissive)ghost.emissive=m.emissive}
  veils.set(m,ghost);return ghost;
 };
}
// Windows that work out their own opacity would stay dark.
const pane=m=>m.transparent&&m.userData.finish;
/**
 * Makes a finished car see-through: the player's own best run. Every part gets a plain material of its colour. Paint, tyres and lamps have shaders of their own,
 * and a see-through thing needs another one of each: up to 29 for this one car, just when the race begins. These few do for the ghost of any car.
 */
export function haunt(group){
 const veil=veiler(.35);
 group.traverse(o=>{
  if(!o.isMesh)return;
  o.castShadow=o.receiveShadow=false;
  const list=[].concat(o.material);
  if(list.some(pane))o.visible=false;
  o.material=Array.isArray(o.material)?list.map(veil):veil(o.material);
 });
}
/**
 * A car that has just been put back on the course is see-through for as long as nobody hits it, see spare() in contact.js. Call it in every frame:
 * `on` is whether it should be now. The plain materials are those of the ghost, so their shaders are mostly there already; until they are the car
 * stays as it was, and afterwards every part gets its own material back. Returns whether it is see-through.
 */
export function fade(auto,on,prepare){
 let v=auto.faded;
 if(!on){
  if(v){auto.faded=null;if(v.on)for(const p of v.parts){p.o.material=p.own;p.o.castShadow=p.cast}}
  return false;
 }
 if(!v){
  const veil=veiler(.35),none=new T.MeshBasicMaterial({visible:false}),parts=[],shapes=[];
  auto.group.traverse(o=>{
   // The soft shadow and the light on the road below it stay, the one from the sun goes: behind him everything would be dark.
   if(!o.isMesh||o.userData.contactShadow||o.userData.underglow)return;
   const own=o.material,list=[].concat(own).map(m=>pane(m)?none:veil(m)),thin=Array.isArray(own)?list:list[0];
   parts.push({o,own,thin});
   if(list.some(m=>m!==none))shapes.push(Object.create(o,{material:{value:thin},children:{value:[]}}));
  });
  v=auto.faded={parts,on:false,ready:prepare({visible:true,children:[],traverse:f=>shapes.forEach(f),traverseVisible(){}},false)};
 }
 if(!v.on&&v.ready()){v.on=true;for(const p of v.parts){p.own=p.o.material;p.o.material=p.thin;p.cast=p.o.castShadow;p.o.castShadow=false}}
 return v.on;
}
// The far shape knows only the rims it was made with: with others it is made again.
const worn=p=>[p.rims,p.rimStyle,p.rimColor,p.offset,p.rearOffset].join('|');
const refit=p=>{if(p.far&&p.far.worn!==worn(p)){p.far.show(false);p.far.dispose();p.far=p.farReady=null}};
const looks=o=>[o.kind,o.color,o.plate,o.rust||0,!!o.ghost,o.neon,o.livery,!!o.police,o.kit,o.stickers].join('|');
// Finished models kept for the next race, and for the car that has just gone out of sight and often comes back.
// The weakest phone has no memory to spare.
const KEEP=poor?0:pick(1,3,6);
// A new car takes a tenth of a second to build, on a phone much longer. It is made in small steps, so many milliseconds in a frame:
// while driving, for a car that is close already, and while the camera stands still, as before a start.
const CALM=3,NEAR=5,STILL=10,CLOSE=90;
/**
 * Simplified cars of the other players, with their names overhead. `prepare(group)` starts building the
 * shaders of a new model and returns a function that tells whether they are there.
 */
export function peers(scene,prepare=()=>()=>true){
 const shown=new Map(),spare=new Map(),eye=new T.Vector3(),whole=wholeCars(); // spare: looks -> [model]
 let expected=[],timer=0,making=null,fresh=''; // the one car being built, {key,work}, and the looks of the last one until somebody has it
 function*make(o){
  const auto=yield*carSteps(o.kind,{remote:true,color:o.color,plate:o.plate,rust:o.rust,neon:o.neon,kit:o.kit,livery:o.livery,stickers:o.stickers,patrol:!!o.police&&!o.unmarked,height:o.height,rims:o.rims,rimStyle:o.rimStyle,rimColor:o.rimColor,offset:o.offset,rearOffset:o.rearOffset});
  if(o.ghost)haunt(auto.group);
  auto.group.rotation.order='YXZ';
  auto.group.userData.whose='citi';return {auto,ready:prepare(auto.group)};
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
 /** Cars that will soon be on the road, {kind,color,plate,livery,kit,rust,ghost}: built one after the other while a menu is open. */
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
   timer=setTimeout(next,12);
  };
  // Prepare one at a time after the bytes arrive. A different card
  // cancels the work, and the Start button can retry a broken request.
  Promise.all(missing.map(o=>loadCar(o.kind))).then(()=>{
   if(expected===list)timer=setTimeout(next,60);
  }).catch(()=>{});
 }
 /** Is one of the expected cars still being built, or would the card stop the picture for it when it comes into sight? */
 function awaits(){
  const count=new Map();
  for(const o of expected){
   const key=looks(o),n=(count.get(key)||0)+1;count.set(key,n);
   let done=0;for(const m of spare.get(key)||[])if(!m.ready)done++;for(const p of shown.values())if(p.key===key&&!p.ready)done++;
   if(done<n)return true;
  }
  return false;
 }
 function untag(p){if(!p.tag)return;scene.remove(p.tag);p.tag.material.map.dispose();p.tag.material.dispose();p.tag=null}
 function drop(id){
  const p=shown.get(id);shown.delete(id);fade(p.auto,false);
  scene.remove(p.auto.group);untag(p);
  p.far?.show(false);put(p.key,{auto:p.auto,ready:p.ready,far:p.far,farReady:p.farReady});trim();
 }
 /** `tall` is the height of the picture on the page, in CSS pixels. */
 function update(dt,list,camera,tall=1080){
  const present=new Set(list.map(p=>p.id));
  for(const id of [...shown.keys()])if(!present.has(id))drop(id);
  let built=false,named=false,next=null,near=Infinity,rough=null;
  const dot=2*Math.tan(camera.fov*Math.PI/360)/tall; // one CSS pixel, seen from a metre away
  whole.clear();const view=camera.matrixWorld.elements;
  for(const o of list){
   const p=shown.get(o.id),dx=o.x-camera.position.x,dz=o.z-camera.position.z;
   // Not those behind the camera: they are not drawn.
   if(p&&!o.ghost&&dx*view[8]+dz*view[10]<3)whole.add(Math.sqrt(dx*dx+dz*dz),!!p.far?.shown);
  }
  for(const o of list){
   let p=shown.get(o.id);
   if(!p||p.kind!==o.kind||p.name!==o.name||p.color!==o.color||p.plate!==o.plate||p.rust!==o.rust||p.neon!==o.neon||p.kit!==o.kit){
    const key=looks(o);
    if(p?.key===key){Object.assign(p,{name:o.name,color:o.color,plate:o.plate,rust:o.rust,neon:o.neon,kit:o.kit});untag(p)} // only the name is new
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
      p={key,kind:o.kind,name:o.name,color:o.color,plate:o.plate,rust:o.rust,neon:o.neon,kit:o.kit,v:o.speed,dir:o.dir,fly:{},roll:0,pitch:0,...model,doing:0,tag:null};
      p.height=o.height||0;p.auto.raise(p.height,true);p.auto.rims(p.rims=o.rims||0,p.rimStyle=o.rimStyle,p.rimColor=o.rimColor,p.offset=o.offset||0,p.rearOffset=o.rearOffset);refit(p);
      scene.add(p.auto.group);shown.set(o.id,p);
     }
     if(!p)continue;
    }
   }
   // One name a frame: each is a picture of its own. A still picture gets all of them.
   // A form lasts a little longer than it begins, so that it does not flicker at the border.
   const doing=o.doing||0,off=Math.hypot(o.x-camera.position.x,o.z-camera.position.z);
   const form=off>PLATE.name-(p.form==='arrow'?5:0)?'arrow':doing&&off<PLATE.words+(p.form==='words'?5:0)?'words':'name';
   if((!named||!dt)&&(!p.tag||p.badge!==o.badge||p.doing!==doing||p.form!==form)){
    named=true;untag(p);p.doing=doing;p.badge=o.badge;p.form=form;
    p.tag=label(shortName(o),{doing:DOING[doing],badge:o.badge,player:typeof o.id==='number',form});scene.add(p.tag);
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
   body.visible=away<300&&!p.ready;if(p.tag)p.tag.visible=away<PLATE.end&&away>5;
   if(away>=300)continue;
   const thin=!p.ready&&fade(p.auto,!!o.spared&&!o.ghost,prepare);
   // Its far shape is made when it is first needed, a millisecond in a frame. A ghost is see-through, there every part would show.
   if(thin)p.far?.show(false);
   else if(!o.ghost&&!p.ready){
    const was=!!p.far?.shown,far=isFar(away,camera.fov,was)||whole.far(away,was);
    if(far&&!p.far?.mesh&&!built){built=true;p.far??=Object.assign(farCar(p.auto),{worn:worn(p)});if(p.far.work())p.farReady=prepare(p.far.mesh)}
    if(p.farReady?.())p.farReady=null;
    if(p.far?.mesh&&!p.far.done&&isFarthest(away+12,camera.fov)&&(!rough||away<rough.away))rough={far:p.far,away};
    p.far?.show(far&&!p.farReady,isFarthest(away,camera.fov,!!p.far.coarse));
   }
   body.position.set(x,y+.027+up,z);
   body.rotation.set(pitch+(p.fly.air?.pitch||0),-dir,bank,'YXZ');
   if(dt>0){
    // Only poses come over the network, so the lean follows from how they change.
    const k=1-Math.exp(-dt*6),side=o.speed*wrap(dir-p.dir)/dt,push=(o.speed-p.v)/dt;
    p.roll+=(clamp(-side*.008,-.08,.08)-p.roll)*k;p.pitch+=(clamp(push*.0045,-.045,.03)-p.pitch)*k;
    p.v=o.speed;p.dir=dir;p.auto.lean(p.roll,p.pitch+(p.fly.air?.lean||0),p.fly.air?.sag||0,p.nose=(p.nose||0)+((o.kind==='vespa70'&&o.tune?.konuss?ON_ONE_WHEEL:0)-(p.nose||0))*k);
   }
   p.auto.update(dt,o.speed,o.steer,o.braking,false,o.burns?o.spin:o.hand?-o.speed:0,lampGlass());
   if(p.tag?.visible){
    const top=y+up+(dimensions[o.kind]?.height??1.7),depth=-((x-camera.position.x)*view[8]+(top-camera.position.y)*view[9]+(z-camera.position.z)*view[10]);
    const {size,seen}=plateAt(away),high=HIGH*PLATE.dot*size*dot*Math.max(depth,3);
    p.tag.material.opacity=seen;p.tag.position.set(x,top+.12+high*.3,z);p.tag.scale.set(high*p.tag.userData.aspect,high,1);
   }
  }
  const still=eye.distanceToSquared(camera.position)<1e-4;eye.copy(camera.position);
  if(dt&&(next||making))build(next,still?STILL:near<CLOSE?NEAR:CALM);
  // The coarse shapes come last: until then a car far away is seen in its second level.
  else if(rough&&!built)rough.far.shrink(still?4:1);
 }
 return {update,expect,awaits,/** The model of a car, once it is built. */shape:id=>shown.get(id)?.auto,/** A film camera beside the road: no names, and nobody drives through the lens. */
  film(eye){for(const p of shown.values()){if(p.tag)p.tag.visible=false;const at=p.auto.group.position;if(Math.hypot(at.x-eye.x,at.z-eye.z)<8)p.auto.group.visible=false}},
  hide(value){for(const p of shown.values()){p.auto.group.visible=!value;if(p.tag)p.tag.visible=!value}}};
}
