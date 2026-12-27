// A car of another player or opponent far down the street. Close by it is 50 to 85 meshes, 19 of them in the wheels, and each is
// a draw call of its own. From afar its paint, windows and lamps stay as they are, and everything else is one mesh in plain colours.
import * as T from 'three';
import {basic,pick,poor} from './device.js';

// Metres from the camera, in the usual view. At this distance the whole car is about 30 pixels high.
// A phone waits for its processor, and a car close by is seven times as many draw calls: there it is twice as high.
const FAR=basic?0:poor?14:pick(16,38,50,75),BACK=pick(2,4,4);
// So many cars at most are whole at the same time, the closest ones: at the start of a race all of them stand together.
const WHOLE=poor?1:pick(2,Infinity,Infinity);
const RUBBER=new T.Color(0x141517),NUMBER=new T.Color(0xc9ccc7),EMBLEM=new T.Color(0x70767a);
const plain=Math.tan(25.5*Math.PI/180);

/** Whether a car `away` metres from the camera is seen as a far one. `was`: it is one already, so that it does not go to and fro. */
export const isFar=(away,fov,was)=>away*Math.tan(fov*Math.PI/360)/plain>FAR-(was?BACK:0);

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
/** What becomes of a mesh in the far car: it stays 'own', becomes part of the 'one' mesh or is left 'out'. */
function fate(o,wheel){
 const m=known(o.material),tri=count(o.geometry);
 if(Array.isArray(m)||o.userData.contactShadow||o.userData.underglow)return 'own';
 if(wheel)return m.transparent||/hardware|rotor|caliper/.test(o.name+m.name)?'out':'one';
 if(m.userData.plate)return 'one';
 if(m.transparent)return m.name==='glass'||m.map&&!m.isMeshBasicMaterial?'own':'out'; // clear lenses and badges
 if(o.castShadow||/^(paint|tail|lamp|blinker)$/.test(m.name)||m.map&&!m.isMeshBasicMaterial&&tri>300)return 'own';
 // The glass of the lamps is white, its colour comes from the shader.
 return m.name==='badge'?'out':!m.map&&m.color?.getHex()===0xffffff&&m.customProgramCacheKey()!==PLAIN?'own':'one';
}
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
 for(const [g,{elements:e},{r,g:green,b}] of parts){
  const {position:p,normal:q}=g.attributes,count=p.count,ix=g.index,all=(ix||p).count,f=turn.setFromMatrix4(matrix.fromArray(e)).invert().transpose().elements;
  // Most of them are plain lists. Reading those directly takes a fraction of the time.
  const P=p.array,Q=q.array,direct=!p.isInterleavedBufferAttribute&&!p.normalized&&!q.isInterleavedBufferAttribute&&!q.normalized;
  const R=byte(r),G=byte(green),B=byte(b);
  for(let i=0;i<count;i++){
   const x=direct?P[i*3]:p.getX(i),y=direct?P[i*3+1]:p.getY(i),z=direct?P[i*3+2]:p.getZ(i),u=direct?Q[i*3]:q.getX(i),v=direct?Q[i*3+1]:q.getY(i),w=direct?Q[i*3+2]:q.getZ(i),a=(o+i)*3,c=(o+i)*4;
   pos[a]=e[0]*x+e[4]*y+e[8]*z+e[12];pos[a+1]=e[1]*x+e[5]*y+e[9]*z+e[13];pos[a+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
   const X=f[0]*u+f[3]*v+f[6]*w,Y=f[1]*u+f[4]*v+f[7]*w,Z=f[2]*u+f[5]*v+f[8]*w,l=Math.sqrt(X*X+Y*Y+Z*Z)||1;
   nor[c]=slope(X/l);nor[c+1]=slope(Y/l);nor[c+2]=slope(Z/l);rgb[c]=R;rgb[c+1]=G;rgb[c+2]=B;rgb[c+3]=255;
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
/** What meshes must have in common to become one that looks the same: null for those that stay alone. */
const alike=o=>Array.isArray(o.material)||o.isInstancedMesh||o.children.length||o.customDepthMaterial||!['normal,position','cavity,normal,position'].includes(Object.keys(o.geometry.attributes).sort().join())?null
 :[o.material.uuid,!!o.geometry.attributes.cavity,o.castShadow,o.receiveShadow,o.renderOrder].join();
/**
 * The far shape of `auto` from makeCar. It takes some milliseconds, so work(ms) is called in every frame until it returns true.
 * `mesh` is then the new part, for its shaders, and show(on) changes between the two. The meshes it stands for are only taken
 * off the camera's layer. `round` is for the player's own car: its wheels go on turning, and what gets dents stays by itself. Whoever shows and hides them for another reason knows nothing about it.
 */
export function farCar(auto,round=false){
 const {chassis,wheels}=auto,parts=[],gone=[],kin=new Map(),own=new Set(wheels.map(w=>w.pivot)),back=new T.Matrix4();
 auto.group.updateMatrixWorld(true);back.copy(chassis.matrixWorld).invert();
 const walk=(o,wheel)=>{
  if(!o.visible&&!wheel)return;
  // Wheels that turn stay as they are, only what is behind the spokes is left out.
  if(round&&own.has(o)){o.traverse(p=>{if(p.isMesh&&fate(p,true)==='out')gone.push(p)});return}
  wheel||=own.has(o);
  if(o.isMesh){
   const what=round&&known(o.material).userData?.plate?'own':fate(o,wheel);
   if(what!=='own')gone.push(o);
   else if(!wheel&&!round){const key=alike(o);if(key)kin.has(key)?kin.get(key).push(o):kin.set(key,[o])}
   if(what==='one')parts.push([o.geometry,back.clone().multiply(o.matrixWorld),colourOf(o,wheel)]);
  }
  for(const c of o.children)walk(c,wheel);
 };
 walk(auto.group,false);
 // Doors and windows of some cars are a mesh for every piece. Those of one material are drawn as one.
 const groups=[...kin.values()].filter(list=>list.length>1);for(const list of groups)gone.push(...list);
 const jobs=[parts,...groups.map(list=>list.map(o=>[o.geometry,back.clone().multiply(o.matrixWorld),NUMBER]))],made=[];
 const masks=gone.map(o=>o.layers.mask);let steps=null,far=false;
 const finished=()=>made.length===jobs.length;
 return {get mesh(){return finished()?made[0]:null},get shown(){return far},
  work(ms=1){
   const end=performance.now()+ms;
   while(!finished()){
    const {done,value}=(steps??=join(jobs[made.length])).next();
    if(done){
     const like=groups[made.length-1]?.[0],mesh=new T.Mesh(value,like?like.material:dull());steps=null;
     mesh.name=like?'far '+like.material.name:'far car';mesh.castShadow=like?like.castShadow:true;mesh.receiveShadow=!!like?.receiveShadow;mesh.renderOrder=like?.renderOrder||0;
     mesh.userData.moves=true; // else its shadow is drawn into the map of the standing town, see light.js
     mesh.matrixAutoUpdate=false;mesh.layers.mask=0;made.push(mesh);chassis.add(mesh);
    }else if(performance.now()>end)return false;
   }
   return true;
  },
  show(on){if(!finished()||on===far)return;far=on;for(const m of made)m.layers.mask=on?1:0;gone.forEach((o,i)=>o.layers.mask=on?0:masks[i])},
  /** Before the car itself: the materials belong to others. */
  dispose(){for(const m of made){chassis.remove(m);m.geometry.dispose()}}};
}
