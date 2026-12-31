import * as T from 'three';
import {handOver} from './memory.js';
import {town,closest,aabb,inside} from './town.js';
import {roadHeight,clamp} from './height.js';
import {island} from './roundabout.js';
import {lotAt} from './places.js';
import {asphaltLots} from './forecourts.js';
import {pavedAt} from './paving.js';
import {pick,ultra,part} from './device.js';
const fine=part('teksturas');
import {relief,slopes} from './road-relief.js';
import {roadMeshes,Patch} from './road-quad.js';
import {crossings} from './road-markings.js';
import {cornerAt} from './corners.js';
import {shouldered} from './road-wear.js';
import {gravelAt} from './neighbourhoods.js';
import {lay,strip,WALK} from './soil.js';
import {upToWall} from './aizputes-7.js';

const street=r=>!!r.name&&r.w>=4.5&&!r.circle&&!r.dirt;
const distance=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1]);
/** Whether two points lie closer than `r`. Most do not, and the squares tell that without the garbage of Math.hypot. */
const close=(p,q,r)=>{const u=q[0]-p[0],v=q[1]-p[1];return u*u+v*v<r*r*1.000001&&Math.hypot(u,v)<r};

// Visual corrections from the street views. The driving map stays intact.
// Snap the outside edge to the observed width, preserving the original
// joins with the paths to the shops and the crossings.
const beside=(name,width)=>([x,z])=>{
  const q=closest(x,z,false,r=>r.name===name);
  const d=(q.s.r.w/2+.08+width-.775)/q.d;
  return [q.x+(x-q.x)*d,q.z+(z-q.z)*d];
};
const ponds=beside('Aizputes iela',1.73),florist=beside('Aizputes iela',2);
const highStreet=beside('Galvenā iela',1.65);
const corrected=()=>town.roads.map(r=>{
  if(r.k!=='footway')return r;
  let p=r.p;
  switch(r.i){
    // The footpath from the west ends at the edge of the square on Tirgoņu iela.
    case 798672993:p=p.slice(0,-1);break;
    // Grass on the east bank of Aizputes and south of Galvenā.
    case 754049631:p=p.slice(0,10);break;
    case 627762247:p=p.slice(5);break;
    // The west bank runs beside the road, including at the garages.
    case 627762246:p=[...p.slice(0,2),ponds([-195,-690]),...p.slice(2).map(ponds)];break;
    case 912168631:p=[...p.slice(0,3),[-199.2,-437.66],...p.slice(3,5),[-209.9,-347.4],p[5]].map(ponds).concat(p.slice(6));break;
    case 627762248:p=[...p.slice(0,6),...p.slice(6,10).map(florist),...p.slice(10)];break;
    case 1424833077:p=[...p.slice(0,-1),florist(p.at(-1))];break;
    case 1209153285:p=[florist(p[0]),...p.slice(1)];break;
    // Take the footway behind the eastbound boarding area on Uzvaras.
    case 1209153215:p=[p[0],p[1],[-288.91,143],[-283.65,159],
      [-281.02,178],[-280.96,186.99],...p.slice(3)];break;
    // The north footway of Galvenā and three paths that join it.
    case 627441599:p=[...p.slice(0,5),[10.5,-833.28],[37.65,-828],p[5]].map(highStreet).concat(p.slice(6));break;
    case 1209054819:p=[p[0],highStreet(p[1])];break;
    case 1209054821:case 627441598:p=[highStreet(p[0]),...p.slice(1)];break;
    default:return r;
  }
  return {...r,p,box:aabb(p)};
});

// OSM represents a footway by its centre line. The drawn road width is
// approximate, so sometimes this line is right on the edge of the asphalt.
// Fit the kerb to the street, leaving the wider planted verges intact.
function section(x,z,dx,dz,half){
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
  const at=d=>[x+nx*(d-inset),z+nz*(d-inset)];
  const a=at(0),width=upToWall(a,nx,nz,Math.max(1.5,inset+half)),b=at(width),mid=at(width/2);
  // Keep the entire section clear of intersecting streets and driveways.
  if(lotAt(...mid,.9))return;
  // Past the point where a corner begins its own curved footway takes over.
  if(cornerAt(...mid,.8)||cornerAt(...a)||cornerAt(...b))return;
  for(const p of [a,mid,b]){
    const {d,s}=closest(...p);
    if(s&&d<s.r.w*.5+.035)return;
  }
  return {a,b,side,street:s.r.name,raw:[x,z]};
}

