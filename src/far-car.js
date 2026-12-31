// A car of another player or opponent far down the street. Close by it is 50 to 85 meshes, 19 of them in the wheels, and each is
// a draw call of its own. From afar its paint, windows and lamps stay as they are, and everything else is one mesh in plain colours.
// Farther still only the lamps and painted pictures stay: the rest is one coarse mesh, a sixth of the triangles. Both are made
// from whatever makeCar gives, so every new car has all three levels by itself.
import * as T from 'three';
import {coarse} from './coarse.js';
import {basic,part} from './device.js';
const {pick,poor}=part('auto');

// Metres from the camera, in the usual view. At this distance the whole car is about 30 pixels high.
// A phone waits for its processor, and a car close by is seven times as many draw calls: there it is twice as high.
const FAR=basic?0:poor?14:pick(16,38,50,75),BACK=pick(2,4,4);
// From here on it is the coarse one, made on a grid of CELL metres: about a point of the picture.
const FARTHEST=pick(25,60,90,140),CELL=.07;
// So many cars at most are whole at the same time, the closest ones: at the start of a race all of them stand together.
const WHOLE=poor?1:pick(2,Infinity,Infinity);
const RUBBER=new T.Color(0x141517),NUMBER=new T.Color(0xc9ccc7),EMBLEM=new T.Color(0x70767a);
const plain=Math.tan(25.5*Math.PI/180);

/** Whether a car `away` metres from the camera is seen as a far one. `was`: it is one already, so that it does not go to and fro. */
export const isFar=(away,fov,was)=>away*Math.tan(fov*Math.PI/360)/plain>FAR-(was?BACK:0);

export const isFarthest=(away,fov,was)=>away*Math.tan(fov*Math.PI/360)/plain>FARTHEST-(was?BACK:0);

/** Which cars may be whole in this frame. Call add() for every car the camera can see, then far() for each. One that is whole keeps its place until another is clearly closer. */
export function wholeCars(most=WHOLE){
 let first=Infinity,second=Infinity;const rank=(away,was)=>was?away:away-2;
 return {
  clear(){first=second=Infinity},
  add(away,was){const r=rank(away,was);if(r<first){second=first;first=r}else if(r<second)second=r},
  far:(away,was)=>most<3&&rank(away,was)>(most===1?first:second)
 };
}

const PLAIN=new T.Material().customProgramCacheKey();
/** On a phone a car near by has other materials, see plain-car.js. */
const known=m=>m.userData?.base||m;
const count=g=>(g.index||g.attributes.position).count/3;
/** Its plain colour. The spokes of a wheel leave gaps and shade each other, which a colour alone does not know. */
const colourOf=({material,geometry:g},wheel,m=known(material))=>m.map?wheel?RUBBER:m.userData.plate?NUMBER:EMBLEM:wheel?m.color.clone().multiplyScalar(.6):m.color;
const PANES=/^(glass|windscreen|tinted)$/;
/** The windows of three cars are known only by the name of the mesh, 'cabin glass'. */
const isPane=(o,m)=>PANES.test(m.name||o.name.split(' ').pop());
/** What becomes of a mesh in the far car: it stays 'own', becomes part of the 'one' mesh or is left 'out'. */
function fate(o,wheel){
 const m=known(o.material),tri=count(o.geometry);
 if(Array.isArray(m)||o.userData.contactShadow||o.userData.underglow)return 'own';
 if(wheel)return m.transparent||/hardware|rotor|caliper/.test(o.name+m.name)?'out':'one';
 if(m.userData.plate)return 'one';
 if(m.transparent)return isPane(o,m)||m.map&&!m.isMeshBasicMaterial?'own':'out'; // clear lenses and badges
 if(o.castShadow||/^(paint|tail|lamp|blinker)$/.test(m.name)||m.map&&!m.isMeshBasicMaterial&&tri>300)return 'own';
 // The glass of the lamps is white, its colour comes from the shader.
 return m.name==='badge'?'out':!m.map&&m.color?.getHex()===0xffffff&&m.customProgramCacheKey()!==PLAIN?'own':'one';
}
const FRONT=/headlight|reflector/,SEEN=/^body (?!floor)|mirror|stop/,light=c=>c?.2126*c.r+.7152*c.g+.0722*c.b:0;
/**
 * What the player's own car keeps although a far one does without: whatever casts its shadow (also windows without a name) and the plates.
 * Unless it is the simplest graphics also all that he can see of it from behind: only what lies `inside`, under it or at its front becomes one.
 */
