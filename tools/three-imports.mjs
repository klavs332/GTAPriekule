// Convert the three user-supplied CC BY bodies, then run car_ao.mjs for each id.
import {MeshoptSimplifier as simplify} from 'meshoptimizer';
await simplify.ready;
simplify.useExperimentalFeatures=true;
import * as T from "three";
import fs from 'node:fs';
const raw=fs.readFileSync(process.argv[2]),n=raw.readUInt32LE(12);
const j=JSON.parse(raw.subarray(20,20+n)),bin=raw.subarray(28+n);
const kind={'37913571427343ff949727a7b8b19252':'c5','52eb916f37204ea9b40eb621cb0b97cb':'gsx','457f01e7e8d14b088e3f092c1be9e75c':'gc8'}[j.asset.extras.source.slice(-32)];
const sub=kind==='gc8',v8=kind==='c5',roles={};
if(!kind)throw Error('Unknown body');
const palette=sub?{paint:[1],glass:[41,56],lamp:[37,30,31],tail:[26,27,28,35,36,63],amber:[29,34,32,33],chrome:[7,16,24,64],skip:[2,15,38,39,45,66,72,73,74,76,79]}:
 v8?{paint:[8],glass:[42],lamp:[34,35,43],tail:[36,38,39,41,47,48,49,52,53],amber:[12,14,15,45],chrome:[3,20,37,51],skip:[5,21,22,23,24,25,26,27,28,29,30,31,32,33,44]}:
 {paint:[0],glass:[14],lamp:[16],tail:[28,29,30],amber:[26,27],chrome:[5,19,24],skip:[31,33]};
