// Makes a car of the panels of finished ones: chooses, cuts and moves them, and writes data/cars/<kind>.bin and .ao.bin.
import fs from 'node:fs';
import {panels} from './car_file.mjs';
/** The shading of a finished car, part by part in the order of readCar(). */
export const shade=kind=>{const b=fs.readFileSync('data/cars/'+kind+'.ao.bin');let at=0;return n=>b.subarray(at,at+=n)};
export function workbench(){
 const out=[];
 /** `inside` keeps only what lies within all planes, `outside` everything else. */
 const take=(car,ao,keep,{skip=()=>false,rename=p=>p.role,widen=()=>1,lower=()=>0,shape=()=>null,inside=()=>null,outside=()=>null}={})=>{
  for(const p of car.parts){
   const cavity=ao(p.count),n=p.lods[0].length,all=[...p.lods[0],...p.lods[1]],of=new Map(),made=new Map();
   // Both levels share their corners, so a panel is found once for both.
   for(const o of panels(p,all))for(const v of o.index)of.set(v,o);
   const corner=v=>({v,at:[...p.pos.slice(v*3,v*3+3),...p.nor.slice(v*3,v*3+3),cavity[v]]});
   const side=(q,[a,b,c,d])=>a*Math.abs(q.at[0])+b*q.at[1]+c*q.at[2]+d;
   const halves=(poly,plane)=>{
    const yes=[],no=[];
    poly.forEach((q,i)=>{const r=poly[(i+1)%poly.length],d=side(q,plane),e=side(r,plane);(d>0?yes:no).push(q);if(d>0!==e>0){const f=d/(d-e),x={at:q.at.map((v,k)=>v+(r.at[k]-v)*f)};yes.push(x);no.push(x)}});
    return [yes,no];
   };
   for(let i=0;i<all.length;i+=3){
    const o=of.get(all[i]);if(!keep(p,o)||skip(p,[0,1,2].map(k=>[0,1,2].map(j=>p.pos[all[i+k]*3+j]))))continue;
    const role=rename(p,o),wide=widen(p,o),down=lower(p,o),bent=shape(p,o),within=inside(p,o),cut=outside(p,o);
    let polys=[[0,1,2].map(k=>corner(all[i+k]))];
    if(within)for(const plane of within)polys=polys.map(q=>halves(q,plane)[0]);
    for(const region of cut||[])polys=polys.filter(q=>q.length>2).flatMap(q=>{if(q.every(c=>c.at[1]<=.8))return [q];let rest=q;const kept=[];for(const plane of region){const [yes,no]=halves(rest,plane);kept.push(no);rest=yes}return rest.length<3?[q]:kept});
    polys=polys.filter(q=>q.length>2);if(!polys.length)continue;
    let q=out.find(x=>x.group===p.group&&x.role===role);
    if(!q)out.push(q={group:p.group,role,polished:p.polished,pos:[],nor:[],cavity:[],lods:[[],[]]});
    q.polished||=p.polished;if(!made.has(role))made.set(role,new Map());
    const slot=made.get(role),index=({v,at})=>{
     if(v!=null&&slot.has(v))return slot.get(v);
     const n=q.pos.length/3;if(v!=null)slot.set(v,n);
     const l=Math.hypot(at[3],at[4],at[5])||1;
     const [x,y,z]=bent?bent(at):at;q.pos.push(x*wide,y-down,z);q.nor.push(at[3]/l,at[4]/l,at[5]/l);q.cavity.push(Math.round(at[6]));return n;
    };
    for(const poly of polys){const k=poly.map(index);for(let j=2;j<k.length;j++)q.lods[i<n?0:1].push(k[0],k[j-1],k[j])}
   }
  }
 }
 /** `about`: what the head of the file says besides its parts. */
 const write=(kind,about)=>{
  const chunks=[],parts=[],lo=[9,9,9],hi=[-9,-9,-9];let size=0;
  const push=a=>{const u=Buffer.from(a.buffer,a.byteOffset,a.byteLength),at=size,pad=(4-u.length%4)%4;chunks.push(u,Buffer.alloc(pad));size+=u.length+pad;return at};
  for(const q of out){
   const n=q.pos.length/3,a=[9,9,9],b=[-9,-9,-9];
   q.pos.forEach((v,i)=>{a[i%3]=Math.min(a[i%3],v);b[i%3]=Math.max(b[i%3],v)});if(q.group!=='dash')for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],a[i]);hi[i]=Math.max(hi[i],b[i])}
   const k=q.polished?32767:127,Normal=q.polished?Int16Array:Int8Array;
   const part={group:q.group,role:q.role,count:n,lo:a,hi:b,pos:push(Uint16Array.from(q.pos,(v,i)=>Math.round((v-a[i%3])/((b[i%3]-a[i%3])||1)*65535))),nor:push(Normal.from(q.nor,v=>Math.max(-k,Math.min(k,Math.round(v*k)))))};
   if(q.polished)part.normal16=true;
   part.lods=q.lods.map(l=>{const x=n<65536?new Uint16Array(l):new Uint32Array(l);return [push(x),x.length,x.BYTES_PER_ELEMENT]});
   parts.push(part);console.log((q.group+' '+q.role).padEnd(16),n,'vertices',q.lods.map(l=>l.length/3).join(' / '),'triangles');
  }
  const head=Buffer.from(JSON.stringify({...about,lo,hi,parts})),pad=Buffer.alloc((4-(head.length+4)%4)%4,32),len=Buffer.alloc(4);
  len.writeUInt32LE(head.length+pad.length);
  fs.writeFileSync('data/cars/'+kind+'.bin',Buffer.concat([len,head,pad,...chunks]));
  fs.writeFileSync('data/cars/'+kind+'.ao.bin',Buffer.from(out.flatMap(q=>q.cavity)));
  console.log('box',lo.map(v=>v.toFixed(3)).join(),'to',hi.map(v=>v.toFixed(3)).join(),(fs.statSync('data/cars/'+kind+'.bin').size/1e6).toFixed(2)+' MB');
 };
 return {take,write};
}