// Row by row the footway would follow every bend and gap of the rough map: in and out of the kerb,
// wide here and narrow there. A run is laid along the street instead. Its distance from the asphalt and
// its width are evened out over many metres, and both edges stay parallel.
const NEAR=.08,HUG=.5;
/** The middle value within `reach` metres of every row. */
function middle(at,v,reach){
  const list=new Float64Array(v.length);
  return v.map((_,i)=>{
    let n=0;for(let j=i;j>=0&&at[i]-at[j]<=reach;j--)list[n++]=v[j];for(let j=i+1;j<v.length&&at[j]-at[i]<=reach;j++)list[n++]=v[j];
    return list.subarray(0,n).sort()[n>>1];
  });
}
/** Soft average. Past an end the line goes on as it came, so that the end stays where it is. */
const soften=(at,v,size)=>v.map((_,i)=>{
  let sum=v[i],all=1;const n=v.length-1,reach=Math.min(size*2.5,at[i]-at[0],at[n]-at[i]);
  for(const step of [-1,1])for(let j=i+step;j>=0&&j<=n&&Math.abs(at[j]-at[i])<=reach+.01;j+=step){const w=Math.exp(-(((at[j]-at[i])/size)**2)/2);sum+=v[j]*w;all+=w}
  return sum/all;
});
const clearRow=(a,b)=>{
  const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  if(lotAt(...mid,.9)||cornerAt(...mid,.8)||cornerAt(...a)||cornerAt(...b))return false;
  return [a,mid,b].every(p=>{const {d,s}=closest(...p);return !s||d>=s.r.w*.5+.035});
};
/** `joins`: does the kerb go on round a corner at the start and at the end of the run? */
function straighten(run,joins){
  const at=[0];for(let i=1;i<run.length;i++)at.push(at[i-1]+Math.max(.01,distance(run[i-1].raw,run[i].raw)));
  const long=at.at(-1),foot=run.map(q=>{const f=closest(...q.a,false,street);return {...f,half:f.s.r.w/2}});
  let gap=middle(at,foot.map(f=>Math.max(NEAR,f.d-f.half)),12);
  // A strip of grass narrower than half a metre is no verge.
  gap=gap.map((g,i)=>{
    if(g<HUG)return NEAR;
    let t=1;if(joins[0])t=Math.min(t,at[i]/14);if(joins[1])t=Math.min(t,(long-at[i])/14);
    return NEAR+(g-NEAR)*t*t*(3-2*t);
  });
  gap=soften(at,gap,6);
  const width=soften(at,middle(at,run.map(q=>clamp(distance(q.a,q.b),1.5,2)),40),6);
  // The width of the asphalt changes in steps. The kerb passes them on the outside.
  const half=soften(at,foot.map((f,i)=>Math.max(...foot.slice(Math.max(0,i-3),i+4).map(o=>o.half))),2.5);
  const line=foot.map((f,i)=>{const d=Math.max(half[i],f.half)+gap[i];return [f.x+(run[i].a[0]-f.x)/f.d*d,f.z+(run[i].a[1]-f.z)/f.d*d]});
  const X=soften(at,line.map(p=>p[0]),2),Z=soften(at,line.map(p=>p[1]),2);
  const edge=X.map((x,i)=>{
    const f=closest(x,Z[i],false,street),least=f.s.r.w/2+NEAR;
    return f.d<least?[f.x+(x-f.x)/f.d*least,f.z+(Z[i]-f.z)/f.d*least]:[x,Z[i]];
  });
  return run.map((q,i)=>{
    const p=edge[Math.max(0,i-2)],r=edge[Math.min(run.length-1,i+2)],l=distance(p,r)||1,nx=(p[1]-r[1])/l,nz=(r[0]-p[0])/l;
    const a=edge[i],w=upToWall(a,nx,nz,width[i]),b=[a[0]+nx*w,a[1]+nz*w];
    return {...q,a,b,mid:[a[0]+nx*width[i]/2,a[1]+nz*width[i]/2]};
  });
}

