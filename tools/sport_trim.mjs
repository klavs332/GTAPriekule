// node tools/sport_trim.mjs gc8|gsx|c5   (after three-imports.mjs, before car_ao.mjs)
// Drops the engine, the floor and every other triangle of the body that no view from outside shows, and packs what is left.
import fs from 'node:fs';
import {BufferAttribute,BufferGeometry} from 'three';
import {seenOnly} from './car_seen.mjs';
const file='data/cars/'+process.argv[2]+'.bin',raw=fs.readFileSync(file),start=4+raw.readUInt32LE(0),model=JSON.parse(raw.subarray(4,start));
const read=(Type,at,n)=>new Type(raw.buffer.slice(raw.byteOffset+start+at,raw.byteOffset+start+at+n*Type.BYTES_PER_ELEMENT));
const chunks=[];let offset=0;
const push=a=>{const at=offset,pad=(4-a.byteLength%4)%4;chunks.push(Buffer.from(a.buffer,a.byteOffset,a.byteLength),Buffer.alloc(pad));offset+=a.byteLength+pad;return at};
const parts=model.parts.map(p=>{
 const packed=read(Uint16Array,p.pos,p.count*3),pos=Float32Array.from(packed,(v,i)=>p.lo[i%3]+(p.hi[i%3]-p.lo[i%3])*v/65535);
 const lods=p.lods.map(([at,n,bytes])=>{
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(pos,3));
  g.setIndex(new BufferAttribute(Uint32Array.from(read(bytes===2?Uint16Array:Uint32Array,at,n)),1));return g;
 });
 return {p,packed,normals:read(Int8Array,p.nor,p.count*3),lods};
});
for(const lod of [0,1])seenOnly(parts.filter(({p})=>p.group!=='wheel').map(({p,lods})=>({g:lods[lod],clear:p.role==='glass'})));
// The thin blade of the rear wing on the C5 did not survive the simpler level. It keeps the full one, 58 triangles.
if(process.argv[2]==='c5')for(const {p,lods:[full,far]} of parts)if(p.role==='black'&&p.group!=='wheel'){
 const at=full.attributes.position,wing=(g,yes)=>{
  const x=g.index.array,out=[];
  for(let i=0;i<x.length;i+=3)if([0,1,2].every(k=>at.getZ(x[i+k])>1.6&&at.getY(x[i+k])>.95)===yes)out.push(x[i],x[i+1],x[i+2]);
  return out;
 };
 far.setIndex([...wing(far,false),...wing(full,true)]);
}
model.parts=parts.flatMap(({p,packed,normals,lods})=>{
 const lists=lods.map(g=>Array.from(g.index.array)),used=[...new Set(lists.flat())].sort((a,b)=>a-b),to=new Map(used.map((v,i)=>[v,i]));
 if(!lists[0].length||!lists[1].length)return [];
 const take=(a,Type)=>Type.from(used.flatMap(i=>[a[3*i],a[3*i+1],a[3*i+2]]));
 return [{...p,count:used.length,lods:lists.map(l=>[push(Uint16Array.from(l,i=>to.get(i))),l.length,2]),pos:push(take(packed,Uint16Array)),nor:push(take(normals,Int8Array))}];
});
const head=Buffer.from(JSON.stringify(model)),pad=Buffer.alloc((4-head.length%4)%4,32),len=Buffer.alloc(4);len.writeUInt32LE(head.length+pad.length);
const made=Buffer.concat([len,head,pad,...chunks]);fs.writeFileSync(file,made);console.log(file,raw.length,'->',made.length,'bytes');
