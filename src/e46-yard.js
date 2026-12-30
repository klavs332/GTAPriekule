// Three BMW E46 in the drive of Baznīcas iela 16: a black saloon, a blue saloon and a touring as grey as
// a zinc bucket, one behind the other, as the drive is only 3.7 m wide. Close by they are the finished models of cars.js, put
// together anew: whatever never moves on a car is one mesh a material, and all share shapes and materials.
// Farther away the shapes of the other cars in the yards stand in for them. The stripped saloon
// behind the house uses their panels but has its own visibility range, even on a phone.
import * as T from 'three';
import {available} from './car-assets.js';
import {carSteps} from './cars.js';
import {gradual,left} from './steps.js';
import {strippedE46} from './e46-shell.js';
import {bmwPlate} from './bmw-details.js';
import {COARSE,homeCar,homeFinish} from './parked.js';
import {stance} from './cushion.js';
import {registerFences} from './town.js';
import {claim} from './clear.js';
import {winter} from './season.js';
import {pick,poor,touch} from './device.js';
import {simplify} from './plain-car.js';

const BLACK='#0b0c0e',BLUE='#1c4384',ZINC='#8b9296',HALF=.8665,FRONT=2.11;
// Metres along the drive from the middle of Baznīcas iela and to the west of its axis. `turn` is how
// crooked the car stands. The touring was backed in, so that its tailgate opens towards the shed.
const [X,Z]=[44.36,-383.48],WAY=Math.PI-Math.atan2(48.06-44.36,383.48-361.06);
export const e46Cars=[
 {kind:'bmw',color:BLACK,plate:'E46-1',along:11.25,west:.25,turn:.02},
 {kind:'bmw',color:BLUE,plate:'E46-2',along:16.27,west:.6,turn:-.025},
 {kind:'e46t',color:ZINC,plate:'E46-3',along:21.33,west:.5,turn:Math.PI+.015}
].map(({along,west,turn,...c})=>{
 const x=X+Math.sin(WAY)*along+Math.cos(WAY)*west,z=Z-Math.cos(WAY)*along+Math.sin(WAY)*west,dir=WAY+turn;
 return parked({...c,x,z,dir},FRONT,c.kind==='e46t'?2.418:2.36);
});
// Behind the house, nose towards the washing line. Both bumpers are gone.
const donor=parked({x:60.68,z:-355.58,dir:-.54,color:'#c0251d'},1.91,2.25);
function parked({x,z,dir,...c},front,rear){
 const f=Math.sin(dir),g=-Math.cos(dir),at=(s,a)=>[x-g*s+f*a,z+f*s+g*a];
 return {...c,x,z,dir,outline:[at(-HALF,front),at(HALF,front),at(HALF,-rear),at(-HALF,-rear)],front,rear};
}
// The card of a cheap phone stops for each of their sixteen shaders just as one drives past. So there they have those that all other cars share, see plain-car.js.
const plain=poor&&touch;
const middle=e46Cars[1],SEEN=pick(110,150,200),NEAR=poor?16:pick(26,45,60,80),FINE=pick(8,14,18,26),AHEAD=45,EARLY=150; // metres before they are seen: from EARLY on they are built a little in every frame, and AHEAD of it with all the time there is for such work

