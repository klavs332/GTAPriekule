// Reads a finished data/cars/<kind>.bin back into plain triangles, for tools that make one car out of two.
import fs from 'node:fs';
/** Every part as {group,role,count,polished,pos,nor,lods:[index,index]}, metres. */
export function readCar(kind){
 const b=fs.readFileSync('data/cars/'+kind+'.bin'),n=b.readUInt32LE(0),head=JSON.parse(b.subarray(4,4+n)),at=4+n;
 const cut=(C,o,k)=>new C(b.buffer.slice(b.byteOffset+at+o,b.byteOffset+at+o+k*C.BYTES_PER_ELEMENT));
 return {head,parts:head.parts.map(p=>{
  const q=cut(Uint16Array,p.pos,p.count*3),k=p.normal16?32767:127;
  return {group:p.group,role:p.role,count:p.count,polished:!!p.normal16,
   pos:Float32Array.from(q,(v,i)=>p.lo[i%3]+(p.hi[i%3]-p.lo[i%3])*v/65535),nor:Float32Array.from(cut(p.normal16?Int16Array:Int8Array,p.nor,p.count*3),v=>v/k),
   lods:p.lods.map(([o,c,w])=>cut(w===2?Uint16Array:Uint32Array,o,c))};
 })};
}
/** Splits the triangles of one level into connected panels: corners at the same place belong together. */
export function panels(p,index){
 const id=new Map(),of=new Int32Array(p.count),up=[];
 for(let i=0;i<p.count;i++){const k=[0,1,2].map(j=>Math.round(p.pos[i*3+j]*4000)).join();if(!id.has(k)){id.set(k,up.length);up.push(up.length)}of[i]=id.get(k)}
 const root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
 for(let i=0;i<index.length;i+=3){up[root(of[index[i]])]=root(of[index[i+1]]);up[root(of[index[i+2]])]=root(of[index[i+1]])}
 const out=new Map();
 for(let i=0;i<index.length;i+=3){
  const r=root(of[index[i]]);if(!out.has(r))out.set(r,{index:[],lo:[9,9,9],hi:[-9,-9,-9]});
  const o=out.get(r);for(let k=0;k<3;k++){const v=index[i+k];o.index.push(v);for(let j=0;j<3;j++){o.lo[j]=Math.min(o.lo[j],p.pos[v*3+j]);o.hi[j]=Math.max(o.hi[j],p.pos[v*3+j])}}
 }
 return [...out.values()];
}
