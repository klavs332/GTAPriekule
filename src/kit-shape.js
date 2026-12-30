// Measures the body of a finished car, so that a bumper drawn by code in bodykits.js fits it, and cuts the old one off.
import * as T from 'three';
import {seams,split} from './bumpers.js';

const COLS=37,ROWS=56,LOW=.08,STEP=.02; // every 2.5 degrees from straight ahead to the side; heights in metres
export const smooth=T.MathUtils.smoothstep,clamp=T.MathUtils.clamp,mix=T.MathUtils.lerp;
/** What the seams of a car leave out: the radius of its arches, one or [front,rear], and how low its bumpers reach. */
const own={xc60:{arch:.40,low:[.23,.27],hook:6},superb:{arch:.375},b6:{arch:.365},cls500:{arch:.375},m4:{arch:.37},m5e60:{arch:.385},gsx:{arch:[.36,.38]}};

/** Every mesh on the springs that is part of the outside, with its place in the car. */
export function skins({chassis,cabinGroup}){
 const list=[];
 const walk=(o,into)=>{
  if(o===cabinGroup)return;
  if(o!==chassis){o.updateMatrix();into=into.clone().multiply(o.matrix)}
  if(o.isMesh&&!o.isInstancedMesh&&!Array.isArray(o.material)&&o.geometry.attributes.position)list.push({mesh:o,into});
  for(const child of o.children)walk(child,into);
 };
 walk(chassis,new T.Matrix4());return list;
}
/** All corners of a skin in metres of the car. The same ones are asked for many times while one car gets its kit. */
function corners(skin){
 const {mesh:{geometry:g},into}=skin;if(skin.from===g)return skin.at;
 const p=g.attributes.position,n=p.count,at=new Float32Array(n*3),v=new T.Vector3();
 for(let i=0;i<n;i++)v.fromBufferAttribute(p,i).applyMatrix4(into).toArray(at,i*3);
 skin.from=g;return skin.at=at;
}
/** The triangles of a mesh in metres of the car: call(ax,ay,az,bx,...). */
function triangles(skin,call){
 const g=skin.mesh.geometry,at=corners(skin),index=g.index,total=(index||g.attributes.position).count;
 const I=i=>(index?index.getX(i):i)*3;
 for(let i=0;i+2<total;i+=3){const a=I(i),b=I(i+1),c=I(i+2);call(at[a],at[a+1],at[a+2],at[b],at[b+1],at[b+2],at[c],at[c+1],at[c+2])}
}
export const plated=({mesh})=>!!(mesh.userData.plate||mesh.material.userData.plate);

/** Where the outside of a triangle crosses a level: calls with both ends of the line. `k` is the axis it is cut across. */
function slice(t,k,level,call){
 const hit=[];
 for(let i=0;i<3;i++){
  const a=t[i],b=t[(i+1)%3],d=a[k]-level,e=b[k]-level;
  if(d<0===e<0)continue;
  const f=d/(d-e);hit.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]);
 }
 if(hit.length===2)call(...hit);
}
const blur=(row,times=1)=>{for(;times--;)row=row.map((v,i)=>(row[Math.max(0,i-1)]+2*v+row[Math.min(row.length-1,i+1)])/4);return row};
/** Holes in a row of measurements take the value of their neighbours. */
function fill(row){
 let last=null;const out=row.map(v=>v>0?last=v:last);
 for(let i=out.length-1,next=null;i>=0;i--){if(out[i]==null)out[i]=next;else next=out[i]}
 return out;
}
/** Beyond the edge of the arch nothing is measured: there the flank goes straight on. */
const straight=row=>{
 const out=row.slice();let x=0;
 for(let i=Math.round(COLS*.6);i<COLS;i++){const q=Math.sin(i/(COLS-1)*Math.PI/2);if(out[i]*q<x*.955)out[i]=x/q;else x=Math.max(x,out[i]*q)}
 return out;
};
const read=(row,f)=>{f=clamp(f,0,row.length-1);const i=Math.min(row.length-2,Math.floor(f));return row[i]+(row[i+1]-row[i])*(f-i)};

const measured=new Map();
/**
 * One end of a car, `sign` -1 the front, 1 the rear. Everything is measured from the middle between its wheel arches at
 * this end: `s` are metres along the bumper from the middle of the car to the arch, `y` the height.
 */
