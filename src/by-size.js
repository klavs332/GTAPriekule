/**
 * Puts the thick triangles of a shape first, so that a shorter draw range leaves out the thin ones: window bars, rails, edges of boards.
 * `limits` are metres, falling. Returns how many indices to draw for each of them, and last for the whole shape.
 */
export function bySize(geometry,limits){
 const p=geometry.attributes.position.array,index=geometry.index.array,parts=[...limits,0].map(()=>[]);
 for(let i=0;i<index.length;i+=3){
  const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
  const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
  // How thick it is across its longest side.
  const longest=Math.sqrt(Math.max(ux*ux+uy*uy+uz*uz,vx*vx+vy*vy+vz*vz,(vx-ux)**2+(vy-uy)**2+(vz-uz)**2));
  const thick=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/(longest||1),k=limits.findIndex(l=>thick>=l);
  parts[k<0?limits.length:k].push(index[i],index[i+1],index[i+2]);
 }
 let n=0;return parts.map(part=>{index.set(part,n);return n+=part.length});
}
