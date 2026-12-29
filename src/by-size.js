/**
 * Puts the thick triangles of a shape first, so that a shorter draw range leaves out the thin ones: window bars, rails, edges of boards.
 * `limits` are metres, falling. Returns how many indices to draw for each of them, and last for the whole shape.
 */
export function bySize(geometry,limits){
 const p=geometry.attributes.position.array,index=geometry.index.array,all=limits.length,which=new Uint8Array(index.length/3),ends=new Array(all+1).fill(0);
 for(let i=0;i<index.length;i+=3){
  const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
  const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
  // How thick it is across its longest side.
  const longest=Math.sqrt(Math.max(ux*ux+uy*uy+uz*uz,vx*vx+vy*vy+vz*vz,(vx-ux)**2+(vy-uy)**2+(vz-uz)**2));
  const thick=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/(longest||1);let k=0;while(k<all&&!(thick>=limits[k]))k++;
  which[i/3]=k;ends[k]+=3;
 }
 const old=index.slice(),next=[];let n=0;
 for(let k=0;k<=all;k++){next.push(n);n+=ends[k];ends[k]=n}
 for(let i=0;i<which.length;i++){const k=which[i],to=next[k];index[to]=old[i*3];index[to+1]=old[i*3+1];index[to+2]=old[i*3+2];next[k]=to+3}
 return ends;
}