/** One geometry of many, some points at a step: [[geometry,matrix,colour]]. Missing attributes become zero, as cars.js expects of them. */
const SOME=600;
function*join(parts){
 let n=0,m=0;for(const [g] of parts){n+=g.attributes.position.count;m+=(g.index||g.attributes.position).count}
 const some=name=>parts.some(([g])=>g.attributes[name]),tinted=parts.some(p=>p[2]);
 const pos=new Float32Array(n*3),nor=new Int16Array(n*3),uv=some('uv')&&new Float32Array(n*2),cavity=some('cavity')&&new Uint8Array(n),rgb=tinted&&new Float32Array(n*3);
 const index=n>65535?new Uint32Array(m):new Uint16Array(m),v=new T.Vector3(),turn=new T.Matrix3();let o=0,k=0;
 for(const [g,matrix,colour] of parts){
  const {position:p,normal:q,uv:t,cavity:c}=g.attributes;turn.getNormalMatrix(matrix);
  for(let i=0;i<p.count;i++){
   if((o+i)%SOME===SOME-1)yield;
   v.fromBufferAttribute(p,i).applyMatrix4(matrix).toArray(pos,(o+i)*3);
   v.fromBufferAttribute(q,i).applyMatrix3(turn).normalize();for(let j=0;j<3;j++)nor[(o+i)*3+j]=Math.round(v.getComponent(j)*32767);
   if(uv&&t){uv[(o+i)*2]=t.getX(i);uv[(o+i)*2+1]=t.getY(i)}
   if(cavity&&c)cavity[o+i]=Math.round(c.getX(i)*255);
   if(rgb)colour.toArray(rgb,(o+i)*3);
  }
  for(let i=0,all=(g.index||p).count;i<all;i++)index[k++]=o+(g.index?g.index.getX(i):i);
  o+=p.count;
 }
 const r=new T.BufferGeometry();r.setIndex(new T.BufferAttribute(index,1));
 r.setAttribute('position',new T.BufferAttribute(pos,3));r.setAttribute('normal',new T.BufferAttribute(nor,3,true));
 if(uv)r.setAttribute('uv',new T.BufferAttribute(uv,2));
 if(cavity)r.setAttribute('cavity',new T.BufferAttribute(cavity,1,true));
 if(rgb)r.setAttribute('color',new T.BufferAttribute(rgb,3));
 return r;
}
/** The same material with a paint of its own and the very same program. */
function repaint(m,color){
 const own=m.clone();own.color.set(color);own.defines=m.defines;own.onBeforeCompile=m.onBeforeCompile;
 own.customProgramCacheKey=m.customProgramCacheKey;own.defaultAttributeValues=m.defaultAttributeValues;return own;
}
/** Only on the roof, the bonnet and the boot: the flanks lean in so little that they stay clean and show the paint. */
function snowed(m){
 const {NO_SNOW,...rest}=m.defines,build=m.onBeforeCompile,key=m.customProgramCacheKey();m.defines=rest;
 m.customProgramCacheKey=()=>key+'-overnight';
 m.onBeforeCompile=(shader,renderer)=>{
  build.call(m,shader,renderer);
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replace('smoothstep(.22,.50,','smoothstep(.62,.86,').replace('smoothstep(.26,.56,','smoothstep(.62,.86,'));
 };
}
let cloth;
/** Seats, dashboard and other dull parts whose materials differ in little but the colour. */
const dull=()=>cloth??=Object.assign(new T.MeshPhongMaterial({vertexColors:true,shininess:12,specular:0x161616,side:T.DoubleSide}),{defines:{NO_SNOW:1}});
const isDull=m=>m.isMeshPhongMaterial&&!m.name&&!m.map&&!m.transparent&&!m.vertexColors&&m.onBeforeCompile===T.Material.prototype.onBeforeCompile;
const SMALL=/hardware|rotor|badge|caliper/;

/** A finished car taken apart, a piece at each step: [{geometry,material,...}] for the body and [{geometry,material,matrix,small}] for the wheels. */
function*pieces(kind,color){
 const auto=yield*carSteps(kind,{remote:true,fine:!plain,color,plate:'BEMBIS'}),{group,wheels,chassis}=auto,back=new T.Matrix4();
 group.updateMatrixWorld(true);back.copy(group.matrixWorld).invert();
 const bins=new Map(),shapes=new Map(),rolling=[],own=new Map(wheels.map(w=>[w.pivot,w]));
 const walk=(o,wheel)=>{
  if(!o.visible)return;
  wheel=own.get(o)||wheel;
  if(o.isMesh){
   const m=o.material,matrix=back.clone().multiply(o.matrixWorld);
   if(wheel){
    // The shaders of tyres and rims measure from the middle of the wheel, so these stay apart and share their shape.
    const key=wheel.front+o.name;if(!shapes.has(key))shapes.set(key,o.geometry);
    rolling.push({geometry:shapes.get(key),material:m,matrix,shadow:o.castShadow,small:SMALL.test(o.name)});
   }else{
    const number=o.geometry.type==='PlaneGeometry'&&!o.userData.contactShadow,key=number?'plate':isDull(m)?dull():m;
    if(!bins.has(key))bins.set(key,{parts:[],order:o.renderOrder,shadow:false});
    const bin=bins.get(key);bin.shadow||=o.castShadow;
    bin.parts.push([o.geometry,matrix,key===cloth?m.color:null]);
   }
  }
  for(const c of o.children)walk(c,wheel);
 };
 yield;walk(group);
 // Wheels that turn in are cut off where the wing begins. These stand straight: every place counts as the middle of the car.
 chassis.matrixWorld.makeScale(1e6,1e6,1e6);for(const {material:m} of rolling)m.userData.follow?.();
 const body=[];for(const [material,{parts,order,shadow}] of bins){yield;body.push({geometry:yield*join(parts),material,order,shadow})}
 // Snow lies on a car that has stood overnight.
 if(winter)for(const {material:m} of body)if(m.name==='paint'||m.name==='black')snowed(m);
 return {body,rolling};
}
function stand({x,z,dir}){
 const {y,pitch,bank}=stance(x,z,dir);
 return new T.Matrix4().compose(new T.Vector3(x,y+.027,z),new T.Quaternion().setFromEuler(new T.Euler(pitch,-dir,bank,'YXZ')),new T.Vector3(1,1,1));
}
function assemble(car,{body,rolling}){
 const group=new T.Group(),small=[];group.name=car.kind==='bmw'?'BMW E46':'BMW E46 Touring';group.userData={kind:car.kind,color:car.color,plate:car.plate};
 const put=(geometry,material,matrix,shadow,order=0)=>{
  const m=new T.Mesh(geometry,material);m.castShadow=shadow;m.receiveShadow=true;m.renderOrder=order;if(matrix)m.matrix.copy(matrix);m.matrixAutoUpdate=false;group.add(m);return m;
 };
 for(const {geometry,material:m,order,shadow} of body){
  const o=put(geometry,m==='plate'?bmwPlate(car.plate).material:m.name==='paint'&&'#'+m.color.getHexString()!==car.color?repaint(m,car.color):m,null,shadow,order);
  if(plain&&(m==='plate'||m===cloth))simplify(o);
 }
 for(const {geometry,material,matrix,shadow,small:tiny} of rolling){const m=put(geometry,material,matrix,shadow);if(tiny)small.push(m)}
 group.matrix.copy(stand(car));group.matrixAutoUpdate=false;
 return {group,small};
}

