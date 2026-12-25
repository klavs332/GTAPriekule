import * as T from 'three';
import {H} from './height.js';
import {surface,town} from './town.js';
import {winter} from './season.js';
import {light,medium,pick} from './device.js';
// Snow that has gathered: soft drifts along house walls and fences, and the banks that the plough leaves on both
// sides of a street. Nothing here stops a car. A square of the town gets its snow when the car first comes near.
const CELL=120,key=(i,j)=>i*4096+j;
const noise=(x,z)=>.5+.25*Math.sin(x*.71+Math.sin(z*.37)*2)+.25*Math.sin(z*.83+Math.sin(x*.29)*2.3);
const cells=new Map();
const cellAt=(x,z)=>{const k=key(Math.floor(x/CELL)+2000,Math.floor(z/CELL)+2000);let c=cells.get(k);if(!c)cells.set(k,c={runs:[],paths:[]});return c};
/** Cuts a line into short pieces and hands each to the square it lies in. `side` 1 or -1 is where the snow lies, seen along the line. */
function run(kind,p,side,offset){
 for(let i=1;i<p.length;i++){
  const [a,b]=p[i-1],[c,d]=p[i],len=Math.hypot(c-a,d-b);if(len<.8)continue;
  const n=Math.max(1,Math.ceil(len/24));
  for(let k=0;k<n;k++){
   const x=a+(c-a)*k/n,z=b+(d-b)*k/n,X=a+(c-a)*(k+1)/n,Z=b+(d-b)*(k+1)/n;
   cellAt((x+X)/2,(z+Z)/2).runs.push([kind,x,z,X,Z,side,offset]);
  }
 }
}
function sort(){
 for(const b of town.buildings){
  const p=b.p,area=p.reduce((s,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return s+x*v-u*z},0);
  if(b.canopy)continue;
  const ring=p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1]?p:[...p,p[0]];
  run('wall',ring,area>0?-1:1,.02);
 }
 for(const p of town.fences.concat(town.streetYards.fences.map(([,p])=>p))){run('fence',p,1,0);run('fence',p,-1,0)}
 for(const r of town.roads)if(r.w>=3.4&&!r.circle&&!r.bridge&&r.k!=='raceway'&&r.k!=='airfield'&&r.name)for(const s of [-1,1])run('plough',r.p,s,r.w/2+.36);
 for(const {p,w} of town.frontPaths)for(const [x,z] of p)cellAt(x,z).paths.push([x,z,w/2+.7]);
}
// Across a drift: [distance from the wall, height], as shares of its width and height.
const against=[[0,1],[.22,.90],[.55,.40],[.82,.10],[1,-.06]],ridge=[[0,-.08],[.16,.42],[.40,1],[.66,.62],[.86,.16],[1,-.08]];
function build(cell){
 const pos=[],nor=[],index=[],step=pick(9,9,2.4,1.5);
 for(const [kind,x,z,X,Z,side,offset] of cell.runs){
  const len=Math.hypot(X-x,Z-z),dx=(X-x)/len,dz=(Z-z)/len,sx=-dz*side,sz=dx*side,n=Math.max(1,Math.round(len/step)),form=kind==='plough'?ridge:against;
  let before=null;
  for(let i=0;i<=n;i++){
   const a=x+dx*len*i/n+sx*offset,b=z+dz*len*i/n+sz*offset,much=noise(a*1.1,b*1.1),fine=noise(a*3.3+5,b*3.3);
   let wide=kind==='plough'?.55+.55*much:kind==='fence'?.45+.5*much:.55+.75*much,high=kind==='plough'?.08+.20*much+.07*fine:kind==='fence'?.06+.15*much:.08+.24*much;
   const mx=a+sx*wide*.6,mz=b+sz*wide*.6;
   // Doors, drives and paved yards are kept clear.
   if(surface({x:mx,z:mz}).type!==2||cell.paths.some(([u,v,r])=>(u-mx)**2+(v-mz)**2<r*r))high=0;
   if(!high){before=null;continue}
   const first=pos.length/3;
   form.forEach(([t,h],k)=>{
    const px=a+sx*wide*t,pz=b+sz*wide*t;pos.push(px,H(px,pz)+high*h+(k===form.length-1||kind==='plough'&&!k?-.02:0),pz);
    const [u,v]=form[Math.max(0,k-1)],[U,V]=form[Math.min(form.length-1,k+1)],slope=(V-v)*high/Math.max(.05,(U-u)*wide)*.8,l=Math.hypot(1,slope);
    nor.push(-sx*slope/l,1/l,-sz*slope/l);
   });
   if(before!==null)for(let k=0;k<form.length-1;k++){
    const p=before+k,q=first+k;
    if(side>0)index.push(p,q,p+1,q,q+1,p+1);else index.push(p,p+1,q,q,p+1,q+1);
   }
   before=first;
  }
 }
 if(!index.length)return null;
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3));geo.setIndex(index);geo.computeBoundingSphere();
 return geo;
}
/** Returns what world.js calls with the place of the car. */
export function drifts(scene){
 if(!winter||light||medium)return ()=>{};
 sort();
 const material=new T.MeshLambertMaterial({color:0xdfe6ee,side:T.DoubleSide}),reach=pick(0,0,130,210),shown=new Set();
 let I=null,J=null,waiting=[];
 function make(cell){
  const geo=build(cell);cell.mesh=geo?new T.Mesh(geo,material):null;
  if(cell.mesh){cell.mesh.receiveShadow=true;cell.mesh.name='Priekule · sniega kupenas';cell.mesh.matrixAutoUpdate=false;shown.add(cell.mesh);scene.add(cell.mesh)}
 }
 return (x,z)=>{
  // While driving one square a frame, everything at once only at the start or after a jump.
  if(waiting.length)make(waiting.pop());
  const i=Math.floor(x/30),j=Math.floor(z/30);if(i===I&&j===J)return;
  const jumped=I===null||Math.abs(I-i)+Math.abs(J-j)>3;I=i;J=j;
  const seen=new Set(),n=Math.ceil(reach/CELL),a=Math.floor(x/CELL),b=Math.floor(z/CELL);waiting=[];
  for(let u=a-n;u<=a+n;u++)for(let v=b-n;v<=b+n;v++){
   if(Math.hypot((u+.5)*CELL-x,(v+.5)*CELL-z)>reach+CELL*.7)continue;
   const cell=cells.get(key(u+2000,v+2000));if(!cell)continue;
   if(cell.mesh===undefined){if(jumped)make(cell);else waiting.push(cell)}
   if(cell.mesh){cell.mesh.visible=true;seen.add(cell.mesh);shown.add(cell.mesh)}
  }
  for(const m of shown)if(!seen.has(m)){m.visible=false;shown.delete(m)}
 };
}