for(const [role,ids] of Object.entries(palette))for(const i of ids)roles[i]=role;
// Use a single front casting, centred on the axle. Normalise the source wheel to a circle.
for(const i of sub?[72]:v8?[21,22,23,24,25,26,27]:[33])roles[i]='alloy';
if(sub)roles[7]='black';
if(!v8&&!sub)roles[19]='black';
function read(i){
 const a=j.accessors[i],b=j.bufferViews[a.bufferView],T=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:Uint32Array;
 const k={SCALAR:1,VEC2:2,VEC3:3}[a.type],step=(b.byteStride||k*T.BYTES_PER_ELEMENT)/T.BYTES_PER_ELEMENT;
 const v=new T(bin.buffer,bin.byteOffset+(b.byteOffset||0)+(a.byteOffset||0),step*(a.count-1)+k);
 return Array.from({length:a.count},(_,i)=>Array.from(v.subarray(i*step,i*step+k)));
}
const chunks=[],parts=[],pictures={};let offset=0;
function push(a){
 const at=offset,pad=(4-a.byteLength%4)%4;
 chunks.push(Buffer.from(a.buffer,a.byteOffset,a.byteLength),Buffer.alloc(pad));
 offset+=a.byteLength+pad;return at;
}
function visit(i,parent=new T.Matrix4()){
 const o=j.nodes[i],m=parent.clone().multiply(o.matrix?new T.Matrix4().fromArray(o.matrix):new T.Matrix4().compose(new T.Vector3(...o.translation||[0,0,0]),new T.Quaternion(...o.rotation||[0,0,0,1]),new T.Vector3(...o.scale||[1,1,1])));

 if(o.mesh!=null)for(const p of j.meshes[o.mesh].primitives)if(p.attributes.NORMAL!=null&&roles[p.material]!=='skip')convert(p,m);
 o.children?.forEach(k=>visit(k,m));
}
const bins=new Map();
j.scenes[0].nodes.forEach(i=>visit(i));
for(const [key,{xyz,normals,list}] of bins)packGroup(key,xyz,normals,list);
function convert(p,m){
 const role=roles[p.material]||'black',rim=role==='alloy';
 const xyz=read(p.attributes.POSITION).map(v=>{
  const {x,y,z}=new T.Vector3(...v).applyMatrix4(m);
  if(sub){
   const v=[(x+15.24)*.247,(y+.076)*.252,(z+12.67)*.251];
   // The dark parts under the boot lid and the tail lamps, simplified, would stick out through them.
   return role==='black'&&v[2]>1.45&&v[1]>.63&&v[1]<1&&Math.abs(v[0])<.86?[v[0]*.99,v[1]-.035,v[2]-.06]:v;
  }
  return v8?[-x,rim?y-.058+(z-.036)*.019:y-.083,(.036-z)*1.034]:[-x,y-.014,-z-.042];
 });
 const normal=new T.Matrix3().getNormalMatrix(m);
 const normals=read(p.attributes.NORMAL).map(v=>{const {x,y,z}=new T.Vector3(...v).applyMatrix3(normal).normalize();return sub?[x,y,z]:[-x,y,-z]});
 const tri=read(p.indices).flat(),groups=new Map();
 if(rim){
  const [x0,y0,z0,ry,rz,r]=sub?[.736,.3065,-1.261,.2225,.223,.245]:v8?[.79,.416,-1.329,.205,.212,.267]:[.755,.308,-1.28,.213,.213,.249];
  for(const v of xyz){
   // Discard the other three wheels below, before packing.
   v[0]=(v[0]-x0)*(v8?1.01:1)+(sub||v8?0:.051);
   v[1]=(v[1]-y0)*r/ry;v[2]=(v[2]-z0)*r/rz;
  }
 }
 for(let i=0;i<tri.length;i+=3){
  const face=tri.slice(i,i+3),cabin=(role==='glass'||face.every(k=>xyz[k][1]>(v8?.73:.88))||(!v8&&role==='black'&&face.some(k=>xyz[k][1]>.51&&Math.abs(xyz[k][2])<1.09)));
  if(rim&&face.some(k=>Math.abs(xyz[k][0])>.19||Math.abs(xyz[k][2])>.28))continue;
  const key=rim?'wheel alloy':(cabin?'cabin':'body')+' '+role;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(...face);
 }
 for(let [key,list] of groups){
  if(!bins.has(key))bins.set(key,{xyz:[],normals:[],list:[]});
  const b=bins.get(key),map=new Map();
  for(const i of list){
   if(!map.has(i)){map.set(i,b.xyz.length);b.xyz.push(xyz[i]);b.normals.push(normals[i])}
   b.list.push(map.get(i));
  }
 }
}
function packGroup(key,xyz,normals,list){
  const role=key.split(' ')[1];
  if(v8&&role!=='paint'){
   const welded=new Map(),vertices=[],directions=[],index=xyz.map((v,i)=>{
    const k=v.map(x=>Math.round(x*900)).join()+':'+normals[i].map(x=>Math.round(x*2)).join();
    if(!welded.has(k)){welded.set(k,vertices.length);vertices.push(v);directions.push(normals[i])}
    return welded.get(k);
   });
   xyz=vertices;normals=directions;list=list.map(i=>index[i]);
  }
  const P=Float32Array.from(xyz.flat()),scale=simplify.getScale(P,3)||1;
  const reduce=(ix,f,err)=>Array.from(simplify.simplify(Uint32Array.from(ix),P,3,3*Math.floor(ix.length*f/3),err/scale,err>.02?['Prune']:[])[0]);
  // Never collapse seams between doors, wings and bumpers in the close model.
  if(list.length>300&&!['alloy','paint','glass','lamp','tail','amber'].includes(role))list=reduce(list,.19,.009);
  if(!list.length)return;
  const [group]=key.split(' '),ids=[...new Set(list)],map=new Map(ids.map((id,i)=>[id,i]));
  if(ids.length>65535){const half=Math.floor(list.length/6)*3;packGroup(key,xyz,normals,list.slice(0,half));packGroup(key,xyz,normals,list.slice(half));return}
  const pos=ids.map(i=>xyz[i]),lo=[0,1,2].map(k=>Math.min(...pos.map(v=>v[k]))),hi=[0,1,2].map(k=>Math.max(...pos.map(v=>v[k])));
  const pack=indices=>{const ix=new Uint16Array(indices.map(i=>map.get(i)));return [push(ix),ix.length,2]};
  const lod=pack(list),far=pack(reduce(list,role==='alloy'?.19:role==='paint'?(v8?.268:.74):.32,role==='paint'?(v8?.002:.003):role==='alloy'?.005:role==='black'?(v8?.16:.08):role==='chrome'?.04:.009));
  const part={group,role,count:ids.length,lo,hi,lods:[lod,far],
   pos:push(new Uint16Array(pos.flatMap(v=>v.map((x,k)=>Math.round(65535*(x-lo[k])/(hi[k]-lo[k]||1)))))),
   nor:push(new Int8Array(ids.flatMap(i=>normals[i].map(x=>Math.round(x*127)))))};
  parts.push(part);
  console.log(key,lo.map(x=>+x.toFixed(3)),hi.map(x=>+x.toFixed(3)));
}
const head=Buffer.from(JSON.stringify({credit:j.asset.extras,track:sub?.736:v8?.79:.755,radius:sub?.307:v8?.334:.313,axles:sub?[-1.26,1.26]:v8?[-1.33,1.33]:[-1.28,1.28],parts,pictures}));
const pad=Buffer.alloc((4-head.length%4)%4,32),len=Buffer.alloc(4);
len.writeUInt32LE(head.length+pad.length);
fs.writeFileSync('data/cars/'+kind+'.bin',Buffer.concat([len,head,pad,...chunks]));