const place=p=>p[0].toFixed(2)+','+p[1].toFixed(2);
/** `moved` gets where the middle of the footway went, for the paths that lead up to it. */
function outlines(mapped,moved){
 const runs=[];
 for(const r of mapped){
  if(r.k!=='footway')continue;
  const points=[r.p[0]];
  for(let i=1;i<r.p.length;i++){
    const x=r.p[i-1][0],z=r.p[i-1][1],u=r.p[i][0],v=r.p[i][1],n=Math.ceil(Math.hypot(u-x,v-z));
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
      const meets=(a,b)=>close(a.a,b.a,.8)&&close(a.b,b.b,.8);
      const prev=runs.findIndex(p=>meets(p.at(-1),run[0]));
      if(prev>=0)run=runs.splice(prev,1)[0].slice(0,-1).concat(run);
      const next=runs.findIndex(p=>meets(run.at(-1),p[0]));
      if(next>=0)run=run.slice(0,-1).concat(runs.splice(next,1)[0]);
      runs.push(run);
    }
    run=[];
  }
  for(let i=0;i<points.length;i++){
    const p=points[i],a=points[i-1]||p,b=points[i+1]||p,u=b[0]-a[0],v=b[1]-a[1];
    const len=Math.hypot(u,v);
    const q=len>.01&&section(p[0],p[1],u/len,v/len,r.w/2);
    const prev=run.at(-1);
    if(!q||prev&&(prev.side!==q.side||prev.street!==q.street||distance(prev.a,q.a)>1.65||distance(prev.b,q.b)>1.65))finish();
    if(q)run.push(q);
  }
  finish();
 }
 // Kerbs follow the rounded corners. Where a footway leads up to one it goes round with it,
 // narrowing to the bare kerb if nothing carries on at the other end.
 const CURB=.32,LEAD=2.2;
 const bends=[];
 for(const c of town.corners){
  if(c.roads.some(r=>r.dirt||r.k==='track'||gravelAt(r,c.node[1]))||!c.roads.some(r=>street(r)&&!r.outside&&r.name.endsWith(' iela')))continue;
  if(c.edge.some(([x,z])=>lotAt(x,z,.9)))continue;
  // The owner's paving runs on past the corner, without a kerb across it.
  if(c.edge.filter(([x,z])=>pavedAt(x,z)).length>c.edge.length/2)continue;
  // Nor is there one in the middle of a car park that opens to the street.
  if(c.edge.filter(([x,z])=>asphaltLots.some(p=>inside(x,z,p))).length>c.edge.length/2)continue;
  let edge=c.arc(c.R-.08).map(p=>({p,x:(c.c[0]-p[0])/(c.R-.08),z:(c.c[1]-p[1])/(c.R-.08)}));
  const [s,t]=[edge[0],edge[1]];
  if((t.p[0]-s.p[0])*s.z-(t.p[1]-s.p[1])*s.x<0)edge.reverse();
  const first=edge[0].p,last=edge.at(-1).p;
  bends.push({c,edge,first,last});
 }
 for(const [i,run] of runs.entries()){
  // The end that meets the kerb of a corner, or passes just behind it, runs into that kerb.
  const meets=(rows,ends)=>{
    let best=LEAD,k=-1;
    for(let j=0;j<Math.min(9,rows.length-6);j++)for(const p of ends){const d=distance(rows[j].a,p);if(d<best){best=d;k=j}}
    return k;
  };
  const head=meets(run,bends.map(b=>b.last)),tail=meets([...run].reverse(),bends.map(b=>b.first));
  let rows=straighten(run.slice(Math.max(0,head),run.length-Math.max(0,tail)),[head>=0,tail>=0]);
  while(rows.length&&!clearRow(rows[0].a,rows[0].b))rows.shift();
  while(rows.length&&!clearRow(rows.at(-1).a,rows.at(-1).b))rows.pop();
  runs[i]=rows;
 }
 for(let i=runs.length;i--;)if(runs[i].length<4)runs.splice(i,1);
 for(const run of runs)for(const q of run)moved.set(place(q.raw),q.mid);
 for(const {c,edge,first,last} of bends){
  const before=runs.findIndex(r=>distance(r.at(-1).a,first)<LEAD),after=runs.findIndex(r=>distance(r[0].a,last)<LEAD);
  if(before<0&&after<0&&(c.bend||c.roads.some(r=>shouldered(r,...c.c,c.node))))continue;
  const wide=q=>Math.min(c.R-.4,distance(q.a,q.b)),w0=before<0?CURB:wide(runs[before].at(-1)),w1=after<0?CURB:wide(runs[after][0]);
  const name=runs[before]?.[0].street||runs[after]?.[0].street||(c.roads.find(street)||c.roads[0]).name,n=edge.length-1;
  const bent=edge.map(({p,x,z},i)=>{const w=w0+(w1-w0)*i/n;return {a:p,b:[p[0]+x*w,p[1]+z*w],side:1,street:name}});
  if(bent.some(({a,b})=>[a,b].some(p=>{const {d,s}=closest(...p);return s&&d<s.r.w*.5+.035||cornerAt(...p)})))continue;
  const left=before<0?null:runs[before],right=after<0||after===before?null:runs[after];
  // Rows of the straight part that reach past the start of the bend would fold back there.
  const past=(q,from,to)=>['a','b'].some(k=>(q[k][0]-from[k][0])*(to[k][0]-from[k][0])+(q[k][1]-from[k][1])*(to[k][1]-from[k][1])>-.3*distance(from[k],to[k]));
  while(left?.length>1&&past(left.at(-1),bent[0],bent[1]))left.pop();
  while(right?.length>1&&past(right[0],bent.at(-1),bent.at(-2)))right.shift();
  runs.push([...left||[],...bent,...right||[]]);
  for(const r of [left,right])if(r)runs.splice(runs.indexOf(r),1);
 }
 // The footway beside the gate is drawn up to the asphalt by circle-surface.js.
 return runs.filter(run=>!run.some(q=>distance(q.a,[-336.35,72.52])<.6)).map(run=>{
   const p=run.map(q=>q.a).concat(run.map(q=>q.b).reverse());
   // A run round a corner is on two streets. The longer part gives it its paving.
   const rows={};for(const q of run)rows[q.street]=(rows[q.street]||0)+1;
   return {p,box:aabb(p),street:Object.keys(rows).reduce((a,b)=>rows[b]>rows[a]?b:a)};
 });
}

