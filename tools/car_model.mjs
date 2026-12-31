// Turns a downloaded .glb car into data/cars/<kind>.bin for src/imported.js.
//   node tools/car_model.mjs .work/modeli/bmw-ngon/model.glb bmw
//   node tools/car_model.mjs .work/golf/custom.glb golf && node tools/car_ao.mjs golf
//   node tools/car_model.mjs .work/bora/bora.glb bora && node tools/car_ao.mjs bora
//   node tools/car_model.mjs .work/tt/tt.glb tt && node tools/car_ao.mjs tt
//   node tools/car_model.mjs .work/e39/e39.glb e39 && node tools/car_ao.mjs e39
//   node tools/car_model.mjs .work/e91b/touring.glb e91 && node tools/car_ao.mjs e91
//   node tools/car_model.mjs .work/b6/b6.glb b6 && node tools/car_ao.mjs b6
//   node tools/car_model.mjs .work/b55/b55.glb passat && node tools/car_ao.mjs passat
//   node tools/car_model.mjs .work/e90/e90.glb e90 && node tools/car_ao.mjs e90
//   node tools/car_model.mjs .work/golf3/golf3.glb golf3 && node tools/car_ao.mjs golf3
//   node tools/car_model.mjs .work/m4/m4.glb m4 && node tools/car_ao.mjs m4
//   node tools/car_model.mjs .work/m5e60/src/m5e60.glb m5e60 && node tools/car_ao.mjs m5e60
//   node tools/car_model.mjs .work/g63/g63.glb g63 && node tools/car_ao.mjs g63
//   node tools/car_model.mjs .work/e36/danik.glb e36 && node tools/car_ao.mjs e36
//   node tools/car_model.mjs .work/e46/e46.glb e46t && node tools/car_ao.mjs e46t
// A new car: a recipe with `sort`, as in m4.mjs. It gets [{name,material,g}] of the source and gives back pieces that
// already know their place, {part:{group,role},g}, nose towards -Z, and four named 'hub' that only show where the wheels are.
// Metres, nose towards -Z, wheels on the ground. One mesh per role and group, in two levels of detail.
import fs from 'node:fs';
import {golf,golfRole,golfFit} from './golf.mjs';
import {bora,boraRole} from './bora.mjs';
import {tt,ttRole} from './tt.mjs';
import {e91,e91Role} from './e91.mjs';
import {e39,e39Role} from './e39.mjs';
import {b6,b6Role} from './b6.mjs';
import {b55,b55Role} from './b55.mjs';
import {golf3,golf3Role} from './golf3.mjs';
import {e90,e90Pieces,e90Role} from './e90.mjs';
import {m4} from './m4.mjs';
import {vespa} from './vespa.mjs';
import {m5e60} from './m5e60.mjs';
import {g63} from './g63.mjs';
import {e36} from './e36.mjs';
import {e46t} from './e46t.mjs';
import {zigulis} from './zigulis.mjs';
import {twingo} from './twingo.mjs';
import {seenOnly} from './car_seen.mjs';
import {facelift,mirrors} from './e46.mjs';
import * as T from 'three';
import {MeshoptSimplifier} from 'meshoptimizer';
const [file,kind]=process.argv.slice(2),b=fs.readFileSync(file),L=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+L)),bin=b.subarray(28+L);
// What each source material is in the game. `null` drops it.
const recipe={
 golf,bora,tt,e39,e91,b6,passat:b55,e90,golf3,m4,m5e60,g63,e36,e46t,vespa,zigulis,twingo,
 bmw:{
  base:2.725,wheel:/^(tire|type-68 rim)/,still:/^brake/,
  role:{Carpaint_Flakes_Ruby:'paint',Acrylic_Opaque_Black_Dirty:'black',car_0:'black',car_1:'black',Material_185:'black',Material_620:'black',
   material:'glass',car_2:'glass',car_3:'glass',car_4:'glass',car_5:'glass',Aluminium_Clean:'chrome',Glass_Mirror:'mirror',Material_247:'tyre',Material_259:'tread',Aluminium_Satin_wheels:'alloy',
   Material_149:'badge',Material_431:'badge',Material_199:'badge',Material_186:'tail',Glass_Clear:'clear',Glass_Green:'lamp',Glass_Smoked:'lamp',Material_187:'blinker',Material_571:'blinker',Aluminium_Red_Anodized:'caliper',Material_643:null},
  pictures:{badge:2,tail:3,blinker:4},
  // Above this height, between bonnet and boot, everything belongs to the cabin.
  belt:.93,cabin:[-1.05,1.75]
 }
}[kind];
const accessor=i=>{
 const a=j.accessors[i],v=j.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],C={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
 const at=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||n*C.BYTES_PER_ELEMENT,out=new C(a.count*n);
 for(let i=0;i<a.count;i++)out.set(new C(bin.buffer.slice(bin.byteOffset+at+i*stride,bin.byteOffset+at+i*stride+n*C.BYTES_PER_ELEMENT)),i*n);
 return out;
};
// Cars whose parts are sorted by name, each in its own file.
const partRole={bora:boraRole,tt:ttRole,e39:e39Role,e91:e91Role,b6:b6Role,passat:b55Role,e90:e90Role,golf3:golf3Role}[kind]??(recipe.sort&&(p=>p.part));
const pieces=[];
(function walk(i,parent,above){
 const n=j.nodes[i],m=new T.Matrix4();
 if(n.matrix)m.fromArray(n.matrix);else m.compose(new T.Vector3(...n.translation||[0,0,0]),new T.Quaternion(...n.rotation||[0,0,0,1]),new T.Vector3(...n.scale||[1,1,1]));
 m.premultiply(parent);
 if(n.mesh!=null)for(const p of j.meshes[n.mesh].primitives){
  if(recipe.select&&!recipe.select(above,j.materials[p.material].name))continue;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(accessor(p.attributes.POSITION)),3));
  if(p.attributes.NORMAL!=null)g.setAttribute('normal',new T.BufferAttribute(new Float32Array(accessor(p.attributes.NORMAL)),3));
  g.setAttribute('uv',new T.BufferAttribute(p.attributes.TEXCOORD_0!=null?new Float32Array(accessor(p.attributes.TEXCOORD_0)):new Float32Array(g.attributes.position.count*2),2));
  g.setIndex([...accessor(p.indices)]);if(!g.attributes.normal)g.computeVertexNormals();
  g.applyMatrix4(m);if(m.determinant()<0){const x=g.index.array;for(let k=0;k<x.length;k+=3)[x[k],x[k+1]]=[x[k+1],x[k]]}
  pieces.push({node:n.name,materialIndex:p.material,name:partRole&&kind!=='e39'&&kind!=='e90'?above:n.name||'',material:j.materials[p.material].name,g});
 }
 for(const c of n.children||[])walk(c,m,n.name||'');
})(j.scenes[j.scene||0].nodes[0],new T.Matrix4());
const sort=kind==='e90'?e90Pieces:recipe.sort; // one mesh in the source, taken apart by colour
if(sort)pieces.splice(0,pieces.length,...sort(pieces));
const boxOf=g=>new T.Box3().setFromBufferAttribute(g.attributes.position);
// Wheels: centre and size decide scale and position of everything.
const isGolf=kind==='golf',byPart=!!partRole;
const roleOf=isGolf?golfRole:byPart?p=>partRole(p)?.role??null:p=>recipe.role[p.material];
function fitBody(){
 // Models without four individual wheel meshes supply the hub positions.
 if(recipe.prepare){
  recipe.prepare(pieces);
  if(!pieces.length)throw Error('Missing body for '+kind);
  const {track,radius:R,base}=recipe;
  const spot=[-track,track].flatMap(x=>[-1,1].map(s=>new T.Vector3(x,R,s*base/2)));
  return {spot,track,R};
 }
 if(isGolf)for(const p of pieces)p.g.rotateY(-Math.PI/2);
 if(byPart&&kind!=='e39'&&!sort)for(const p of pieces)p.g.rotateY(Math.PI);
 const hubs=pieces.filter(p=>kind==='tt'?p.material==='Material.002':sort?p.name==='hub':kind==='e39'?recipe.hub.test(p.name):byPart?/^BoraVR6_brakedisc_..$/.test(p.name):roleOf(p)==='tyre').map(p=>{const x=boxOf(p.g);return {c:x.getCenter(new T.Vector3()),s:x.getSize(new T.Vector3())}});
 if(hubs.length!==4)throw Error('Expected four tyres, found '+hubs.length);
 const zs=hubs.map(h=>h.c.z),front=Math.min(...zs),rear=Math.max(...zs),k=recipe.scale?recipe.scale[2]:recipe.base/(rear-front),xs=hubs.map(h=>h.c.x),mid=(Math.min(...xs)+Math.max(...xs))/2;
 const ground=Math.min(...hubs.map(h=>h.c.y-h.s.y/2)),fit=new T.Matrix4().makeScale(k,k,k).multiply(new T.Matrix4().makeTranslation(-mid,-ground,-(front+rear)/2));
 if(byPart){
  // Its wheel is modelled at the origin, so only the size changes.
  const [x,y,z]=recipe.scale;
  fit.makeScale(x,y,z).multiply(new T.Matrix4().makeTranslation(-mid,-recipe.drop/y,-(front+rear)/2));
 }
 for(const p of pieces){
  if((kind==='bora'||sort)&&['wheel','still'].includes(partRole(p)?.group)){p.g.scale(k,k,k);continue}
  p.g.applyMatrix4(fit);
  if(isGolf){
   // The custom car is lowered and the wheels are slightly off-centre.
   // Recover the stock roof height (1.444 m) and width (1.735 m).
   p.g.translate(-.0027,.313-hubs[0].s.y*k/2+.057,0).scale(1.0225,1,1);
  }
 }
 const spot=hubs.map(h=>h.c.clone().applyMatrix4(fit)),R=hubs[0].s.y/2*k,track=Math.max(...spot.map(p=>p.x));
 console.log('scale',k.toFixed(5),'track',track.toFixed(3),'radius',R.toFixed(3),'axles',spot.map(p=>p.z.toFixed(3)).join());
 if(byPart){
  for(let i=pieces.length;i--;)if(!partRole(pieces[i]))pieces.splice(i,1);
  seenOnly(pieces.filter(p=>!['wheel','still','dash'].includes(partRole(p).group)).map(p=>({g:p.g,clear:['glass','clear','tail'].includes(partRole(p).role)})));
 }
 return {spot,track,R};
}
const {spot,track,R}=fitBody();
const whole=new T.Box3();for(const p of pieces)whole.union(boxOf(p.g));console.log('box',whole.min.toArray().map(v=>v.toFixed(3)).join(),'to',whole.max.toArray().map(v=>v.toFixed(3)).join());
const bins=new Map();
function put(group,role,p,offset,keep){
 const key=group+' '+role;if(!bins.has(key))bins.set(key,{pos:[],nor:[],uv:[],idx:[]});
 const o=bins.get(key),a=p.g.attributes,base=o.pos.length/3;
 for(let i=0;i<a.position.count;i++){o.pos.push(a.position.getX(i)-offset.x,a.position.getY(i)-offset.y,a.position.getZ(i)-offset.z);o.nor.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));o.uv.push(a.uv.getX(i),a.uv.getY(i))}
 const x=p.g.index.array;for(let i=0;i<x.length;i+=3)if(!keep||keep((a.position.getY(x[i])+a.position.getY(x[i+1])+a.position.getY(x[i+2]))/3,(a.position.getZ(x[i])+a.position.getZ(x[i+1])+a.position.getZ(x[i+2]))/3))o.idx.push(base+x[i],base+x[i+1],base+x[i+2]);
}
const zero=new T.Vector3(),right=spot.findIndex(p=>p.x>=0&&p.z<0);
const near=p=>{const c=boxOf(p.g).getCenter(new T.Vector3());return spot.map((s,i)=>[s.distanceTo(c),i]).sort((a,b)=>a[0]-b[0])[0][1]};
for(const p of pieces){
 if(byPart){
  const {group,role}=partRole(p)||{};
  if(group===undefined&&role===undefined)continue;
  if(!role)throw Error('No role for '+p.name+' '+p.material);
  const up=(y,z)=>y>recipe.belt&&z>recipe.cabin[0]&&z<recipe.cabin[1];
  if(kind==='tt'&&group==='wheel'){if(near(p)===right)put(group,role,p,spot[right])}
  else if(group)put(group,role,p,zero);else{put('cabin',role,p,zero,up);put('body',role,p,zero,(y,z)=>!up(y,z))}
  continue;
 }
 const role=roleOf(p);if(role===undefined)throw Error('No role for '+p.material);if(!role)continue;
 if(isGolf){
  if(role==='tyre')continue;
  golfFit(p.g);
  if(p.name.startsWith('Mirror_holder')||p.name.startsWith('Wiper_')){
   put('cabin',role,p,zero);continue;
  }
 }else if(p.name.includes('mirrors'))continue;
 // Keep the original cap. The rims, tyres and brakes have their own
 // geometry at both quality levels and no longer need the old textures.
 if(!isGolf&&(recipe.wheel.test(p.name)||recipe.still.test(p.name))){
  if(role==='badge'&&near(p)===right)put('wheel',role,p,spot[right]);
  continue;
 }
 if(kind==='bmw')facelift(p.g);
 const up=(y,z)=>y>recipe.belt&&z>recipe.cabin[0]&&z<recipe.cabin[1];
 // The driver's view has mirrors of its own.
 if(role==='glass'||p.name.includes('mirrors'))put('cabin',role,p,zero);
 else if(role==='paint'||role==='chrome'||role==='black'){put('cabin',role,p,zero,up);put('body',role,p,zero,(y,z)=>!up(y,z))}
 else put('body',role,p,zero);
}
if(kind==='bmw')for(const p of mirrors())put('cabin',p.role,p,zero);
await MeshoptSimplifier.ready;MeshoptSimplifier.useExperimentalFeatures=true;
const chunks=[],parts=[];let size=0;
const push=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),at=size;chunks.push(u);size+=u.length;if(size%4){const pad=new Uint8Array(4-size%4);chunks.push(pad);size+=pad.length}return at};
const total=[0,0];
for(const [key,o] of bins){
 if(!o.idx.length)continue;
 const [group,role]=key.split(' '),map=new Map(),pos=[],nor=[],uv=[],textured=recipe.pictures[role]!=null;
 // Weld what is truly the same corner and drop what no triangle uses.
 const idx=o.idx.map(i=>{const h=[...o.pos.slice(i*3,i*3+3).map(v=>v.toFixed(4)),...o.nor.slice(i*3,i*3+3).map(v=>v.toFixed(2)),...(textured?o.uv.slice(i*2,i*2+2).map(v=>v.toFixed(4)):[])].join();
  if(!map.has(h)){map.set(h,pos.length/3);pos.push(...o.pos.slice(i*3,i*3+3));nor.push(...o.nor.slice(i*3,i*3+3));uv.push(...o.uv.slice(i*2,i*2+2))}return map.get(h)});
 let P=new Float32Array(pos),attr=new Float32Array(nor),count=P.length/3;
 const full=new Uint32Array(idx);
 // Small changes to normals or to the triangulation of large panels
 // distort sharp reflections. Keep their source triangles for the driver.
 const polished=role==='paint'||role==='glass'||role==='alloy'||role==='chrome'||role==='rim'||role==='carbon';
 const ease=(target,error)=>MeshoptSimplifier.simplifyWithAttributes(full,P,3,attr,3,[.4,.4,.4],null,Math.floor(full.length*target/3)*3,error/MeshoptSimplifier.getScale(P,3))[0];
 const [near,slack,far,loose,grid]=recipe.ease?.[role]||[1,0,.2,.012];
 // Far away the many loose panel edges may move and tiny pieces go.
 // Parts made of thousands of loose slats stop simplifying: there all corners within one cell of `grid` metres become one.
 const merged=()=>{
  const cells=new Map(),seen=new Set(),to=full.map(i=>{const k=[...P.subarray(i*3,i*3+3)].map(v=>Math.round(v/grid)).join();if(!cells.has(k))cells.set(k,i);return cells.get(k)}),out=[];
  for(let i=0;i<to.length;i+=3){const t=[to[i],to[i+1],to[i+2]],k=[...t].sort((a,b)=>a-b).join();if(new Set(t).size===3&&!seen.has(k)){seen.add(k);out.push(...t)}}
  return Uint32Array.from(out);
 };
 const crude=()=>grid?merged():MeshoptSimplifier.simplifyWithAttributes(full,P,3,attr,3,[.08,.08,.08],null,Math.floor(full.length*far/3)*3,loose/MeshoptSimplifier.getScale(P,3),['Prune'])[0];
 const lods=byPart?[near<1?ease(near,slack):full,crude()]:isGolf?[
  role==='paint'||role==='glass'||role==='clear'?full:ease(.45,.0015),
  ease(role==='paint'?.4:.24,role==='paint'?.007:.014)
 ]:[!polished&&full.length>9000?ease(.6,.0015):full,ease(role==='paint'||role==='glass'?.4:.22,role==='paint'?.006:.012)];
 if(byPart){
  // What neither level draws need not be stored.
  const slot=new Int32Array(count).fill(-1),kept=[];
  for(const l of lods)for(let i=0;i<l.length;i++){const v=l[i];if(slot[v]<0){slot[v]=kept.length;kept.push(v)}}
  lods.forEach((l,i)=>lods[i]=Uint32Array.from(l,v=>slot[v]));
  const pick=a=>Float32Array.from(kept.flatMap(v=>[a[v*3],a[v*3+1],a[v*3+2]]));
  P=pick(P);attr=pick(attr);nor.length=0;for(const v of attr)nor.push(v);count=kept.length;
 }
 const lo=[0,1,2].map(a=>{let m=1e9;for(let i=a;i<P.length;i+=3)m=Math.min(m,P[i]);return m}),hi=[0,1,2].map(a=>{let m=-1e9;for(let i=a;i<P.length;i+=3)m=Math.max(m,P[i]);return m});
 const q=new Uint16Array(P.length);for(let i=0;i<P.length;i++)q[i]=Math.round((P[i]-lo[i%3])/((hi[i%3]-lo[i%3])||1)*65535);
 const scale=polished?32767:127,Normal=polished?Int16Array:Int8Array;
 const part={group,role,count,lo,hi,pos:push(q),nor:push(Normal.from(nor,v=>Math.max(-scale,Math.min(scale,Math.round(v*scale)))))};
 if(polished)part.normal16=true;
 if(textured)part.uv=push(new Float32Array(uv));
 part.lods=lods.map((x,i)=>{total[i]+=x.length/3*(group==='wheel'||group==='still'?(track===0?2:4):1);const a=count<65536?new Uint16Array(x):x;return [push(a),x.length,a.BYTES_PER_ELEMENT]});
 parts.push(part);console.log(key.padEnd(16),count,'vertices',lods.map(x=>x.length/3).join(' / '),'triangles');
}
const pictures={};for(const [role,i] of Object.entries(recipe.pictures)){const im=j.images[i],v=j.bufferViews[im.bufferView];pictures[role]=[push(new Uint8Array(bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength))),v.byteLength,im.mimeType]}
const head=Buffer.from(JSON.stringify({credit:j.asset.extras,track:isGolf?.75:recipe.track??track,radius:isGolf?.317:recipe.radius??R,axles:isGolf?[-recipe.base/2,recipe.base/2]:[spot[right].z,-spot[right].z],lo:whole.min.toArray(),hi:whole.max.toArray(),parts,pictures}));
const pad=Buffer.alloc((4-(head.length+4)%4)%4,32),len=Buffer.alloc(4);len.writeUInt32LE(head.length+pad.length);
fs.writeFileSync('data/cars/'+kind+'.bin',Buffer.concat([len,head,pad,...chunks]));
console.log('triangles',total.map(Math.round).join(' / '),'file',(fs.statSync('data/cars/'+kind+'.bin').size/1e6).toFixed(2)+' MB');
