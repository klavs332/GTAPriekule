// Corners [x,y,z,u,v,shade] of a face that is copied into a shape at once. A house has thousands of faces, so they are
// written into the same few arrays again and again instead of into new ones.
export const corners=count=>Array.from({length:count},()=>[0,0,0,.5,.5,1]);
const faces=[];
/** The one face with so many corners. It holds until the next one is asked for. */
export const sharedFace=count=>faces[count]??=corners(count);
/** Writes a corner on a wall that runs from (x,z) along (dx,dz): `s` metres along it, `y` up and `d` out of it. */
export function onWall(q,x,z,dx,dz,s,y,d,u=.5,v=.5,k=1){
 q[0]=x+dx*s-dz*d;q[1]=y;q[2]=z+dz*s+dx*d;q[3]=u;q[4]=v;q[5]=k;
 return q;
}
