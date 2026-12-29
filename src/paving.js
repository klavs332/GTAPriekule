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
/** Beside the gate at Zviedru vārtu iela, asphalt too: under the two raised footways, and the two corners of the square that were lawn. */
export const gateAsphalt=[
 [[-342.6,73.6],[-334.3,70.5],[-331.4,70.3],[-330.7,72.1],[-338.9,76.1],[-340.3,76.8],[-341.4,76.3]],
 [[-345.4,74.9],[-349,76.7],[-354.8,80.1],[-354.75,81.4],[-354.1,82.5],[-343.3,77.8]],
 [[-338.65,75.9],[-337.18,74.9],[-333.3,73],[-333.62,76.8]],
 [[-339.4,80.6],[-333.95,81.75],[-331.15,84.75],[-332.31,89.9],[-334.8,90.2]]];
/** None of the dirt and grass at the edge of a street there. */
export const noVerge=[betweenLanes,...gateAsphalt];

// One box round all of it: most points anybody asks about are nowhere near.
const all=paved.reduce((a,{box:b})=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])],[1e9,1e9,-1e9,-1e9]);
/** Whether a point lies on the paving, or within `pad` metres of it. */
export function pavedAt(x,z,pad=0){
 if(x<all[0]-pad||x>all[2]+pad||z<all[1]-pad||z>all[3]+pad)return false;
 for(let n=0;n<paved.length;n++){
  const {rings,box}=paved[n];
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