// The same outlines form the low-resolution paving on distant tiles and
// the mask that keeps grass out of the near geometry.
export const walks=[],visualRoads=[];
{
const mapped=corrected(),moved=new Map();
walks.push(...outlines(mapped,moved));
for(const r of mapped){
  if(r.k!=='footway'){visualRoads.push(r);continue}
  const p=[];let any=false;
  const put=q=>{const to=moved.get(place(q));if(to)any=true;return to};
  p.push(put(r.p[0])||r.p[0]);
  for(let i=1;i<r.p.length;i++){
    const [x,z]=r.p[i-1],[u,v]=r.p[i],n=Math.ceil(Math.hypot(u-x,v-z));
    for(let j=1;j<=n;j++){const q=[x+(u-x)*j/n,z+(v-z)*j/n],to=put(q);if(to||j===n)p.push(to||q)}
  }
  visualRoads.push(any?{...r,p,box:aabb(p)}:r);
}
}
for(const {p} of walks)lay(p,0,WALK);
for(const r of visualRoads)if(r.w<2)strip(r.p,r.w,+!!r.dirt,WALK);

// Two 2.4 metre swatches share the space under the kerbstones. Trim
// the outside course to the path width instead of stretching the bricks.
const panel=208,columns=24,rows=14,tile=panel/rows,span=1024/columns;

