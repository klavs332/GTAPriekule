// node tools/car_ao.mjs bmw|golf|bora|tt|e36|e39|e90|m4|g63   (after car_model.mjs)
// A byte of ambient visibility per vertex, in part order. Both levels of
// detail index the same positions. All distances in the bake are in metres.
import fs from 'node:fs';
import {CylinderGeometry,Triangle,Vector3} from 'three';
import {inv,nearest,ray,tree} from './car_rays.mjs';
import {bmwTyres,wheelCentre} from '../src/bmw-tyres.js';

const kind=process.argv[2]||'bmw',file='data/cars/'+kind;
const raw=fs.readFileSync(file+'.bin'),start=4+raw.readUInt32LE(0);
const {parts,axles,track:halfTrack,radius}=JSON.parse(raw.subarray(4,start));
const read=(Type,at,n)=>new Type(raw.buffer,raw.byteOffset+start+at,n);
const wheel=p=>p.group==='wheel'||p.group==='still';

for(const p of parts){
  const pos=read(Uint16Array,p.pos,p.count*3),nor=read(p.normal16?Int16Array:Int8Array,p.nor,p.count*3);
  p.points=Array.from({length:p.count},(_,i)=>{
    const at=k=>p.lo[k]+(p.hi[k]-p.lo[k])*pos[3*i+k]/65535;
    return {v:new Vector3(at(0),at(1),at(2)),n:new Vector3().fromArray(nor,3*i).normalize(),sum:0,weight:0};
  });
  const indicesFor=([offset,n,bytes])=>read(bytes===2?Uint16Array:Uint32Array,offset,n);
  const indices=indicesFor(p.lods[0]);
  p.low=indicesFor(p.lods[1]);
  p.faces=[];
  for(let i=0;i<indices.length;i+=3){
    const a=p.points[indices[i]],b=p.points[indices[i+1]],c=p.points[indices[i+2]];
    const tri=new Triangle(a.v,b.v,c.v);
    if(tri.getArea()>1e-12)p.faces.push({a,b,c,tri});
  }
}

// Glazing lets light in. Wheels shade the arches, but the fixed shell must
// never leave a dark crescent that rotates along with the rim.
const shell=[],rim=[],inside=[];
for(const p of parts){
  if(p.role==='glass'||p.role==='clear')continue;
  for(const {tri} of p.faces){
    (wheel(p)?rim:p.group==='dash'?inside:shell).push(tri);
  }
}
// Bake the broad shadow of the current wheel envelopes under the wings.
for(const z of axles){
  const {track,height}=kind!=='bmw'?{track:halfTrack,height:kind==='golf'?.313:radius}:wheelCentre(z>0);
  const tyres=kind!=='bmw'?[new CylinderGeometry(radius,radius,halfTrack===0?.069:.205,36).rotateZ(Math.PI/2)]:Object.values(bmwTyres(z>0,1));
  for(const g of tyres){
    const p=g.attributes.position,ids=g.index.array;
    for(const side of halfTrack===0?[1]:[-1,1]){
      const vertices=Array.from({length:p.count},(_,i)=>
        new Vector3(side*(track+p.getX(i)),height+p.getY(i),z+side*p.getZ(i)));
      for(let i=0;i<ids.length;i+=3)shell.push(new Triangle(vertices[ids[i]],vertices[ids[i+1]],vertices[ids[i+2]]));
    }
  }
}
const bodyTree=tree(shell),wheelTree=tree(rim),insideTree=inside.length?tree(inside):null; // the cabin around the driver is a copy of its own
// Fixed cosine-weighted directions. A normal offset clears quantisation noise
// on neighbouring panels. Reach further into the barrel behind the spokes.
const count=64,samples=Array.from({length:count},(_,i)=>{
  const r=Math.sqrt((i+.5)/count),a=i*2.39996323;
  return new Vector3(r*Math.cos(a),r*Math.sin(a),Math.sqrt(1-r*r));
});
const u=new Vector3(),v=new Vector3(),n=new Vector3();
function visibility(root,a,b,c){
  const limit=root===wheelTree?.36:.16;
  n.copy(a.n).multiplyScalar(2/3).addScaledVector(b.n,1/6).addScaledVector(c.n,1/6).normalize();
  u.set(0,1,0);
  if(Math.abs(n.y)>.95)u.set(0,0,1);
  u.cross(n).normalize();
  v.crossVectors(n,u);
  ray.origin.copy(a.v).multiplyScalar(2/3).addScaledVector(b.v,1/6).addScaledVector(c.v,1/6).addScaledVector(n,.0008);
  let sum=0;
  for(const d of samples){
    const dir=ray.direction.copy(n).multiplyScalar(d.z).addScaledVector(u,d.x).addScaledVector(v,d.y);
    inv.set(1/dir.x,1/dir.y,1/dir.z);
    const t=nearest(root,limit)/limit;
    sum+=1-(1-t)**3;
  }
  return sum/samples.length;
}

// Three-point quadrature inside each face. Measuring only at the corner
// would let a millimetre-wide seam darken an entire sparsely meshed door.
for(const p of parts){
  const root=wheel(p)?wheelTree:p.group==='dash'?insideTree:bodyTree;
  for(const {a,b,c,tri} of p.faces){
    const x=visibility(root,a,b,c),y=visibility(root,b,c,a),z=visibility(root,c,a,b);
    const w=tri.getArea(),average=(x+y+z)/3;
    for(const [point,value] of [[a,x],[b,y],[c,z]]){
      // Invert the barycentric interpolation used in visibility().
      point.sum+=w*(2*value-average);
      point.weight+=w;
    }
  }
  // The simplified index buffer can keep a few vertices dropped by LOD 0.
  for(const i of p.low){
    const q=p.points[i];
    if(!q.weight){q.sum=visibility(root,q,q,q);q.weight=1}
  }
}
const ao=Buffer.from(parts.flatMap(p=>p.points.map(({sum,weight})=>
  weight?Math.round(255*Math.max(0,Math.min(1,sum/weight))):255)));
fs.writeFileSync(file+'.ao.bin',ao);
console.log(file+'.ao.bin',ao.length,'vertices');
