import paving from '../data/paving.json';
// Verges and yards that the owner had paved, drawn on the grip map. Made by tools/paving.mjs.
// The ground paints them and the wheels have the grip of asphalt on them.
const boxed=rings=>{
 const xs=rings[0].map(p=>p[0]),zs=rings[0].map(p=>p[1]);
 return {rings,box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]};
};
export const paved=paving.areas.map(boxed),pavedOver=paving.over.map(boxed);
// Which of them reach into each square of the town, with NEAR metres to spare, in the same order.
const CELL=32,NEAR=1,cells=new Map();
for(const area of paved){
 const [a,b,c,d]=area.box;
 for(let i=Math.floor((a-NEAR)/CELL);i<=Math.floor((c+NEAR)/CELL);i++)for(let j=Math.floor((b-NEAR)/CELL);j<=Math.floor((d+NEAR)/CELL);j++){
  const k=i*4096+j;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(area);
 }
}

/** Whether a point lies on the paving, or within `pad` metres of it. */
export function pavedAt(x,z,pad=0){
 // Every wheel asks a hundred times a second, so only the areas near by are looked through.
 let list=paved;
 if(pad<=NEAR){list=cells.get(Math.floor(x/CELL)*4096+Math.floor(z/CELL));if(!list)return false}
 for(let n=0;n<list.length;n++){
  const {rings,box}=list[n];
  if(x<box[0]-pad||x>box[2]+pad||z<box[1]-pad||z>box[3]+pad)continue;
  let inside=false;
  for(let r=0;r<rings.length;r++)for(let ring=rings[r],i=0,j=ring.length-1;i<ring.length;j=i++){
   const from=ring[j],to=ring[i],a=from[0],b=from[1],c=to[0],d=to[1];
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