const kept=(o,inside,m=known(o.material))=>o.castShadow||m.userData?.plate||!basic&&!inside&&!FRONT.test(o.name+m.name)&&(!!m.map||m.name==='badge'||SEEN.test(o.name)||/^(stop|mirror)$/.test(m.name)||m.transparent||m.shininess>=60||light(m.color)>.2);
const PANE=new T.Color(0x22364a),SKY=new T.Color(0xa9bccb); // the coarse car mirrors nothing, so its paint has some of the sky in it
/** Whether a mesh that is its own far away stays so in the coarse car: what shines, and paint with a picture on it. */
const stays=(o,m=known(o.material))=>Array.isArray(m)||o.userData.contactShadow||o.userData.underglow||!!m.map||!!m.userData.dressed
 ||/^(tail|lamp|blinker)/.test(m.name)||!m.name&&!m.transparent&&m.color?.getHex()===0xffffff&&m.customProgramCacheKey()!==PLAIN;
let cloth;
/** The material of the one mesh, the same for all cars. */
const dull=()=>cloth??=Object.assign(new T.MeshPhongMaterial({vertexColors:true,shininess:12,specular:0x161616,side:T.DoubleSide}),{defines:{NO_SNOW:1}});
const byte=v=>v>=1?255:v<=0?0:Math.round(v*255),slope=v=>v>=1?32767:v<=-1?-32767:Math.round(v*32767);
/** One geometry of [[geometry,matrix,colour]], a part at each step. */
function*join(parts){
 let n=0,m=0;for(const [g] of parts){n+=g.attributes.position.count;m+=(g.index||g.attributes.position).count}
 const cavity=parts[0]?.[0].attributes.cavity&&parts.every(([g])=>g.attributes.cavity)?new Uint8Array(n):null;
 const pos=new Float32Array(n*3),nor=new Int16Array(n*4),rgb=new Uint8Array(n*4),index=n>65535?new Uint32Array(m):new Uint16Array(m),turn=new T.Matrix3();
 let o=0,k=0;
 for(const [g,{elements:e},{r,g:green,b},tinted] of parts){
  const {position:p,normal:q,color:tint}=g.attributes,own=tinted&&tint,count=p.count,ix=g.index,all=(ix||p).count,f=turn.setFromMatrix4(matrix.fromArray(e)).invert().transpose().elements;
  // Most of them are plain lists. Reading those directly takes a fraction of the time.
  const P=p.array,Q=q.array,direct=!p.isInterleavedBufferAttribute&&!p.normalized&&!q.isInterleavedBufferAttribute&&!q.normalized;
  const R=byte(r),G=byte(green),B=byte(b);
  for(let i=0;i<count;i++){
   const x=direct?P[i*3]:p.getX(i),y=direct?P[i*3+1]:p.getY(i),z=direct?P[i*3+2]:p.getZ(i),u=direct?Q[i*3]:q.getX(i),v=direct?Q[i*3+1]:q.getY(i),w=direct?Q[i*3+2]:q.getZ(i),a=(o+i)*3,c=(o+i)*4;
   pos[a]=e[0]*x+e[4]*y+e[8]*z+e[12];pos[a+1]=e[1]*x+e[5]*y+e[9]*z+e[13];pos[a+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
   const X=f[0]*u+f[3]*v+f[6]*w,Y=f[1]*u+f[4]*v+f[7]*w,Z=f[2]*u+f[5]*v+f[8]*w,l=Math.sqrt(X*X+Y*Y+Z*Z)||1;
   nor[c]=slope(X/l);nor[c+1]=slope(Y/l);nor[c+2]=slope(Z/l);rgb[c]=own?byte(r*tint.getX(i)):R;rgb[c+1]=own?byte(green*tint.getY(i)):G;rgb[c+2]=own?byte(b*tint.getZ(i)):B;rgb[c+3]=255;
  }
  if(cavity)cavity.set(g.attributes.cavity.array,o);
  if(ix){const I=ix.array;for(let i=0;i<all;i++)index[k++]=o+I[i]}else for(let i=0;i<all;i++)index[k++]=o+i;
  o+=count;yield;
 }
 const made=new T.BufferGeometry();made.setIndex(new T.BufferAttribute(index,1));
 made.setAttribute('position',new T.BufferAttribute(pos,3));made.setAttribute('normal',new T.BufferAttribute(nor,4,true));made.setAttribute('color',new T.BufferAttribute(rgb,4,true));
 if(cavity)made.setAttribute('cavity',new T.BufferAttribute(cavity,1,true));
 return made;
}
const matrix=new T.Matrix4();
const everywhere=T.Object3D.prototype.updateMatrixWorld;
/** The same as in three.js, only for the children that awake() returns. */
function place(force){
 if(this.matrixAutoUpdate)this.updateMatrix();
 if(this.matrixWorldNeedsUpdate||force){
  if(this.parent)this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix);else this.matrixWorld.copy(this.matrix);
  this.matrixWorldNeedsUpdate=false;force=true;
 }
 const list=this.awake();for(let i=0;i<list.length;i++)list[i].updateMatrixWorld(force);
}
/**
 * three.js goes through all 50 to 120 parts of every car several times a picture and works out where each one is, also when only five of
 * them are drawn. The branches of `group` where nothing is on any layer are left out until renew() or whole(). Whatever is put on the car
 * or taken off it meanwhile makes it whole until the next renew(). What is only hidden stays, as it may be shown again at any time.
 */
