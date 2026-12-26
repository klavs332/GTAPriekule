// Drops the triangles nobody can see from outside: the insides of closed doors, doubled panels.
// Depth pictures from many directions, down to a little below the horizon; glass hides nothing.
import {BufferAttribute,BufferGeometry,Triangle,Vector3} from 'three';
import {inv,nearest,ray,tree} from './car_rays.mjs';
const CELL=.004,NEAR=.006;
/** `list` is [{g,clear}], geometries in metres. Each index is cut down to what some view shows. */
export function seenOnly(list,views=90){
 const all=[];
 for(const o of list){
  const p=o.g.attributes.position,x=o.g.index.array;o.keep=new Uint8Array(x.length/3);o.front=new Uint8Array(x.length/3);
  if(o.clear){o.keep.fill(1);continue}
  o.at=p.array;o.x=x;all.push(o);
 }
 const W=1500,depth=new Float32Array(W*W),u=new Vector3(),v=new Vector3(),d=new Vector3(),P=[0,0,0,0,0,0,0,0,0];
 const load=(o,i)=>{
  for(let k=0;k<3;k++){
   const q=o.x[i+k]*3,X=o.at[q],Y=o.at[q+1]-.6,Z=o.at[q+2];
   P[k*3]=(X*u.x+Y*u.y+Z*u.z)/CELL+W/2;P[k*3+1]=(X*v.x+Y*v.y+Z*v.z)/CELL+W/2;P[k*3+2]=X*d.x+Y*d.y+Z*d.z;
  }
 };
 for(let n=0;n<views;n++){
  // `d` points at the viewer. Even spread between 14 degrees below the horizon and straight up.
  const y=-.24+1.23*(n+.5)/views,r=Math.sqrt(1-y*y),a=n*2.39996323;
  d.set(r*Math.cos(a),y,r*Math.sin(a));u.set(-d.z,0,d.x).normalize();v.crossVectors(d,u);depth.fill(-1e9);
  for(const o of all)for(let i=0;i<o.x.length;i+=3){
   load(o,i);const [ax,ay,az,bx,by,bz,cx,cy,cz]=P,area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(Math.abs(area)<1e-9)continue;
   const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(W-1,Math.floor(Math.max(ax,bx,cx))),y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(W-1,Math.floor(Math.max(ay,by,cy)));
   for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++){
    const s=((px-ax)*(cy-ay)-(py-ay)*(cx-ax))/area,t=((bx-ax)*(py-ay)-(by-ay)*(px-ax))/area;
    if(s<0||t<0||s+t>1)continue;
    const z=az+s*(bz-az)+t*(cz-az),q=py*W+px;if(z>depth[q])depth[q]=z;
   }
  }
  for(const o of all)for(let i=0;i<o.x.length;i+=3){
   load(o,i);const faces=(P[3]-P[0])*(P[7]-P[1])-(P[4]-P[1])*(P[6]-P[0])>0;if(o.keep[i/3]&&!faces)continue;
   for(const [s,t] of [[.333,.333],[.08,.08],[.84,.08],[.08,.84]]){
    const w=1-s-t,px=Math.round(w*P[0]+s*P[3]+t*P[6]),py=Math.round(w*P[1]+s*P[4]+t*P[7]);
    if(px<0||py<0||px>=W||py>=W||w*P[2]+s*P[5]+t*P[8]>depth[py*W+px]-NEAR){o.keep[i/3]=1;if(faces)o.front[i/3]++;break}
   }
  }
 }
 // The source has each sheet of metal twice, back to back. Of a pair stays the one that faces out.
 const pairs=new Map(),corner=(o,j)=>[0,1,2].map(k=>Math.round(o.at[o.x[j]*3+k]*4000)).join();
 for(const o of all)for(let i=0;i<o.x.length;i+=3){
  if(!o.keep[i/3])continue;
  const c=[corner(o,i),corner(o,i+1),corner(o,i+2)],key=c.sort().join('|'),was=pairs.get(key);
  if(c[0]===c[1]||c[1]===c[2]){o.keep[i/3]=0;continue}
  if(was&&was.o.front[was.i]>=o.front[i/3]){o.keep[i/3]=0;continue}
  if(was)was.o.keep[was.i]=0;pairs.set(key,{o,i:i/3});
 }
 let before=0,after=0;
 for(const o of list){
  const x=o.g.index.array,out=[];for(let i=0;i<x.length;i+=3)if(o.keep[i/3])out.push(x[i],x[i+1],x[i+2]);
  before+=x.length/3;after+=out.length/3;o.g.setIndex(out);
 }
 console.log('seen from outside',after,'of',before,'triangles');
}
/** The same for the driver: what no eye in `eyes` can see goes, and what stays is turned to face him. Single sheets such as
 * the roof lining often face the street in the source. Gives new geometries for `list`, null where nothing is left. */
export function seenByDriver(list,eyes){
 const all=[],faces=list.map(g=>{
  const p=g.attributes.position,x=g.index.array,r=[];
  for(let i=0;i<x.length;i+=3){const t=new Triangle(...[0,1,2].map(k=>new Vector3().fromBufferAttribute(p,x[i+k])));t.at=i;if(t.getArea()>1e-10){r.push(t);all.push(t)}}
  return r;
 }),root=tree([...all]),spot=new Vector3(),n=new Vector3();let after=0;
 const result=list.map((g,j)=>{
  const {position:p,normal:q}=g.attributes,x=g.index.array,slot=new Map(),pos=[],nor=[],idx=[];
  for(const t of faces[j]){
   let front=0,seen=false;t.getNormal(n);
   for(const eye of eyes){
    for(const [u,v] of [[.333,.333],[.08,.08],[.84,.08],[.08,.84]]){
     spot.copy(t.a).multiplyScalar(1-u-v).addScaledVector(t.b,u).addScaledVector(t.c,v);
     const d=ray.direction.copy(spot).sub(ray.origin.copy(eye)),far=d.length();d.divideScalar(far);inv.set(1/d.x,1/d.y,1/d.z);
     if(nearest(root,far)<far-.003)continue;
     seen=true;front-=n.dot(d);break;
    }
   }
   if(!seen)continue;
   const away=front<0;after++;
   for(const k of away?[0,2,1]:[0,1,2]){
    const v=x[t.at+k],turn=q.getX(v)*n.x+q.getY(v)*n.y+q.getZ(v)*n.z>0===away,key=v*2+turn;
    if(!slot.has(key)){const s=turn?-1:1;slot.set(key,pos.length/3);pos.push(p.getX(v),p.getY(v),p.getZ(v));nor.push(s*q.getX(v),s*q.getY(v),s*q.getZ(v))}
    idx.push(slot.get(key));
   }
  }
  if(!idx.length)return null;
  const r=new BufferGeometry();r.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));r.setAttribute('normal',new BufferAttribute(new Float32Array(nor),3));
  r.setAttribute('uv',new BufferAttribute(new Float32Array(pos.length/3*2),2));r.setIndex(idx);return r;
 });
 console.log('seen by the driver',after,'of',all.length,'triangles');return result;
}
