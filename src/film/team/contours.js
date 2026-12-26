import {BufferAttribute,Vector3} from 'three';

// Round the coarse edges of the silhouette once, before the first draw.
// The lids and lips are already dense. Only split edges on the rigid
// part of the head, keeping each new point bound to the same bone.
export function contours(g){
 const {position:p,normal:n,skinIndex:bone,skinWeight:weight}=g.attributes;
 const ids=g.index.array,faces=[],edges=new Map(),add=[];
 const d=new Vector3(),u=new Vector3(),v=new Vector3(),offset=new Vector3();
 function midpoint(a,b){
  const key=Math.min(a,b)*p.count+Math.max(a,b);
  if(edges.has(key))return edges.get(key);
  if(weight.getX(a)!==1||weight.getX(b)!==1||bone.getX(a)!==bone.getX(b))return -1;
  const y=(p.getY(a)+p.getY(b))*.5,z=(p.getZ(a)+p.getZ(b))*.5;
  if(y<1.62||y>1.82||z<.023)return -1;
  d.fromBufferAttribute(p,b).sub(u.fromBufferAttribute(p,a));
  if(d.lengthSq()<.0055**2)return -1;
  // Midpoint of a cubic Hermite arc. The two tangents are the edge
  // projected into the tangent planes, including across UV seams.
  u.fromBufferAttribute(n,a);v.fromBufferAttribute(n,b);
  if(u.dot(v)<.48)return -1;
  offset.copy(v).multiplyScalar(d.dot(v)).addScaledVector(u,-d.dot(u)).multiplyScalar(.125);
  if(offset.lengthSq()<.000065**2)return -1;
  offset.clampLength(0,.00074);
  const mid=p.count+add.length;
  edges.set(key,mid);add.push([a,b,offset.x,offset.y,offset.z]);
  return mid;
 }
 // Neighbouring triangles share an edge decision, so even a partial
 // split leaves no cracks. Rotate the single or the missing cut to ab.
 for(let i=0;i<ids.length;i+=3){
  let a=ids[i],b=ids[i+1],c=ids[i+2];
  let ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a);
  const cuts=(ab>=0)+(bc>=0)+(ca>=0);
  if(!cuts){faces.push(a,b,c);continue}
  if(cuts===3){faces.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca);continue}
  while((ab>=0)!==(cuts===1)){
   [a,b,c]=[b,c,a];[ab,bc,ca]=[bc,ca,ab];
  }
  if(cuts===1)faces.push(a,ab,c,ab,b,c);
  else faces.push(a,b,ca,ca,b,bc,ca,bc,c);
 }
 // Interpolate every packed stream, including relative expression offsets.
 function expand(attr){
  const src=attr.array,k=attr.itemSize,dst=new src.constructor(src.length+add.length*k);
  dst.set(src);
  for(let i=0;i<add.length;i++){
   const point=add[i],a=point[0]*k,b=point[1]*k;
   for(let j=0;j<k;j++){
    const avg=(src[a+j]+src[b+j])*.5;
    dst[src.length+i*k+j]=avg+(attr===p?point[2+j]:0);
   }
  }
  return new BufferAttribute(dst,k,attr.normalized);
 }
 for(const [name,attr] of Object.entries(g.attributes))g.setAttribute(name,expand(attr));
 for(const [name,list] of Object.entries(g.morphAttributes))g.morphAttributes[name]=list.map(expand);
 g.setIndex(faces);
}
