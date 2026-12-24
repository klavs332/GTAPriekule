import * as T from 'three';
import {town,closest,aabb} from './town.js';
import {roadHeight,clamp} from './height.js';
import {island} from './roundabout.js';
import {lotAt} from './places.js';
import {pick} from './device.js';
import {roadMeshes} from './road-quad.js';
import {crossings} from './road-markings.js';

const street=r=>!!r.name&&r.w>=4.5&&!r.circle&&!r.dirt;
const distance=([x,z],[u,v])=>Math.hypot(u-x,v-z);

// OSM represents a footway by its centre line. The drawn road width is
// approximate, so sometimes this line is right on the edge of the asphalt.
// Fit the kerb to the street, leaving the wider planted verges intact.
function section([x,z],dx,dz,half){
  if((x-island.x)**2+(z-island.z)**2<32**2)return; // bespoke paving at the gate
  const q=closest(x,z,false,street),s=q.s;
  if(!s||Math.abs(dx*s.dx+dz*s.dz)*Math.sqrt(s.inv)<.91)return;
  const gap=q.d-s.r.w/2;
  if(gap< -1.25||gap>5.5)return;
  const across=dx*(z-q.z)-dz*(x-q.x);
  if(Math.abs(across)<.88*q.d)return;
  const side=Math.sign(across),nx=-side*dz,nz=side*dx;
  const offset=(gap-.08)*q.d/Math.abs(across);
  // Ease a narrow strip into the kerb. Use the actual clearance, so a
  // small bend in a nearly parallel path cannot make the verge disappear.
  const t=clamp((gap-1.68)/.34,0,1);
  const verge=t*t*(3-2*t);
  const inset=offset+(half-offset)*verge;
  const width=Math.max(1.5,inset+half);
  const at=d=>[x+nx*(d-inset),z+nz*(d-inset)];
  const a=at(0),b=at(width),mid=at(width/2);
  // Keep the entire section clear of intersecting streets and driveways.
  if(lotAt(...mid,.9))return;
  for(const p of [a,mid,b]){
    const {d,s}=closest(...p);
    if(s&&d<s.r.w*.5+.035)return;
  }
  return {a,b,side,street:s.r.name};
}

function outlines(){
 const runs=[];
 for(const r of town.roads){
  if(r.k!=='footway')continue;
  const points=[r.p[0]];
  for(let i=1;i<r.p.length;i++){
    const [x,z]=r.p[i-1],[u,v]=r.p[i],n=Math.ceil(Math.hypot(u-x,v-z));
    for(let j=1;j<=n;j++)points.push([x+(u-x)*j/n,z+(v-z)*j/n]);
  }
  let run=[];
  function finish(){
    if(run.length>=6){
      // Traverse every run with the street on the left. Both sides share
      // the same winding and the same orientation of the texture.
      if(run[0].side<0)run.reverse();
      // Some footways are split into several ways at a bridge or crossing.
      // Weld their common endpoints to avoid overlapping ramps.
      const meets=(a,b)=>distance(a.a,b.a)<.8&&distance(a.b,b.b)<.8;
      const prev=runs.findIndex(p=>meets(p.at(-1),run[0]));
      if(prev>=0)run=runs.splice(prev,1)[0].slice(0,-1).concat(run);
      const next=runs.findIndex(p=>meets(run.at(-1),p[0]));
      if(next>=0)run=run.slice(0,-1).concat(runs.splice(next,1)[0]);
      runs.push(run);
    }
    run=[];
  }
  for(let i=0;i<points.length;i++){
    const [x,z]=points[i-1]||points[i],[u,v]=points[i+1]||points[i];
    const len=Math.hypot(u-x,v-z);
    const q=len>.01&&section(points[i],(u-x)/len,(v-z)/len,r.w/2);
    const prev=run.at(-1);
    if(!q||prev&&(prev.side!==q.side||prev.street!==q.street||distance(prev.a,q.a)>1.65||distance(prev.b,q.b)>1.65))finish();
    if(q)run.push(q);
  }
  finish();
 }
 return runs.map(run=>{
   const p=run.map(q=>q.a).concat(run.map(q=>q.b).reverse());
   return {p,box:aabb(p)};
 });
}

// The same outlines form the low-resolution paving on distant tiles and
// the mask that keeps grass out of the near geometry.
export const walks=outlines();

