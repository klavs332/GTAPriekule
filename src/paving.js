import paving from '../data/paving.json';
// Verges and yards that the owner had paved, drawn on the grip map. Made by tools/paving.mjs.
// The ground paints them and the wheels have the grip of asphalt on them.
const boxed=rings=>{
 const xs=rings[0].map(p=>p[0]),zs=rings[0].map(p=>p[1]);
 return {rings,box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]};
};
export const paved=paving.areas.map(boxed),pavedOver=paving.over.map(boxed);

/** The ground between the two lanes of Aizputes iela before the roundabout, reaching under both of them. Asphalt with the
 *  traffic island of circle-surface.js on it. Not the owner's paving: the lamp stands there. */
export const betweenLanes=[[-289.7,20],[-291.2,24.6],[-296.45,46.34],[-299.4,59],[-296,59.4],[-293.1,59.6],[-293.6,47.37],[-291.1,33],[-289.5,23]];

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