export function*endOf(kind,list,axles,sign){
 const key=kind+sign;if(measured.has(key))return measured.get(key);
 const rear=sign>0?1:0,seam=seams[kind],{arch:arches=.36,low=[.165,.185],hook=0}=own[kind]||{},arch=arches[rear]??arches,axle=Math.abs(axles[rear]),centre=axle+.30,top=seam[rear+2];
 const grid=Array.from({length:ROWS},()=>new Float32Array(COLS)),half=Math.PI/2;
 for(const skin of list)if(!plated(skin)){yield;triangles(skin,(...c)=>{
  const t=[[c[0],c[1],c[2]*sign-centre],[c[3],c[4],c[5]*sign-centre],[c[6],c[7],c[8]*sign-centre]];
  if(t.every(p=>p[2]<-.02)||t.every(p=>p[0]<0))return;
  const lo=Math.min(c[1],c[4],c[7]),hi=Math.max(c[1],c[4],c[7]);
  for(let j=Math.max(0,Math.ceil((lo-LOW)/STEP));j<ROWS&&LOW+j*STEP<=hi;j++)slice(t,1,LOW+j*STEP,(a,b)=>{
   let A=Math.atan2(a[0],a[2])/half*(COLS-1),B=Math.atan2(b[0],b[2])/half*(COLS-1);if(A>B)[a,b,A,B]=[b,a,B,A];
   if(B-A>(COLS-1))return;
   for(let i=Math.max(0,Math.ceil(A));i<=Math.min(COLS-1,B);i++){
    const q=i/(COLS-1)*half,sx=Math.sin(q),sz=Math.cos(q),dx=b[0]-a[0],dz=b[2]-a[2],n=sx*dz-sz*dx;
    if(Math.abs(n)<1e-9)continue;
    const r=(a[0]*dz-a[2]*dx)/n;if(r>grid[j][i]&&r<1.4)grid[j][i]=r;
   }
  });
 })}
 const row=y=>clamp(Math.round((y-LOW)/STEP),0,ROWS-1);
 /** The furthest the body reaches between two heights. */
 const reach=(y0,y1)=>fill(Array.from({length:COLS},(_,i)=>{let r=0;for(let j=row(y0);j<=row(y1);j++)r=Math.max(r,grid[j][i]);return r}));
 const edge=blur(straight(reach(top-.03,top+.01)),1),face=blur(straight(reach(Math.min(.36,top-.09),top-.02)),3),foot=blur(straight(reach(low[rear]+.02,low[rear]+.12)),2);
 // Not over a tow hook.
 if(rear&&hook)for(const r of [edge,face,foot]){const z=r[hook]*Math.cos(hook/(COLS-1)*half);for(let i=0;i<hook;i++)r[i]=z/Math.cos(i/(COLS-1)*half)}
 const flank=blur(fill(grid.map(r=>Math.max(...r.slice(COLS-4))).map(r=>r>.7?r:0)),10); // smooth, or strips and folds of the wing would show as ripples
 // Metres along the bumper for every direction.
 const along=[0],at=(r,i)=>[r*Math.sin(i/(COLS-1)*half),r*Math.cos(i/(COLS-1)*half)];
 for(let i=1;i<COLS;i++){const [a,b]=at(face[i-1],i-1),[c,d]=at(face[i],i);along.push(along[i-1]+Math.hypot(c-a,d-b))}
 const length=along.at(-1);
 const turn=s=>{s=Math.abs(s);let i=0;while(i<COLS-2&&along[i+1]<s)i++;return i+(s-along[i])/(along[i+1]-along[i])};
 const end={sign,centre,arch,top:s=>top+(rear?.012:.035)*smooth(Math.abs(s),.40,.8),low:low[rear],length,turn,edge,face,foot,at:read,
  /** How far the arch leaves the bumper free at a height, as a share of the last quarter of a circle. */
  gap:y=>Math.max(0,axle+Math.sqrt(Math.max(0,arch*arch-Math.max(0,y-.32)**2))+.012-centre),
  flank:y=>read(flank,(y-LOW)/STEP),body:(f,y)=>{const j=clamp((y-LOW)/STEP,0,ROWS-2),i=Math.floor(j);return mix(read(grid[i],f),read(grid[i+1],f),j-i)}};
 measured.set(key,end);return end;
}

/** The outside of a flank between the arches: x for a height and a place along the car. */
export function*sideOf(kind,list,axles){
 const key=kind+'|';if(measured.has(key))return measured.get(key);
 const arch=Math.max(...[own[kind]?.arch||.36].flat()),from=axles[0]+arch+.045,to=axles[1]-arch-.045,N=25,M=20;
 const grid=Array.from({length:M},()=>new Float32Array(N));
 for(const skin of list)if(!plated(skin)){yield;triangles(skin,(...c)=>{
  if(Math.max(c[0],c[3],c[6])<.5)return;
  const t=[[c[0],c[1],c[2]],[c[3],c[4],c[5]],[c[6],c[7],c[8]]],lo=Math.min(c[1],c[4],c[7]),hi=Math.max(c[1],c[4],c[7]);
  for(let j=Math.max(0,Math.ceil((lo-LOW)/STEP));j<M&&LOW+j*STEP<=hi;j++)slice(t,1,LOW+j*STEP,(a,b)=>{
   let A=(a[2]-from)/(to-from)*(N-1),B=(b[2]-from)/(to-from)*(N-1);if(A>B)[a,b,A,B]=[b,a,B,A];
   for(let i=Math.max(0,Math.ceil(A));i<=Math.min(N-1,B);i++)grid[j][i]=Math.max(grid[j][i],A===B?Math.max(a[0],b[0]):a[0]+(b[0]-a[0])*(i-A)/(B-A));
  });
 })}
 const rows=grid.map(r=>blur(fill(Array.from(r)).map(v=>v||0),4));
 // The sill: the lowest row that still reaches nearly as far out as the doors.
 const mid=j=>rows[j][Math.floor(N/2)],most=Math.max(...rows.map((_,j)=>mid(j)));let foot=0;while(foot<M-1&&mid(foot)<most-.10)foot++;
 const side={from,to,foot:LOW+foot*STEP,x:(z,y)=>read(rows[clamp(Math.round((y-LOW)/STEP),foot,M-1)],(z-from)/(to-from)*(N-1))};
 measured.set(key,side);return side;
}