// One repeating four-metre atlas. Kerb joints are a metre apart. The
// footway uses staggered concrete pavers between two rows of end blocks.
function paving(){
  const c=document.createElement('canvas'),s=pick(.5,.75,1);
  c.width=1024*s;c.height=512*s;
  const g=c.getContext('2d');
  g.scale(s,s);
  let seed=3834;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  g.fillStyle='#504c44';g.fillRect(0,0,1024,512);
  function block(x,y,w,h,t){
    const v=Math.floor(t+rand()*25);
    g.fillStyle='rgb('+v+','+(v-4)+','+(v-9)+')';
    g.fillRect(x+1,y+1,w-2,h-2);
    g.fillStyle='#fff9ee60';g.fillRect(x+1,y+1,w-2,1.4);g.fillRect(x+1,y+2,1,h-4);
    g.fillStyle='#211c1557';g.fillRect(x+1,y+h-3,w-2,2);g.fillRect(x+w-3,y+1,2,h-3);
  }
  for(let i=0;i<4;i++)block(256*i,-3,256,99,170);
  for(const y of [96,448])for(let i=0;i<36;i++)block(1024*i/36,y,1024/36,64,140);
  for(let j=0;j<9;j++)for(let i=-1;i<18;i++)block((i+(j%2)*.5)*1024/18,160+j*32,1024/18,32,158);
  // Dust and splash marks collect on the lower face of each kerbstone.
  for(let i=0;i<110;i++){
    const x=rand()*1024,y=rand()**2*31,r=4+rand()*19;
    const dirt=g.createRadialGradient(x,y,0,x,y,r);
    dirt.addColorStop(0,'#49392862');dirt.addColorStop(1,'#61513d00');
    g.fillStyle=dirt;g.fillRect(x-r,y-r,2*r,2*r);
  }
  for(let i=0;i<17500;i++){
    g.fillStyle=rand()<.52?'#19160f36':'#fffadf47';
    g.fillRect(rand()*1024,rand()*512,.6+1.9*rand(),.6+1.9*rand());
  }
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.anisotropy=pick(2,4,6);
  return map;
}

// Foot crossings with a shared road node, and short approaches to yards.
const ramps=[];
for(const {k,p} of town.roads){
  if(k!=='footway'||p.length!==3||distance(p[0],p[2])>20||closest(...p[1]).d>.1)continue;
  for(const end of [p[0],p[2]])ramps.push([...end,1.05]);
}
for(const {p,w,kind} of town.frontPaths)if(kind==='drive'){
  for(const pt of p)ramps.push([...pt,w/2]);
}
// Share vertices along a run and across the paving, leaving the bevels
// sharp. A midline follows the steep terrain at the bridge abutments.
const profile=[0,1,1,2,2,3,4,5,6,7,8],stride=profile.length;
function addRow({xyz,uv,rgb},row){
  for(const j of profile){
    const [x,y,z,u,v,t]=row[j];
    xyz.push(x,y,z);uv.push(u,v);rgb.push(t,t,t);
  }
}
function cap({xyz,uv,rgb,index},row,start){
  const i=xyz.length/3;
  for(const j of [0,2,5,6,8]){
    const [x,y,z,,,t]=row[j];
    xyz.push(x,y,z);uv.push(j/16,j===0||j===8?.98:.95);rgb.push(t*.54,t*.54,t*.54);
  }
  for(let j=i+1;j<i+4;j++){
    if(start)index.push(i,j+1,j);else index.push(i,j,j+1);
  }
}
export function sidewalks(scene){
  const material=new T.MeshLambertMaterial({map:paving(),vertexColors:true});
  const ground=roadHeight(),cells=new Map();
  for(const {p,box:[x,z,X,Z]} of walks){
    const nearby=ramps.filter(([a,b])=>a>x-4&&a<X+4&&b>z-4&&b<Z+4);
    const n=p.length/2;
    let u=0,prev,last;
    for(let i=0;i<n;i++){
      const a=p[i],b=p[p.length-1-i],w=distance(a,b);
      if(i)u+=distance(p[i-1],a)/4;
      // Lower the kerb on both sides of crossings, drives and junctions.
      let level=Math.min(i,n-1-i)*.5;
      for(const [x,z,angle,width] of crossings){
        const dx=a[0]-x,dz=a[1]-z;
        if(dx*dx+dz*dz<(width/2+5)**2){
          const d=Math.abs(dx*Math.sin(angle)-dz*Math.cos(angle));
          level=Math.min(level,(d-1.75)/1.5);
        }
      }
      for(const [x,z,r] of nearby){
        const d=Math.hypot((a[0]+b[0])/2-x,(a[1]+b[1])/2-z);
        level=Math.min(level,(d-r)/1.5);
      }
      const h=.031+.082*clamp(level,0,1);
      const shade=.925+.074*Math.sin(a[0]*.63+a[1]*.47)+.046*Math.cos(a[0]*1.17-a[1]*1.82);
      function at(d,y,v,tint){
        const x=a[0]+(b[0]-a[0])*d/w,z=a[1]+(b[1]-a[1])*d/w;
        return [x,ground(x,z)+y,z,u,v,tint*shade];
      }
      const row=[at(0,-.025,.99,.22),at(0,h-.016,.91,.74),
        at(.018,h,.90,1.16),at(.17,h,.82,.94),
        at(.17,h,.81,.93),at((w+.17)/2,h-.004,.4075,1.05),at(w,h-.008,.005,.84),
        at(w,h-.008,.91,.63),at(w,-.025,.99,.22)];
      if(prev){
        const id=Math.floor(a[0]/128)*512+Math.floor(a[1]/128);
        if(!cells.has(id))cells.set(id,{xyz:[],uv:[],rgb:[],index:[]});
        const cell=cells.get(id);
        if(i===1)cap(cell,prev,true);
        if(cell!==last)addRow(cell,prev);
        const base=cell.xyz.length/3-stride;
        addRow(cell,row);
        for(const column of [0,2,4,6,7,9]){
          const j=base+column;
          cell.index.push(j,j+1,j+stride+1,j,j+stride+1,j+stride);
        }
        if(i===n-1)cap(cell,row,false);
        last=cell;
      }
      prev=row;
    }
  }
  return roadMeshes(scene,cells,material,'Priekule · ietves',pick(72,96,120));
}
