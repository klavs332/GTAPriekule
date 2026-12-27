// GT Cars: Hyperspeed, Audi A4 Avant Quattro (B6), CC BY 4.0.
// https://sketchfab.com/3d-models/audi-a4-avant-quattro-b6-fa1fc52f70de481cbe1da286472c5cb3
// node tools/a4.mjs audi_a4_avant_quattro_b6.glb
// node tools/car_ao.mjs a4
import fs from 'node:fs';
const raw=fs.readFileSync(process.argv[2]),n=raw.readUInt32LE(12);
const j=JSON.parse(raw.subarray(20,20+n)),bin=raw.subarray(28+n);
if(!j.asset.extras.source.endsWith('fa1fc52f70de481cbe1da286472c5cb3'))throw Error('Expected the B6 Avant');
function read(i){
 const a=j.accessors[i],b=j.bufferViews[a.bufferView],T=a.componentType===5126?Float32Array:Uint32Array;
 const k={SCALAR:1,VEC2:2,VEC3:3}[a.type],step=(b.byteStride||k*4)/4;
 const v=new T(bin.buffer,bin.byteOffset+(b.byteOffset||0)+(a.byteOffset||0),step*(a.count-1)+k);
 return Array.from({length:a.count},(_,i)=>Array.from(v.subarray(i*step,i*step+k)));
}
const chunks=[],parts=[],pictures={};let offset=0;
function push(a){
 const at=offset,pad=(4-a.byteLength%4)%4;
 chunks.push(Buffer.from(a.buffer,a.byteOffset,a.byteLength),Buffer.alloc(pad));
 offset+=a.byteLength+pad;return at;
}
const roles={Badges1:'badge',Chrome1:'chrome',HeadlightGlass1:'clear',Lights1:'lamp',Paint1:'paint',Plastic1:'black',TaillightGlass1:'tail',Windows1:'glass',Interior1:'inside'};
for(const mesh of j.meshes){
 const p=mesh.primitives[0],role=roles[j.materials[p.material].name.replace('Mtl','')];
 if(!role)continue; // keep the game's animated wheels, brakes and Latvian plates
 const xyz=read(p.attributes.POSITION).map(([x,y,z])=>[(x+235.0575)*.242,(z-54.81)*.228,(-670.857-y)*.239]);
 const normals=read(p.attributes.NORMAL).map(([x,y,z])=>[x,z,-y]);
 const uv=read(p.attributes.TEXCOORD_0),tri=read(p.indices).flat(),groups=new Map();
 for(let i=0;i<tri.length;i+=3){
  const face=tri.slice(i,i+3),[x,y,z]=xyz[face[0]];
  if(role==='badge'&&x>.4&&z>2)continue; // the original 1.8 T badge
  const cabin=['inside','glass'].includes(role)||face.every(k=>xyz[k][1]>.95);
  const surface=role==='lamp'&&z>0?'rear':role==='paint'&&y>.93&&z<-.4&&face.some(k=>Math.abs(xyz[k][0])>.89)?'mirror':role;
  const key=(cabin?'cabin':'body')+' '+surface;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(...face);
 }
 for(const [key,list] of groups){
  const [group,role]=key.split(' '),ids=[...new Set(list)],map=new Map(ids.map((id,i)=>[id,i]));
  const pos=ids.map(i=>xyz[i]),lo=[0,1,2].map(k=>Math.min(...pos.map(v=>v[k]))),hi=[0,1,2].map(k=>Math.max(...pos.map(v=>v[k])));
  const ix=new Uint16Array(list.map(i=>map.get(i))),lod=[push(ix),ix.length,2];
  const part={group,role,count:ids.length,lo,hi,lods:[lod,lod],
   pos:push(new Uint16Array(pos.flatMap(v=>v.map((x,k)=>Math.round(65535*(x-lo[k])/(hi[k]-lo[k]||1)))))),
   nor:push(new Int8Array(ids.flatMap(i=>normals[i].map(x=>Math.round(x*127)))))};
  if(['badge','inside','lamp','rear','tail'].includes(role))part.uv=push(new Float32Array(ids.flatMap(i=>uv[i])));
  parts.push(part);
  console.log(key,lo.map(x=>+x.toFixed(3)),hi.map(x=>+x.toFixed(3)));
 }
}
for(const [role,id] of [['badge',0],['lamp',4]]){
 const im=j.images[id],v=j.bufferViews[im.bufferView];
 pictures[role]=[push(bin.subarray(v.byteOffset,v.byteOffset+v.byteLength)),v.byteLength,im.mimeType];
}
const head=Buffer.from(JSON.stringify({credit:j.asset.extras,track:.758,radius:.317,axles:[-1.325,1.325],parts,pictures}));
const pad=Buffer.alloc((4-head.length%4)%4,32),len=Buffer.alloc(4);
len.writeUInt32LE(head.length+pad.length);
fs.writeFileSync('data/cars/a4.bin',Buffer.concat([len,head,pad,...chunks]));