/** The rear corner of the boot lid (`roof` false) or of the roof over the hatch, for x from the middle outwards: [z,y]. */
export function*tailOf(kind,list,axles,roof){
 const key=kind+(roof?'^':'_');if(measured.has(key))return measured.get(key);
 const N=16,WIDE=roof?.60:.66,best=Array.from({length:N},()=>[-9,0,0]),least=roof?1.18:.78,from=roof?axles[1]-.4:axles[1]+.45;
 for(const skin of list)if((skin.mesh.userData.hull||['paint','art'].includes(skin.mesh.material.userData.body))&&!(roof&&skin.mesh.material.userData.glass)){yield;triangles(skin,(...c)=>{
  if(Math.max(c[2],c[5],c[8])<from||Math.max(c[1],c[4],c[7])<least)return;
  const t=[[c[0],c[1],c[2]],[c[3],c[4],c[5]],[c[6],c[7],c[8]]],lo=Math.min(c[0],c[3],c[6]),hi=Math.max(c[0],c[3],c[6]);
  for(let i=Math.max(0,Math.ceil(lo/WIDE*(N-1)-.25));i<N&&(i+.25)*WIDE/(N-1)<=hi;i++)slice(t,0,(i+.25)*WIDE/(N-1),(a,b)=>{
   for(const [,y,z] of [a,b]){if(y<least||z<from||!roof&&y>1.16)continue;const v=roof?y+z*.42:y*.75+z*.66;if(v>best[i][0])best[i]=[v,z,y]}
  });
 })}
 if(roof)for(let i=2;i>=0;i--)best[i]=best[3]; // not over the aerial
 const zs=blur(fill(best.map(b=>b[1])),2),ys=blur(fill(best.map(b=>b[2])),2);
 const tail={wide:WIDE,at:x=>{const f=Math.abs(x)/WIDE*(N-1)-.25;return [read(zs,f),read(ys,f)]}};
 measured.set(key,tail);return tail;
}

/** The point of the nose or tail straight ahead of (x,y), as z, or null. */
export function*spot(list,sign,x,y){
 let z=null;
 for(const skin of list)if(!plated(skin)&&!skin.mesh.material.transparent){yield;triangles(skin,(ax,ay,az,bx,by,bz,cx,cy,cz)=>{
  const d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(!d)return;
  const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/d,v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/d;if(u<0||v<0||u+v>1)return;
  const at=(u*az+v*bz+(1-u-v)*cz)*sign;if(at>0&&(z===null||at>z))z=at;
 })}
 return z===null?null:z*sign;
}

/** Takes the old bumper off: whatever of the skin lies where the new one goes. `inside(s,y)` is the radius that may stay. */
export function*strip(list,end,inside){
 const p=new T.Vector3(),{sign,centre}=end;
 for(const skin of list){
  const {mesh,into}=skin;if(plated(skin))continue;
  if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
  const box=mesh.geometry.boundingBox.clone().applyMatrix4(into);if((sign>0?box.max.z:-box.min.z)<centre||box.min.y>end.top(1))continue;
  const at=mesh.geometry.attributes.position,distance=new Float32Array(at.count);let any=false,all=true;
  for(let i=0;i<at.count;i++){
   p.fromBufferAttribute(at,i).applyMatrix4(into);
   const z=p.z*sign-centre,r=Math.hypot(p.x,z),f=Math.atan2(Math.abs(p.x),z)/(Math.PI/2)*(COLS-1);
   distance[i]=Math.min(z-end.gap(p.y)-.006,z<=0?-1:r-inside(f,p.y),end.top(p.x)-.012-p.y);
   if(distance[i]>0)any=true;else all=false;
  }
  if(!any)continue;
  if(all){mesh.visible=false;mesh.userData.cut=true;continue}
  yield;
  const g=mesh.geometry.clone(),rest=Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,a.array]));
  split(g,rest,distance);mesh.geometry=g;yield;
 }
}
