// User-supplied EG6 (rifdanzz) and W219 (Black Snow), CC BY 4.0.
// node tools/hatch-saloon.mjs file.glb && node tools/car_ao.mjs civic (or cls500)
import {MeshoptSimplifier as simplify} from 'meshoptimizer';
await simplify.ready;
import * as T from "three";
import fs from 'node:fs';
const raw=fs.readFileSync(process.argv[2]),n=raw.readUInt32LE(12);
const j=JSON.parse(raw.subarray(20,20+n)),bin=raw.subarray(28+n);
const kind={'f81da34570b145deb463fa091604d251':'civic','3b11611c6d06415b82b96495f5f249ce':'cls500'}[j.asset.extras.source.slice(-32)];
if(!kind)throw Error('Unknown model');
const cls=kind==='cls500',roles={};
for(const [role,ids] of Object.entries({
 glass:[4,6,8,10,12,14,16,18],paint:[42,47,52,58,64,69,89,91,109,111,125,158,162],
 black:[27,29,31,44,45,49,54,60,66,71,105,131,151,159,166,183,186],
 chrome:[40,48,53,65,70,97,99,107,115,117,121,123,182,185],
 lamp:[77,79,93,95,170,172],amber:[73,75,101,103],clear:[56,62,81,83,168,174],tail:[85,113,164]
}))for(const id of ids)roles[id]=role;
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

 if(o.mesh!=null&&(cls?roles[i]:i>=16&&![16,21,57,59].includes(i)))convert(i,j.meshes[o.mesh].primitives[0],m);
 o.children?.forEach(k=>visit(k,m));
}
visit(0);
function convert(id,p,m){
 const role=cls?roles[id]:({33:'lamp',35:'amber',48:'tail',55:'mirror',65:'paint'})[id]||({Car_Paint:'paint','Car Paint':'paint',Window_Glass:'glass'})[j.materials[p.material].name]||'black';
 const xyz=read(p.attributes.POSITION).map(v=>{
  const {x,y,z}=new T.Vector3(...v).applyMatrix4(m);
  return cls?[-x*.935,(y-.425)*.98+.335,-z*.936-.09]:[-x*.00502,(y+90.91)*.00508,(-10.975-z)*2.57/516.32];
 });
 const normal=new T.Matrix3().getNormalMatrix(m);
 const normals=read(p.attributes.NORMAL).map(v=>{const {x,y,z}=new T.Vector3(...v).applyMatrix3(normal).normalize();return [-x,y,-z]});
 const tri=read(p.indices).flat(),groups=new Map();
 for(let i=0;i<tri.length;i+=3){
  const face=tri.slice(i,i+3),cabin=!cls&&(role==='glass'||face.every(k=>xyz[k][1]>.896));
  const key=(cabin?'cabin':'body')+' '+role;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(...face);
 }
 for(let [key,list] of groups){
  const P=Float32Array.from(xyz.flat()),scale=simplify.getScale(P,3)||1;
  const reduce=(ix,f,err)=>Array.from(simplify.simplify(Uint32Array.from(ix),P,3,3*Math.floor(ix.length*f/3),err/scale)[0]);
  if(cls)list=reduce(list,role==='paint'?.52:.30,role==='paint'?.002:.004);
  if(!list.length)continue;
  const [group]=key.split(' '),ids=[...new Set(list)],map=new Map(ids.map((id,i)=>[id,i]));
  const pos=ids.map(i=>xyz[i]),lo=[0,1,2].map(k=>Math.min(...pos.map(v=>v[k]))),hi=[0,1,2].map(k=>Math.max(...pos.map(v=>v[k])));
  const pack=indices=>{const ix=new Uint16Array(indices.map(i=>map.get(i)));return [push(ix),ix.length,2]};
  const lod=pack(list),far=cls?pack(reduce(list,.27,.012)):lod;
  const part={group,role,count:ids.length,lo,hi,lods:[lod,far],
   pos:push(new Uint16Array(pos.flatMap(v=>v.map((x,k)=>Math.round(65535*(x-lo[k])/(hi[k]-lo[k]||1)))))),
   nor:push(new Int8Array(ids.flatMap(i=>normals[i].map(x=>Math.round(x*127)))))};
  parts.push(part);
  console.log(key,lo.map(x=>+x.toFixed(3)),hi.map(x=>+x.toFixed(3)));
 }
}
const head=Buffer.from(JSON.stringify({credit:j.asset.extras,track:cls?.799:.7375,radius:cls?.335:.289,axles:cls?[-1.519,1.335]:[-1.285,1.285],parts,pictures}));
const pad=Buffer.alloc((4-head.length%4)%4,32),len=Buffer.alloc(4);
len.writeUInt32LE(head.length+pad.length);
fs.writeFileSync('data/cars/'+kind+'.bin',Buffer.concat([len,head,pad,...chunks]));
