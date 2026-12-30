// The Touring from before the 2008 facelift: data/cars/e91pfl.bin, made of the two finished cars.
//   node tools/e91pfl.mjs
// Body from the E91 (Nieve5677), nose, door mirrors and the driver's place from the E90 (DEMON_SCARY1235), both CC BY 4.0,
// see tools/e91.mjs and tools/e90.mjs. The real saloon and Touring share these parts. Every vertex keeps the
// shading it had in its own car, so car_ao.mjs is not needed. Run it again when either of the two files changes.
import fs from 'node:fs';
import {readCar,panels} from './car_file.mjs';
const touring=readCar('e91'),saloon=readCar('e90'),WIDER=1.025; // the nose of the saloon model is 2 cm narrower
const shade=kind=>{const b=fs.readFileSync('data/cars/'+kind+'.ao.bin');let at=0;return n=>b.subarray(at,at+=n)};
// Everything ahead of the front axle, the bonnet, the front wings and the small repeaters in them. The floor stays.
const nose=o=>o.lo[2]<-1.45&&o.hi[2]<0||o.hi[2]<-.78&&o.lo[1]>.5&&o.hi[1]<.7&&Math.abs(o.lo[0]+o.hi[0])/2>.8;
const mirror=o=>Math.min(Math.abs(o.lo[0]),Math.abs(o.hi[0]))>.72&&o.lo[1]>.9&&o.hi[1]<1.1&&o.lo[2]>-.6&&o.hi[2]<-.3;
// The corner between the bonnet, the wing and the windscreen pillar.
const corner=o=>o.lo[2]>-.8&&o.hi[2]<-.6&&o.lo[1]>.85&&o.hi[1]<.96&&Math.max(Math.abs(o.lo[0]),Math.abs(o.hi[0]))<.8;
// The lower dashboard and the gear lever are cut from the same material as the seats, but are never coloured with them.
const panel=o=>o.hi[2]<-.3||o.lo[2]<-.1&&o.hi[2]<.1&&o.hi[0]-o.lo[0]<.3;
const cowl=o=>o.lo[0]<-.7&&o.hi[0]>.7&&o.lo[2]<-.95&&o.hi[2]<-.65&&o.lo[1]>.8;
const out=[];
function take(car,ao,keep,rename=p=>p.role,widen=()=>1){
 for(const p of car.parts){
  const cavity=ao(p.count),n=p.lods[0].length,all=[...p.lods[0],...p.lods[1]],of=new Map(),made=new Map();
  // Both levels share their corners, so a panel is found once for both.
  for(const o of panels(p,all))for(const v of o.index)of.set(v,o);
  for(let i=0;i<all.length;i+=3){
   const o=of.get(all[i]);if(!keep(p,o))continue;
   const role=rename(p,o),wide=widen(p,o);
   let q=out.find(x=>x.group===p.group&&x.role===role);
   if(!q)out.push(q={group:p.group,role,polished:p.polished,pos:[],nor:[],cavity:[],lods:[[],[]]});
   q.polished||=p.polished;if(!made.has(role))made.set(role,new Map());
   const slot=made.get(role);
   for(let k=0;k<3;k++){
    const v=all[i+k];
    if(!slot.has(v)){
     slot.set(v,q.pos.length/3);q.cavity.push(cavity[v]);
     for(let j=0;j<3;j++){q.pos.push(p.pos[v*3+j]*(j?1:wide));q.nor.push(p.nor[v*3+j])}
    }
    q.lods[i<n?0:1].push(slot.get(v));
   }
  }
 }
}
take(touring,shade('e91'),(p,o)=>!(p.group==='body'&&nose(o))&&!(p.group==='cabin'&&(p.role==='fittings'||p.role==='mirror'||p.role==='black'&&mirror(o))));
// The lamps of the saloon have materials of their own in src/e90.js, here called by other names than those of the Touring.
take(saloon,shade('e90'),(p,o)=>p.group==='dash'||p.group==='body'&&(nose(o)||p.role==='black'&&cowl(o)||p.role==='paint'&&corner(o))||p.group==='cabin'&&['paint','mirror'].includes(p.role)&&mirror(o),
 (p,o)=>p.group==='cabin'&&p.role==='paint'?'fittings':p.group==='body'&&p.role==='reflector'?'bowl':p.group==='dash'&&p.role==='leather'&&panel(o)?'dash':p.role,(p,o)=>p.group==='body'?WIDER:1);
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
const head=Buffer.from(JSON.stringify({...touring.head,credit:[touring.head.credit,saloon.head.credit],lo,hi,parts,pictures:{}})),pad=Buffer.alloc((4-(head.length+4)%4)%4,32),len=Buffer.alloc(4);
len.writeUInt32LE(head.length+pad.length);
fs.writeFileSync('data/cars/e91pfl.bin',Buffer.concat([len,head,pad,...chunks]));
fs.writeFileSync('data/cars/e91pfl.ao.bin',Buffer.from(out.flatMap(q=>q.cavity)));
console.log('box',lo.map(v=>v.toFixed(3)).join(),'to',hi.map(v=>v.toFixed(3)).join(),(fs.statSync('data/cars/e91pfl.bin').size/1e6).toFixed(2)+' MB');
