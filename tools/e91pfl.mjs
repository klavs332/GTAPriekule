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
// The two bonnets end along different lines. The corner behind that of the saloon, in front of the windscreen pillar,
// is cut from the bonnet of the Touring, so it meets its own pillar, and reaches a little under the other bonnet. Planes are [a,b,c,d]: inside where a|x|+by+cz+d>0.
const bonnet=o=>o.lo[0]<-.7&&o.hi[0]>.7&&o.lo[2]<-1.9&&o.hi[2]>-1,CORNER=[[.582,0,1,.3060],[1,0,0,-.70]];
// The panel under the wipers. The bonnet of the saloon is a little lower here, so it goes down too, and it is black like the real one.
const scuttle=(p,o)=>p.group==='cabin'&&p.role==='paint'&&o.lo[0]<-.7&&o.hi[0]>.7&&o.lo[2]<-.95&&o.hi[2]<-.6&&o.hi[1]<1;
// The recess for the screen in the dashboard, see fullScreen in src/e90-options.js.
const RECESS=[[[-1,0,0,.165],[0,1,0,-.887],[0,0,1,.60],[0,0,-1,-.43]]];
// The openings for the vents in the silver trim, a little under the edges of the inserts. The trim also stands clear of the dashboard behind it.
const VENTS=[[[-1,0,0,.1630]],[[1,0,0,-.566],[-1,0,0,.690]]].map(q=>[...q,[0,1,0,-.8150],[0,-1,0,.8562]]),proud=([x,y,z])=>[x,y,z+.0025];
// The door linings and the roof of the saloon end raggedly behind the rear seats. src/e90-options.js goes on from here.
const END={door:[[0,0,-1,1.00]],lining:[[0,0,-1,1.10]]};
// Both arches are lined by the Touring, but the edges of the panels turn in as far as the liner or further, and paint shows through it.
// So those flanges go, and the liner starts right behind the edge of the paint. EDGES: how far that edge is from the axle, in
// millimetres every 15 degrees, from the sill or bumper behind the wheel over the top to the one in front.
const EDGES={front:[[376,369,369,370,370,370,370,369,367,366,364,364,366,370],-1.38],rear:[[380,373,363,360,360,361,354,347,346,347,347,349,353,361],1.38]};
const arch=([x,y,z])=>{const [edge,axle]=z<0?EDGES.front:EDGES.rear,dy=y-.313,dz=z-axle,r=Math.hypot(dy,dz),i=(Math.atan2(dy,dz)*180/Math.PI+15)/15,j=Math.min(12,Math.floor(i));
 return {r,dy,dz,axle,side:Math.abs(x),edge:i<0?0:(edge[j]+(edge[j+1]-edge[j])*(i-j))/1000}};
const flange=(p,at)=>{
 if(p.group!=='body'||p.role!=='paint')return false;
 const q=at.map(arch);if(q.some(c=>!c.edge||c.side<.7||c.r>c.edge+.014))return false;
 const [u,v]=[1,2].map(k=>[0,1,2].map(j=>at[k][j]-at[0][j])),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 return Math.abs(n[1]*q[0].dy+n[2]*q[0].dz)/q[0].r>.7*Math.hypot(...n);
};
const liner=(p,o)=>p.group==='body'&&p.role==='black'&&o.hi[0]>.85&&o.lo[1]<.2&&o.hi[1]>.6&&o.hi[1]<.7&&o.hi[2]-o.lo[2]>.7&&o.hi[2]<2;
const closer=at=>{
 const [x,y,z]=at,{r,dy,dz,axle,side,edge}=arch(at);if(side<.6||r>.43||r<.33||!edge)return [x,y,z];
 const k=(edge+.009)/r,a=Math.atan2(dy,dz)*180/Math.PI,inset=a>110?.009:.006+.014*Math.max(0,1-a/70);
 return [Math.sign(x)*(side-inset*(side>.8)),.313+dy*k,axle+dz*k];
};
// src/e90-options.js draws the vents and the knob of the gear lever itself.
const drawn=(p,o)=>p.group==='dash'&&(p.role==='inlay'&&o.hi[0]-o.lo[0]<.4||p.role!=='door'&&o.lo[1]>.57&&o.hi[1]<.70&&o.lo[0]>-.02&&o.hi[0]<.04);
// The lower dashboard and the gear lever are cut from the same material as the seats, but are never coloured with them.
const panel=o=>o.hi[2]<-.3||o.lo[2]<-.1&&o.hi[2]<.1&&o.hi[0]-o.lo[0]<.3;
const out=[];
/** `inside` keeps only what lies within all planes, `outside` everything else. */
function take(car,ao,keep,{rename=p=>p.role,widen=()=>1,lower=()=>0,shape=()=>null,inside=()=>null,outside=()=>null}={}){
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
   const o=of.get(all[i]);if(!keep(p,o)||flange(p,[0,1,2].map(k=>[0,1,2].map(j=>p.pos[all[i+k]*3+j]))))continue;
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
const front=(p,o)=>p.group==='body'&&nose(o),lid=(p,o)=>p.group==='body'&&p.role==='paint'&&bonnet(o);
take(touring,shade('e91'),(p,o)=>lid(p,o)||!front(p,o)&&!(p.group==='cabin'&&(p.role==='fittings'||p.role==='mirror')),{rename:(p,o)=>scuttle(p,o)?'black':p.role,lower:(p,o)=>scuttle(p,o)?.015:0,shape:(p,o)=>liner(p,o)?closer:null,inside:(p,o)=>lid(p,o)?CORNER:scuttle(p,o)?[[-1,0,0,.69]]:null});
// Its ends belong to the pillars and stay as they were.
take(touring,shade('e91'),scuttle,{inside:()=>[[1,0,0,-.69]]});
// The lamps of the saloon have materials of their own in src/e90.js, here called by other names than those of the Touring.
take(saloon,shade('e90'),(p,o)=>p.group==='dash'&&!drawn(p,o)||p.group==='body'&&nose(o)||p.group==='cabin'&&['paint','mirror'].includes(p.role)&&mirror(o),
 {rename:(p,o)=>p.group==='cabin'&&p.role==='paint'?'fittings':p.group==='body'&&p.role==='reflector'?'bowl':p.group==='dash'&&p.role==='leather'&&panel(o)?'dash':p.role,widen:p=>p.group==='body'?WIDER:1,outside:p=>p.group!=='dash'?null:p.role==='dash'?RECESS:p.role==='inlay'?VENTS:p.role==='leather'?[[[1,0,0,-.655],[0,0,1,-.90]]]:null,inside:p=>p.group==='dash'&&END[p.role]||null,shape:p=>p.group==='dash'&&p.role==='inlay'?proud:null});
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