/**
 * `prepare(group)` starts building the shaders of the models and returns a function that tells whether they are there.
 * Returns update(x,z) for every frame; update.finish(x,z) builds the models at once if they can be seen from there.
 */
export function yardE46(scene,prepare=()=>()=>true){
 for(const {x,z,dir,outline:p,front,rear} of [...e46Cars,donor]){
  // Firm, or the drive would open a gap in them as it does in fences. The barrier itself is 5.5 cm thick.
  const inner=p.map(([a,b])=>{const u=a-x,v=b-z,l=Math.hypot(u,v);return [a-u/l*.07,b-v/l*.07]});
  registerFences([[...inner,inner[0]]],true);
  const f=Math.sin(dir),g=-Math.cos(dir),a=front-HALF,b=rear-HALF;claim(x+f*a,z+g*a,HALF+.15,x-f*b,z-g*b);
 }
 const far=[1,2].map(type=>{
  const cars=e46Cars.filter(c=>(c.kind==='e46t')===(type===2)),m=new T.InstancedMesh(homeCar(type,true),homeFinish(),cars.length);
  cars.forEach((c,i)=>{m.setMatrixAt(i,stand({...c,dir:c.dir+Math.PI}));m.setColorAt(i,new T.Color(c.color))});
  m.name='BMW E46 tālumā';m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false;m.computeBoundingSphere();scene.add(m);return m;
 });
 const yard=new T.Group(),near=new T.Group(),small=[],made={};near.name='BMW E46 pagalmā';near.matrixAutoUpdate=false;
 yard.add(near);yard.matrixAutoUpdate=false;let shell;
 // A few milliseconds in a frame, so that the picture never stops for all of them.
 let ready=null,built=false,there=false;
 const work=gradual(function*(){
  made.bmw=yield*pieces('bmw',BLACK);yield;made.e46t=yield*pieces('e46t',BLACK);
  for(const c of e46Cars){yield;const {group,small:s}=assemble(c,made[c.kind]);near.add(group);small.push(...s)}
  yield;
  const {geometry,material}=made.bmw.body.find(p=>p.material.name==='paint');
  shell=yield*strippedE46(geometry,repaint(material,donor.color));yield;
  shell.matrix.copy(stand(donor));shell.matrixAutoUpdate=false;yard.add(shell);
  yard.updateMatrixWorld(true);made.bmw=made.e46t=null;
 }());
 // The Touring may still be downloading. Keep the distant cars until both models are usable.
 // A generator that threw also reports done on its next call. Never publish that partial yard.
 let failed=false;
 function advance(ms){
  if(built||failed||!available('bmw',true)||!available('e46t',true))return false;
  try{built=work.work(ms)&&!!shell}
  catch(error){failed=true;console.error('Baznīcas 16',error);return false}
  return true;
 }
 const enter=()=>{scene.add(yard);there=true};
 function build(d){
  if(!built){advance(d<NEAR+AHEAD?left():Math.min(1,left()));return}
  ready??=prepare(yard);if(ready())enter();
 }
 function update(x,z){
  const d=Math.hypot(middle.x-x,middle.z-z);
  if(!there&&d<NEAR+EARLY)build(d);
  near.visible=there&&d<NEAR;
  if(there)shell.visible=Math.hypot(donor.x-x,donor.z-z)<NEAR+20;
  far.forEach((m,i)=>{m.visible=d<SEEN&&!near.visible;m.geometry=homeCar(i+1,d>COARSE+10?2:true)});
  if(near.visible)for(const m of small)m.visible=d<FINE+6;
 }
 update.finish=(x,z)=>{
  if(there||Math.hypot(middle.x-x,middle.z-z)>=NEAR+AHEAD)return;
  advance(Infinity);if(built)enter();
 };
 /**
  * Builds them before anybody is near, some milliseconds at each step, `true` while the server still sends their models: on the start page
  * nobody else has asked for these yet. Returns the group, so that its shaders can be made as well, or nothing if they do not come.
  */
 update.early=function*(){
  const from=performance.now();
  while(!built)if(advance(8))yield;else if(failed||performance.now()-from>10000)return null;else yield true;
  return yard;
 };
 return update;
}
