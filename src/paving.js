import paving from '../data/paving.json';
// Verges and yards that the owner had paved, drawn on the grip map. Made by tools/paving.mjs.
// The ground paints them and the wheels have the grip of asphalt on them.
const boxed=rings=>{
 const xs=rings[0].map(p=>p[0]),zs=rings[0].map(p=>p[1]);
 return {rings,box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]};
};
export const paved=paving.areas.map(boxed),pavedOver=paving.over.map(boxed);

/** Whether a point lies on the paving, or within `pad` metres of it. */
export function pavedAt(x,z,pad=0){
 for(const {rings,box} of paved){
  if(x<box[0]-pad||x>box[2]+pad||z<box[1]-pad||z>box[3]+pad)continue;
  let inside=false;
  for(const ring of rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const [a,b]=ring[j],[c,d]=ring[i];
   if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))inside=!inside;
   if(pad){
    const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));
    if((a+u*t-x)**2+(b+v*t-z)**2<pad*pad)return true;
   }
  }
  if(inside)return true;
 }
 return false;
}
