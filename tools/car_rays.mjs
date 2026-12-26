// Rays through the triangles of a car, for car_ao.mjs and car_seen.mjs.
import {Box3,Ray,Vector3} from 'three';
// Split by surface area cost so large panels sit outside the dense grille
// and trim subtrees. Each ray then visits only a few nearby triangles.
export function tree(tris){
  const box=new Box3(),expand=(b,t)=>b.expandByPoint(t.a).expandByPoint(t.b).expandByPoint(t.c);
  for(const t of tris)expand(box,t);
  if(tris.length<=5)return {box,tris};
  const s=new Vector3(),area=b=>{b.getSize(s);return s.x*s.y+s.y*s.z+s.z*s.x};
  let best=Infinity,split,axis;
  const n=tris.length,cost=new Float64Array(n);
  const mid=(t,k)=>t.a[k]+t.b[k]+t.c[k];
  for(const k of ['x','y','z']){
    tris.sort((a,b)=>mid(a,k)-mid(b,k));
    const left=new Box3(),right=new Box3();
    for(let i=1;i<n;i++)cost[i]=area(expand(left,tris[i-1]))*i;
    for(let i=n-1;i>=1;i--){
      const v=cost[i]+area(expand(right,tris[i]))*(n-i);
      if(v<best){best=v;split=i;axis=k}
    }
  }
  tris.sort((a,b)=>mid(a,axis)-mid(b,axis));
  return {box,left:tree(tris.slice(0,split)),right:tree(tris.slice(split))};
}
export const ray=new Ray(),inv=new Vector3(),hit=new Vector3();
/** How far `ray` gets before it hits something, at most `distance`. `inv` holds one over its direction. */
export function nearest(node,distance){
  const {min,max}=node.box,o=ray.origin;
  const x0=(min.x-o.x)*inv.x,x1=(max.x-o.x)*inv.x;
  const y0=(min.y-o.y)*inv.y,y1=(max.y-o.y)*inv.y;
  const z0=(min.z-o.z)*inv.z,z1=(max.z-o.z)*inv.z;
  if(Math.max(0,Math.min(x0,x1),Math.min(y0,y1),Math.min(z0,z1))>
     Math.min(distance,Math.max(x0,x1),Math.max(y0,y1),Math.max(z0,z1)))return distance;
  if(!node.tris)return nearest(node.right,nearest(node.left,distance));
  for(const t of node.tris){
    if(ray.intersectTriangle(t.a,t.b,t.c,false,hit))distance=Math.min(distance,o.distanceTo(hit));
  }
  return distance;
}
