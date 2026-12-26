import * as T from 'three';
import {town,closest,aabb} from './town.js';
import {roadHeight,clamp} from './height.js';
import {island} from './roundabout.js';
import {lotAt} from './places.js';
import {pavedAt} from './paving.js';
import {pick,ultra} from './device.js';
import {relief,slopes} from './road-relief.js';
import {roadMeshes} from './road-quad.js';
import {crossings} from './road-markings.js';
import {cornerAt} from './corners.js';
import {shouldered} from './road-wear.js';
import {gravelAt} from './neighbourhoods.js';
import {lay,strip,WALK} from './soil.js';
import {streetLitter} from './street-litter.js';
import {winter} from './season.js';

const street=r=>!!r.name&&r.w>=4.5&&!r.circle&&!r.dirt;
const distance=([x,z],[u,v])=>Math.hypot(u-x,v-z);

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
export const visualRoads=town.roads.map(r=>{
  if(r.k!=='footway')return r;
  let p=r.p;
  switch(r.i){
    // Grass on the east bank of Aizputes and south of Galvenā.
    case 754049631:p=p.slice(0,10);break;
    case 627762247:p=p.slice(5);break;
    // The west bank runs beside the road, including at the garages.
    case 627762246:p=[...p.slice(0,2),ponds([-195,-690]),...p.slice(2).map(ponds)];break;
    case 912168631:p=[...p.slice(0,3),[-199.2,-437.66],...p.slice(3,6)].map(ponds).concat(p.slice(6));break;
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
  // Past the point where a corner begins its own curved footway takes over.
  if(cornerAt(...mid,.8)||cornerAt(...a)||cornerAt(...b))return;
  for(const p of [a,mid,b]){
    const {d,s}=closest(...p);
    if(s&&d<s.r.w*.5+.035)return;
  }
  return {a,b,side,street:s.r.name};
}

function outlines(){
 const runs=[];
 for(const r of visualRoads){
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
 // Kerbs follow the rounded corners. Where a footway leads up to one it goes round with it,
 // narrowing to the bare kerb if nothing carries on at the other end.
 const CURB=.32,LEAD=2.2;
 for(const c of town.corners){
  if(c.roads.some(r=>r.dirt||r.k==='track'||gravelAt(r,c.node[1]))||!c.roads.some(r=>street(r)&&!r.outside&&r.name.endsWith(' iela')))continue;
  if(c.edge.some(([x,z])=>lotAt(x,z,.9)))continue;
  // The owner's paving runs on past the corner, without a kerb across it.
  if(c.edge.filter(([x,z])=>pavedAt(x,z)).length>c.edge.length/2)continue;
  let edge=c.arc(c.R-.08).map(p=>({p,x:(c.c[0]-p[0])/(c.R-.08),z:(c.c[1]-p[1])/(c.R-.08)}));
  const [s,t]=[edge[0],edge[1]];
  if((t.p[0]-s.p[0])*s.z-(t.p[1]-s.p[1])*s.x<0)edge.reverse();
  const first=edge[0].p,last=edge.at(-1).p;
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
 return runs.map(run=>{
   const p=run.map(q=>q.a).concat(run.map(q=>q.b).reverse());
   // A run round a corner is on two streets. The longer part gives it its paving.
   const rows={};for(const q of run)rows[q.street]=(rows[q.street]||0)+1;
   return {p,box:aabb(p),street:Object.keys(rows).reduce((a,b)=>rows[b]>rows[a]?b:a)};
 });
}

// The same outlines form the low-resolution paving on distant tiles and
// the mask that keeps grass out of the near geometry.
export const walks=outlines();
for(const {p} of walks)lay(p,0,WALK);
for(const r of visualRoads)if(r.w<2)strip(r.p,r.w,+!!r.dirt,WALK);

// Two 2.4 metre swatches share the space under the kerbstones. Trim
// the outside course to the path width instead of stretching the bricks.
const panel=208,tile=panel/12;

// Bake the concrete once, with a separate strip for the kerb at the top
// of the four-metre atlas. No extra texture lookups while driving.
function paving(){
  const s=pick(.5,.75,1,2),w=1024*s,h=512*s;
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
    const joint=.44+rand()*.47,bevel=1+rand()*1.7;
    const aspect=kerb?1:51.2/tile;
    const left=Math.round(x0*s),right=Math.round((x0+width)*s);
    // Laid by hand and driven over since: each block has sunk or tipped a little.
    const sunk=rand()*.3,tipX=(rand()-.5)*.9,tipY=(rand()-.5)*.9;
    for(let j=Math.round(y0*s);j<Math.round((y0+deep)*s);j++){
      const y=(j+.5)/s,v=(y-y0)*aspect,dv=Math.min(v,deep*aspect-v);
      // Splash marks on the kerb face and soil collecting at its back.
      const border=Math.max(0,1-(kerb?y/45:(y-96)%panel/36));
      for(let k=left;k<right;k++){
        const col=k<0?k+w:k,x=(col+.5)/s,u=(k+.5)/s-x0,du=Math.min(u,width-u);
        const patch=noise(x,y,64),rock=noise(x,y,16),chip=noise(x,y,4);
        const grain=(grains=Math.imul(grains,1664525)+1013904223>>>0)/4294967296-.5;
        // Small chips expose the dark bedding. Filter joints over one
        // texel in their own direction, including on the smaller atlases.
        const rim=Math.min(du,dv)-joint+chip*1.2+grain*.7+Math.min(0,rock+.21)*6;
        const coverage=clamp(.5+rim*s/(du<dv?1:aspect),0,1);
        const lip=((du<dv?u===du:v===dv)?26:-30)*clamp(1-rim/bevel,0,1);
        const grit=chip*28+grain*33+(grain<-.43?-21:grain>.45?17:0);
        const concrete=tone+patch*21+rock*20+lip+grit;
        const mortar=111+rock*42+patch*27+grit*.6;
        const dirt=border*clamp(.48+patch*1.35+chip*.64+rock*.73,0,1);
        const moss=dirt*(kerb?.15:1-coverage*.54);
        const light=mortar+(concrete-mortar)*coverage-41*dirt;
        const n=(j*w+col)*4;
        data[n]=light+warmth*.5-11*moss;
        data[n+1]=light-2+6*moss;
        data[n+2]=light-3-warmth-23*moss;
        data[n+3]=ultra?255*coverage:255; // the joints, for `worn`
        if(ultra)height[j*w+col]=coverage*(.62-sunk+.38*clamp(rim/(bevel+1.2),0,1)+tipX*(u/width-.5)+tipY*(v/(deep*aspect)-.5))+chip*.07+grain*.03+rock*.10+.12*(1-coverage)*(.5+patch);
      }
    }
  }
  for(let i=0;i<4;i++)block(256*i,0,256,96,166);
  // Paired 10 × 20 cm blocks around Aizputes 16. The adjacent square
  // turns through a right angle. Other footways use running bond.
  for(let j=0;j<12;j++)for(let i=0;i<20;i++)for(let k=0;k<2;k++){
    const along=(i+j)%2;
    const x=i*51.2,y=96+j*tile;
    if(along)block(x,y+k*tile/2,51.2,tile/2,172);
    else block(x+k*25.6,y,25.6,tile,172);
    block(x-k*25.6,y+panel+k*tile/2,51.2,tile/2,161);
  }
  const map=new T.DataTexture(new Uint8Array(data.buffer),w,h);
  map.flipY=true;map.generateMipmaps=true;map.needsUpdate=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.anisotropy=pick(2,4,6,16);
  return {map,lie:ultra&&slopes(w,h,k=>height[k],k=>.18+.3*height[k],.9)};
}

// Every kerbstone has its own age, chipped edges and black marks of tyres. Soil is splashed up its face, moss and
// sand sit in the joints of the paving, and the lawn creeps over its far edge. The green and blue of the vertex
// colours are the metres to the kerb and to the far edge, both plus two. Sand on the road is on the negative side.
function worn(material){
  material.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec4 walkAt;')
      .replace('#include <color_vertex>',`#include <color_vertex>
        walkAt=vec4(position.xz,color.g>1.5?color.gb-2.:vec2(9.));vColor.gb=vec2(color.r);`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      varying vec4 walkAt;
      float walkHash(vec2 i){vec3 p=fract(vec3(i.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
      float walkNoise(vec2 p){
        vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);
        return mix(mix(walkHash(i),walkHash(i+vec2(1.,0.)),f.x),mix(walkHash(i+vec2(0.,1.)),walkHash(i+1.),f.x),f.y);
      }`)
    .replace('#include <color_fragment>',`#include <color_fragment>
      {
        float away=length(vViewPosition),close=smoothstep(16.,5.,away),joint=1.-diffuseColor.a;diffuseColor.a=1.;
        vec2 p=walkAt.xy;float along=vMapUv.x*4.,v=vMapUv.y;
        float broad=walkNoise(p*.37),mid=walkNoise(p*1.9+7.),fine=walkNoise(p*11.+3.),grit=mix(.5,walkNoise(p*64.),close);
        vec3 soil=${winter?'vec3(.20,.18,.155)':'vec3(.205,.180,.142)'}*(.55+.9*grit),moss=vec3(.088,.108,.036)*(.5+grit);
        if(walkAt.z<-.0005){
          // Sand the rain has left along the kerb thins out grain by grain.
          float grain=mix(.5,walkNoise(p*130.),smoothstep(8.,3.,away)),cover=1.+walkAt.z*7.5+(mid-.5)*.6+(broad-.5)*.9+(fine-.5)*.5;
          if(cover<.50+(grain-.5)*1.1||away>38.)discard;
          diffuseColor.rgb=mix(soil*(.62+.5*grain),moss,.55*smoothstep(.62,.8,broad)*smoothstep(-.05,.0,walkAt.z));
        }else if(v>.8125){
          float stone=floor(along),age=walkHash(vec2(stone,7.)),kind=walkHash(vec2(stone,31.));
          float face=clamp((v-.905)/.065,0.,1.),edge=1.-smoothstep(.0,.014,abs(v-.901));
          vec3 tint=kind>.86?vec3(1.16,1.15,1.12):kind<.16?vec3(.86,.83,.76):mix(vec3(1.02,.98,.92),vec3(.97,.98,.99),kind);
          diffuseColor.rgb*=tint*(.80+.28*age)*(.84+.32*mid)*(.88+.24*grit)*(1.-.24*smoothstep(.45,.75,fine*.45+mid*.55));
          diffuseColor.rgb=mix(diffuseColor.rgb,soil*.30,joint*.75);
          // Broken off corners show the pale stone inside.
          float chip=edge*smoothstep(.60,.68,walkNoise(vec2(along*9.,stone*3.+v*40.))+.25*(fine-.5));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.33,.285)*(.45+1.1*grit),chip*.8);
          float rub=smoothstep(.64,.8,walkNoise(vec2(along*1.3,v*260.)))*smoothstep(.45,.7,broad)*step(v,.945)*step(.893,v);
          diffuseColor.rgb*=1.-.5*rub;
          float splash=smoothstep(.28,1.,face+(mid-.5)*.55+(fine-.5)*.45);
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(soil*vec3(1.24,1.08,.90),moss,smoothstep(.5,.72,broad)*.7),splash*.82);
          // Soil and moss in the joint behind it.
          float back=smoothstep(.835,.82,v+(fine-.5)*.016);
          diffuseColor.rgb=mix(diffuseColor.rgb,moss,back*smoothstep(.4,.7,mid)*.75);
          if(walkAt.w<.01)diffuseColor.rgb=soil*.6;
        }else{
          diffuseColor.rgb*=(.82+.36*broad)*(.88+.24*mid);
          diffuseColor.rgb*=1.-.26*smoothstep(.70,.82,walkNoise(p*vec2(3.1,2.7)+41.))*smoothstep(.5,.8,broad+.2*fine);
          float edge=smoothstep(.55,.0,walkAt.w),kerbside=smoothstep(.22,.0,walkAt.z),damp=broad*.62+mid*.38+.22*edge+.12*kerbside;
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(soil*.72,moss,smoothstep(.42,.62,damp)),joint*(.45+.5*smoothstep(.35,.6,damp)));
          // Thin green film, then the soil and the roots of the lawn over the last blocks.
          diffuseColor.rgb=mix(diffuseColor.rgb,moss*1.5,.38*smoothstep(.56,.80,damp+(fine-.5)*.12));
          float creep=smoothstep(.10,.0,walkAt.w+(mid-.5)*.20+(fine-.5)*.14-.02);
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(soil*.62,moss,smoothstep(.35,.6,mid)),creep*.92);
          diffuseColor.rgb=mix(diffuseColor.rgb,soil,.5*smoothstep(.62,.95,kerbside*.7+mid*.35+(fine-.5)*.3));
        }
      }`);
  };
}

let concrete;
/** The one material of the footways and of the kerbs at the roundabout. */
export function footway(){
  if(concrete)return concrete;
  const {map,lie}=paving();
  concrete=new T.MeshLambertMaterial({map,vertexColors:true});
  if(ultra){worn(concrete);relief(concrete,lie,1.5)}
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
const profile=[0,1,1,2,2,3,4,5,6,7,8],stride=profile.length;
function addRow({xyz,uv,rgb},row){
  for(const j of profile){
    const [x,y,z,u,v,t,d=t,e=t]=row[j];
    xyz.push(x,y,z);uv.push(u,v);rgb.push(t,d,e);
  }
}
function cap({xyz,uv,rgb,index},row,start){
  const i=xyz.length/3;
  for(const j of [0,2,5,6,8]){
    const [x,y,z,,,t,d=t*.54,e=t*.54]=row[j];
    xyz.push(x,y,z);uv.push(j/16,j===0||j===8?.98:.95);rgb.push(t*.54,d,e);
  }
  for(let j=i+1;j<i+4;j++){
    if(start)index.push(i,j+1,j);else index.push(i,j,j+1);
  }
}
// Each kerbstone settled a little on its own. Offsets of its front columns: up, and out towards the road.
function settled(row,u){
  const s=Math.floor(u*4+1e-6),r=k=>{const n=Math.sin(s*12.9898+k*78.233)*43758.5453;return n-Math.floor(n)-.5};
  const a=row[2],b=row[3],w=Math.hypot(a[0]-b[0],a[2]-b[2])||1,out=r(1)*.013+r(2)*.010*(u*4-s-.5),up=r(3)*.011+r(4)*.008*(u*4-s-.5);
  const x=(a[0]-b[0])/w*out,z=(a[2]-b[2])/w*out;
  return row.map((q,j)=>j>3?q:[q[0]+(j<3?x:0),q[1]+(j?up:0),q[2]+(j<3?z:0),...q.slice(3)]);
}
const between=(a,b,t)=>a.map((q,j)=>q.map((v,k)=>v+(b[j][k]-v)*t));
const ALL=[0,2,4,6,7,9],STEP=[0,2,4];
function join({xyz,index},columns){
  const base=xyz.length/3-2*stride;
  for(const column of columns){const j=base+column;index.push(j,j+1,j+stride+1,j,j+stride+1,j+stride)}
}
/** The stretch from one row to the next with a step at every joint between two kerbstones. */
function stones(cell,prev,row,from,to,fresh){
  if(fresh)addRow(cell,settled(prev,from));
  for(let k=Math.floor(from*4+1e-6)+1;k<to*4-1e-6;k++){
    const cut=between(prev,row,(k/4-from)/(to-from));
    addRow(cell,settled(cut,k/4-1e-4));join(cell,ALL);
    addRow(cell,settled(cut,k/4));join(cell,STEP);
  }
  addRow(cell,settled(row,to));join(cell,ALL);
}
/** Sand washed against the foot of the kerb, a thin wedge on the road. */
function sand({xyz,uv,rgb,index},[a,b],ground){
  const first=xyz.length/3;
  for(const {p:[x,z],n:[nx,nz],u,reach} of [a,b])for(const d of [reach,0]){
    const X=x+nx*d,Z=z+nz*d;
    xyz.push(X,ground(X,Z)+(d?.003:.016),Z);uv.push(u,.86-d*.2);rgb.push(1,2-d-.001,11);
  }
  index.push(first,first+1,first+3,first,first+3,first+2);
}
export function sidewalks(scene){
  const material=footway();
  const ground=roadHeight(),cells=new Map(),foot=[],washes=[];
  for(const {p,box:[x,z,X,Z],street} of walks){
    const nearby=ramps.filter(([a,b])=>a>x-4&&a<X+4&&b>z-4&&b<Z+4);
    const top=1-(97+(street==='Aizputes iela'?0:panel))/512;
    const n=p.length/2;
    let u=(p[0][0]*.37+p[0][1]*.19)%1,prev,last,washed=null;
    if(ultra)u+=(u<0)+((Math.imul(Math.round(p[0][0]*7+p[0][1]*13),2654435)>>>20)&255); // other stones on every street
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
      // Long weathered stretches and darker patches along one edge break
      // up the repeat without shifting the joints between neighbouring rows.
      const shade=.94+.091*Math.sin(a[0]*.63+a[1]*.47)+.062*Math.cos(a[0]*1.17-a[1]*1.82);
      const wear=clamp(.15+.45*Math.sin(a[0]*.21-a[1]*.31)+.33*Math.cos(a[0]*.68+a[1]*1.11),0,1);
      function at(d,y,v,tint){
        const x=a[0]+(b[0]-a[0])*d/w,z=a[1]+(b[1]-a[1])*d/w;
        return [x,ground(x,z)+y,z,u,v,tint*shade*(1-wear*(.11+.23*d/w))];
      }
      const bottom=top-(w-.17)*panel/(512*2.4);
      const row=[at(0,-.025,.99,.55),at(0,h-.016,.91,.96),
        at(.018,h,.90,1.04),at(.17,h,.82,.94),
        at(.17,h,top,.93),at((w+.17)/2,h-.004,(top+bottom)/2,1.05),at(w,h-.008,bottom,.84),
        at(w,h-.008,.91,.63),at(w,-.025,.99,.22)];
      let wash=null;
      if(ultra){
        // How far each corner of the row is from the kerb and from the lawn.
        row.forEach((q,j)=>{const d=[0,0,.018,.17,.17,(w+.17)/2,w,w,w][j];q.push(2+d,2+w-d)});
        const n=[(a[0]-b[0])/w,(a[1]-b[1])/w],near=closest(...a),road=near.d-near.s.r.w/2<.22;
        foot.push({a,b,n,h,w,road});
        if(road)wash={p:a,n,u,reach:.17};
      }
      if(prev){
        const id=Math.floor(a[0]/128)*512+Math.floor(a[1]/128);
        if(!cells.has(id))cells.set(id,{xyz:[],uv:[],rgb:[],index:[]});
        const cell=cells.get(id);
        if(ultra){
          const from=u-distance(p[i-1],a)/4;
          if(i===1)cap(cell,settled(prev,from),true);
          if(wash&&washed)washes.push([cell,washed,wash]);
          stones(cell,prev,row,from,u,cell!==last);
          if(i===n-1)cap(cell,settled(row,u),false);
          last=cell;prev=row;washed=wash;
          continue;
        }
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
      prev=row;washed=wash;
    }
  }
  for(const [cell,...ends] of washes)sand(cell,ends,ground);
  const walk=roadMeshes(scene,cells,material,'Priekule · ietves',pick(72,96,120,180));
  if(!ultra)return walk;
  const litter=streetLitter(scene,foot,ground);
  return (x,z)=>{walk(x,z);litter(x,z)};
}