// Bake the concrete once, with a separate strip for the kerb at the top
// of the four-metre atlas. No extra texture lookups while driving.
function paving(){
  const s=fine.pick(.5,.75,1,2),w=1024*s,h=512*s;
  const data=new Uint8ClampedArray(w*h*4),height=ultra&&new Float32Array(w*h);
  let seed=3834,grains=473;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // The noise joins across the repeat, including on half blocks.
  const field=Float32Array.from({length:256*130},()=>rand()-.5);
  function noise(x,y,step){
    const u=x/step,v=y/step,i=u|0,j=v|0,a=u-i,b=v-j;
    const left=256*j+i,right=256*j+((i+1)&(1024/step-1));
    return (field[left]*(1-a)+field[right]*a)*(1-b)
          +(field[left+256]*(1-a)+field[right+256]*a)*b;
  }
  function block(x0,y0,width,deep,gray){
    const kerb=y0<96,tone=gray+(rand()-.5)*(kerb?16:23),warmth=rand()*5;
    const joint=(kerb?.44:.95)+rand()*.47,bevel=1+rand()*1.7;
    const aspect=kerb?1:span/tile;
    const left=Math.round(x0*s),right=Math.round((x0+width)*s);
    // Laid by hand and driven over since: each block has sunk or tipped a little.
    const sunk=rand()*.3,tipX=(rand()-.5)*.9,tipY=(rand()-.5)*.9;
    let dust=grains; // here at hand: in the variable outside every pixel would leave a number behind
    for(let j=Math.round(y0*s);j<Math.round((y0+deep)*s);j++){
      const y=(j+.5)/s,v=(y-y0)*aspect,dv=Math.min(v,deep*aspect-v);
      // Splash marks on the kerb face and soil collecting at its back.
      const border=Math.max(0,1-(kerb?y/45:(y-96)%panel/36));
      for(let k=left;k<right;k++){
        const col=k<0?k+w:k,x=(col+.5)/s,u=(k+.5)/s-x0,du=Math.min(u,width-u);
        const patch=noise(x,y,64),rock=noise(x,y,16),chip=noise(x,y,4);
        const grain=(dust=Math.imul(dust,1664525)+1013904223>>>0)/4294967296-.5;
        // Small chips expose the dark bedding. Filter joints over one
        // texel in their own direction, including on the smaller atlases.
        // A clipped corner leaves a little more sand where joints meet.
        const edge=kerb?Math.min(du,dv):Math.min(du,dv,(du+dv-2.2)*.707);
        const rim=edge-joint+chip*1.2+grain*.7+Math.min(0,rock+.21)*6;
        const coverage=clamp(.5+rim*s/(du<dv?1:aspect),0,1);
        const lip=((du<dv?u===du:v===dv)?26:-30)*clamp(1-rim/bevel,0,1);
        const grit=chip*28+grain*33+(grain<-.43?-21:grain>.45?17:0);
        const concrete=tone+patch*21+rock*20+lip+grit;
        const mortar=(kerb?111:74)+rock*42+patch*27+grit*.6;
        const dirt=border*clamp(.48+patch*1.35+chip*.64+rock*.73,0,1);
        const moss=dirt*(kerb?.15:1-coverage*.54);
        const light=mortar+(concrete-mortar)*coverage-41*dirt;
        const n=(j*w+col)*4;
        data[n]=light+warmth*.5-11*moss;
        data[n+1]=light-2+6*moss;
        data[n+2]=light-3-warmth-23*moss;
        data[n+3]=255;
        if(ultra)height[j*w+col]=coverage*(.62-sunk+.38*clamp(rim/(bevel+1.2),0,1)+tipX*(u/width-.5)+tipY*(v/(deep*aspect)-.5))+chip*.07+grain*.03+rock*.10+.12*(1-coverage)*(.5+patch);
      }
    }
    grains=dust;
  }
  for(let i=0;i<4;i++)block(256*i,0,256,96,166);
  // Paired blocks around Aizputes 16. The adjacent square
  // turns through a right angle. Other footways use running bond.
  for(let j=0;j<rows;j++)for(let i=0;i<columns;i++)for(let k=0;k<2;k++){
    const along=(i+j)%2;
    const x=i*span,y=96+j*tile;
    if(along)block(x,y+k*tile/2,span,tile/2,172);
    else block(x+k*span/2,y,span/2,tile,172);
    block(x-k*span/2,y+panel+k*tile/2,span,tile/2,161);
  }
  const map=handOver(new T.DataTexture(new Uint8Array(data.buffer),w,h));
  map.flipY=true;map.generateMipmaps=true;map.needsUpdate=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.anisotropy=fine.pick(2,4,6,16);
  return {map,lie:ultra&&slopes(w,h,k=>height[k],k=>.18+.3*height[k],.9)};
}

let concrete;
/** The one material of the footways and of the kerbs at the roundabout. */
export function footway(){
  if(concrete)return concrete;
  const {map,lie}=paving();
  concrete=new T.MeshLambertMaterial({map,vertexColors:true});
  if(ultra)relief(concrete,lie,1.5);
  return concrete;
}