function pruned(group){
 let cut=[],stale=false;const heard=new Set(),aims=new Set();
 const whole=()=>{for(const {o} of cut){o.awake=undefined;o.updateMatrixWorld=everywhere;o.matrixWorldNeedsUpdate=true}cut=[];stale=false};
 const stir=()=>{stale=true;for(const {o} of cut)o.matrixWorldNeedsUpdate=true};
 function shows(o){
  if(!heard.has(o)){heard.add(o);o.addEventListener('childadded',stir);o.addEventListener('childremoved',stir)}
  const all=o.children,some=[];for(const c of all)if(shows(c))some.push(c);
  if(some.length<all.length&&o.updateMatrixWorld===everywhere)cut.push({o,all,some});
  return some.length>0||aims.has(o)||o.layers.mask!==0&&o.type!=='Group'&&o.type!=='Object3D';
 }
 return {whole,get stale(){return stale},
  renew(){
   whole();group.traverse(o=>{if(o.isLight&&o.target)aims.add(o.target)});shows(group);
   // While first-draws.js draws the parts one by one it takes their children away.
   for(const {o,all,some} of cut){o.awake=()=>stale||o.children!==all?o.children:some;o.updateMatrixWorld=place}
  },
  drop(){whole();for(const o of heard){o.removeEventListener('childadded',stir);o.removeEventListener('childremoved',stir)}heard.clear()}};
}
/** What meshes must have in common to become one that looks the same: null for those that stay alone. */
const alike=o=>Array.isArray(o.material)||o.isInstancedMesh||o.children.length||o.customDepthMaterial||!['normal,position','cavity,normal,position'].includes(Object.keys(o.geometry.attributes).sort().join())?null
 :[o.material.uuid,!!o.geometry.attributes.cavity,o.castShadow,o.receiveShadow,o.renderOrder].join();
/**
 * The far shape of `auto` from makeCar. It takes some milliseconds, so work(ms) is called in every frame until it returns true.
 * `mesh` is then the new part, for its shaders, and show(on) changes between the two. The meshes it stands for are only taken
 * off the camera's layer. `round` is for the player's own car: its wheels go on turning, and what gets dents stays by itself. Whoever shows and hides them for another reason knows nothing about it.
 */
export function farCar(auto,round=false){
 const {chassis,wheels}=auto,parts=[],gone=[],rough=[],alone=[],lights=[],kin=new Map(),own=new Set(wheels.map(w=>w.pivot)),back=new T.Matrix4();
 auto.group.updateMatrixWorld(true);back.copy(chassis.matrixWorld).invert();
 const walk=(o,wheel,inside)=>{
  if(!o.visible&&!wheel)return;
  // Wheels that turn stay as they are, only what is behind the spokes is left out. So does the handlebar of the Vespa.
  if(round&&o.userData.turns)return;
  if(round&&own.has(o)){o.traverse(p=>{if(p.isMesh&&fate(p,true)==='out')gone.push(p)});return}
  wheel||=own.has(o);inside||=o===auto.cabinGroup;
  if(o.isMesh){
   const what=round&&kept(o,inside)?'own':fate(o,wheel);
   if(what!=='own')gone.push(o);
   else if(!wheel&&!round){const key=alike(o);if(key)kin.has(key)?kin.get(key).push(o):kin.set(key,[o])}
   const at=what==='out'?null:back.clone().multiply(o.matrixWorld),m=known(o.material);
   if(what==='one')parts.push([o.geometry,at,colourOf(o,wheel),m.vertexColors]);
   if(!round&&what==='own'&&stays(o)&&!o.userData.contactShadow)lights.push(o);
   if(!round&&what==='one')rough.push(parts.at(-1));
   else if(!round&&what==='own'&&!stays(o)){alone.push(o);const pane=isPane(o,m)||m.transparent;rough.push([o.geometry,at,pane?PANE:m.color.clone().lerp(SKY,.07),!pane&&m.vertexColors,pane?.03:0])}
  }
  for(const c of o.children)walk(c,wheel,inside);
 };
 walk(auto.group,false,false);
 // Doors and windows of some cars are a mesh for every piece. Those of one material are drawn as one.
 const groups=[...kin.values()].filter(list=>list.length>1);for(const list of groups)gone.push(...list);
 const jobs=[parts,...groups.map(list=>list.map(o=>[o.geometry,back.clone().multiply(o.matrixWorld),NUMBER]))],made=[];
 const masks=gone.map(o=>o.layers.mask),lone=alone.filter(o=>!gone.includes(o)),aside=lone.map(o=>o.layers.mask),shining=lights.filter(o=>!gone.includes(o)),lit=shining.map(o=>o.layers.mask);let steps=null,level=0,last=null,making=null;
 const finished=()=>made.length===jobs.length,branches=pruned(auto.group);
 return {/** So many draw calls fewer. */saves:gone.length-jobs.length,get mesh(){return finished()?made[0]:null},get shown(){return level>0},get coarse(){return level===2},get done(){return !!last||!rough.length},
  /** After work(): the coarse shape, also some milliseconds. True when there is nothing left to do. */
  shrink(ms=1){
   const end=performance.now()+ms;
   while(!last&&rough.length){
    const {done,value}=(making??=coarse(rough,CELL)).next();
    if(done){
     last=new T.Mesh(value,dull());last.name='coarse car';last.castShadow=last.userData.moves=true;last.matrixAutoUpdate=false;last.layers.mask=0;chassis.add(last);making=null;
    }else if(performance.now()>end)return false;
   }
   return true;
  },
  work(ms=1){
   const end=performance.now()+ms;
   while(!finished()){
    const {done,value}=(steps??=join(jobs[made.length])).next();
    if(done){
     const like=groups[made.length-1]?.[0],mesh=new T.Mesh(value,like?like.material:dull());steps=null;
     mesh.name=like?'far '+like.material.name:'far car';mesh.castShadow=like?like.castShadow:!round;mesh.receiveShadow=like?like.receiveShadow:round; // nothing of his own car that becomes one casts a shadow of its own
     mesh.renderOrder=like?.renderOrder||0;
     mesh.userData.moves=true; // else its shadow is drawn into the map of the standing town, see light.js
     mesh.matrixAutoUpdate=false;mesh.layers.mask=0;made.push(mesh);chassis.add(mesh);
    }else if(performance.now()>end)return false;
   }
   return true;
  },
  /** `farthest` is the coarse one, as soon as it is there. `bare`: without its lamps and pictures too, so with no shader of its own at all. */
  show(on,farthest=false,bare=false){
   const to=!on?0:farthest&&last?bare?3:2:1;if(!finished()||to===level&&!(to&&branches.stale))return;
   if(!to!==!level)gone.forEach((o,i)=>o.layers.mask=to?0:masks[i]);
   made.forEach((m,i)=>m.layers.mask=to===1||to===2&&i&&stays(groups[i-1][0])?1:0);
   lone.forEach((o,i)=>o.layers.mask=to>1?0:aside[i]);shining.forEach((o,i)=>o.layers.mask=to>2?0:lit[i]);if(last)last.layers.mask=to>1?1:0;level=to;
   if(to)branches.renew();else branches.whole();
  },
  /** Before the car itself: the materials belong to others. */
  dispose(){branches.drop();for(const m of last?[...made,last]:made){chassis.remove(m);m.geometry.dispose()}}};
}