// Foot crossings with a shared road node, and short approaches to yards.
const ramps=[];
for(const {k,p} of visualRoads){
  if(k!=='footway'||p.length!==3||distance(p[0],p[2])>20||closest(...p[1]).d>.1)continue;
  for(const end of [p[0],p[2]])ramps.push([...end,1.05]);
}
for(const {p,w,kind} of town.frontPaths)if(kind==='drive'){
  for(const pt of p)ramps.push([...pt,w/2]);
}
// Share vertices along a run and across the paving, leaving the bevels
// sharp. A midline follows the steep terrain at the bridge abutments.
const profile=[0,1,1,2,2,3,4,5,6,7,8],stride=profile.length,ends=[0,2,5,6,8],faces=[0,2,4,6,7,9];
// A row is nine points of six numbers: the place, both texture coordinates and the shade.
function addRow(cell,row){
  for(let i=0;i<stride;i++){const k=6*profile[i];cell.corner(row[k],row[k+1],row[k+2],row[k+3],row[k+4],row[k+5])}
}
function cap(cell,row,start){
  const i=cell.count;
  for(const j of ends){const k=6*j;cell.corner(row[k],row[k+1],row[k+2],j/16,j===0||j===8?.98:.95,row[k+5]*.54)}
  for(let j=i+1;j<i+4;j++){
    if(start)cell.triangle(i,j+1,j);else cell.triangle(i,j,j+1);
  }
}
export function sidewalks(scene){
  const material=footway();
  const ground=roadHeight(),cells=new Map();
  let row=new Float64Array(54),prev=new Float64Array(54);
  for(const {p,box:[x,z,X,Z],street} of walks){
    const nearby=ramps.filter(([a,b])=>a>x-4&&a<X+4&&b>z-4&&b<Z+4);
    const top=1-(97+(street==='Aizputes iela'?0:panel))/512;
    const n=p.length/2;
    let u=(p[0][0]*.37+p[0][1]*.19)%1,last;
    for(let i=0;i<n;i++){
      const a=p[i],b=p[p.length-1-i],w=distance(a,b);
      if(i)u+=distance(p[i-1],a)/4;
      // Lower the kerb on both sides of crossings, drives and junctions.
      // Before the roundabout circle-surface.js carries one of them on at full height.
      let level=Math.min(i,distance(p[n-1],[-267.39,81.47])<1?n:n-1-i)*.5;
      for(let k=0;k<crossings.length;k++){
        const [x,z,angle,width]=crossings[k],dx=a[0]-x,dz=a[1]-z;
        if(dx*dx+dz*dz<(width/2+5)**2){
          const d=Math.abs(dx*Math.sin(angle)-dz*Math.cos(angle));
          level=Math.min(level,(d-1.75)/1.5);
        }
      }
      for(let k=0;k<nearby.length;k++){
        const q=nearby[k],d=Math.hypot((a[0]+b[0])/2-q[0],(a[1]+b[1])/2-q[1]);
        level=Math.min(level,(d-q[2])/1.5);
      }
      const h=.031+.082*clamp(level,0,1);
      // Long weathered stretches and darker patches along one edge break
      // up the repeat without shifting the joints between neighbouring rows.
      const shade=.94+.091*Math.sin(a[0]*.63+a[1]*.47)+.062*Math.cos(a[0]*1.17-a[1]*1.82);
      const wear=clamp(.15+.45*Math.sin(a[0]*.21-a[1]*.31)+.33*Math.cos(a[0]*.68+a[1]*1.11),0,1);
      function at(j,d,y,v,tint){
        const x=a[0]+(b[0]-a[0])*d/w,z=a[1]+(b[1]-a[1])*d/w,k=6*j;
        row[k]=x;row[k+1]=ground(x,z)+y;row[k+2]=z;row[k+3]=u;row[k+4]=v;row[k+5]=tint*shade*(1-wear*(.11+.23*d/w));
      }
      const bottom=top-(w-.17)*panel/(512*2.4);
      at(0,0,-.025,.99,.55);at(1,0,h-.016,.91,.96);
      at(2,.018,h,.90,1.04);at(3,.17,h,.82,.94);
      at(4,.17,h,top,.93);at(5,(w+.17)/2,h-.004,(top+bottom)/2,1.05);at(6,w,h-.008,bottom,.84);
      at(7,w,h-.008,.91,.63);at(8,w,-.025,.99,.22);
      if(i){
        const id=Math.floor(a[0]/128)*512+Math.floor(a[1]/128);
        if(!cells.has(id))cells.set(id,new Patch(true));
        const cell=cells.get(id);
        if(i===1)cap(cell,prev,true);
        if(cell!==last)addRow(cell,prev);
        const base=cell.count-stride;
        addRow(cell,row);
        for(const column of faces){
          const j=base+column;
          cell.triangle(j,j+1,j+stride+1);cell.triangle(j,j+stride+1,j+stride);
        }
        if(i===n-1)cap(cell,row,false);
        last=cell;
      }
      [row,prev]=[prev,row];
    }
  }
  return roadMeshes(scene,cells,material,'Priekule · ietves',pick(72,96,120,180));
}
