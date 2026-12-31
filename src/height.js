import {atVecpils,relief} from './vecpils.js';
import {vainodeHeight,gramzdaHeight,bunkaHeight} from './vainode-height.js';
import {purmsatiHeight} from './purmsati-height.js';
import {photoEast,purmsatiWeight,townSouth,gramzdaNorth,vainodeWest,northEdge,bunkaSouth} from './extent.js';
import {ligoRise} from './ligo.js';
import raw from '../data/heights.json';
import detail from '../data/center.bin';
import {detailGrid} from './local-height.js';
import {moveOut} from './map-data.js';
import {ditchDepth} from './ditch.js';
const n=321,rows=341,left=190,top=210; // samples in a row, rows, and the place of 0, 0
export const clamp=(a,b,c)=>Math.min(c,Math.max(b,a));
const a=Float32Array.from(raw,v=>v*.1-55);raw.length=0;
{ // Fit a continuous slope through the samples to avoid snapping the camera at grid lines.
 const tmp=new Float32Array(a.length);
 for(let k=0;k<2;k++){
  for (let i=0;i<a.length;i++) tmp[i]=.6*a[i]+.2*((a[i-1]??a[i])+(a[i+1]??a[i]));
  for (let i=0;i<a.length;i++) a[i]=.6*tmp[i]+.2*((tmp[i-n]??tmp[i])+(tmp[i+n]??tmp[i]));
 }
}
function row(i,s){
 let A=a[i-1],B=a[i],C=a[i+1],D=a[i+2];
 return B+.5*s*(C-A+s*(2*A-5*B+4*C-D+s*(3*(B-C)+D-A)));
}
function broad(x,z){
 let u=clamp(x/20+left,1,n-2.001),v=clamp(z/20+top,1,rows-2.001);
 const i=Math.floor(u)+n*Math.floor(v);
 u%=1;v%=1;
 const A=row(i-n,u),B=row(i,u),C=row(i+n,u),D=row(i+2*n,u);
 return B+.5*v*(C-A+v*(2*A-5*B+4*C-D+v*(3*(B-C)+D-A)));
}
const land=detailGrid(detail,broad);moveOut(detail);
// Ease into the higher ground between the two measured approaches.
function terrain(x,z){
 if(x<-1500&&z>1350){
  const t=purmsatiWeight(x,z),south=purmsatiHeight(x,z);
  if(t===1)return south;
  const north=land(x,z);
  return north+(south-north)*t;
 }
 if(z<=bunkaSouth)return bunkaHeight(x,z);
 if(z<northEdge){
  const d=northEdge-z,t=d/(northEdge-bunkaSouth),s=t*t*(3-2*t);
  const south=land(x,northEdge-60*(1-Math.exp(-d/60)));
  return south+(bunkaHeight(x,bunkaSouth)-south)*s;
 }
 if(z>townSouth&&x<vainodeWest&&(x>=0||z>=gramzdaNorth&&x>=-1400)){
   if(z>=gramzdaNorth)return gramzdaHeight(x,z);
   const t=(z-townSouth)/(gramzdaNorth-townSouth),s=t*t*(3-2*t);
   const north=land(x,townSouth+60*(1-Math.exp((townSouth-z)/60)));
   const south=gramzdaHeight(x,gramzdaNorth-60*(1-Math.exp((z-gramzdaNorth)/60)));
   return north+(south-north)*s;
 }
 if(x<=photoEast)return atVecpils(x,z)?relief(x,z,land(x,z)):land(x,z)+ligoRise(x,z);
 if(x>=vainodeWest)return vainodeHeight(x,z);
 const d=x-photoEast,t=d/(vainodeWest-photoEast),s=t*t*(3-2*t);
 const west=land(photoEast+80*(1-Math.exp(-d/80)),z);
 const east=vainodeHeight(vainodeWest,z);
 return west+(east-west)*s+1.6*Math.sin(d/86)*s*(1-s)*4;
}
export const H=(x,z)=>terrain(x,z)-ditchDepth(x,z);

// The road mesh is sampled every four metres. Conform small details to
// its triangles, since the continuous height field can differ by centimetres.
// Dozens of modules ask, all for the same corners, so they share one memory of them.
const corners=new Map();
function sample(i,j){
 const key=i*4096+j;let y=corners.get(key);
 if(y===undefined)corners.set(key,y=terrain(i*4,j*4));
 return y;
}
export function roadHeight(){
 return (x,z)=>{
   const i=Math.floor(x/4),j=Math.floor(z/4),u=x/4-i,v=z/4-j;
   const b=sample(i+1,j),d=sample(i,j+1);
   const y=u+v<=1?sample(i,j)*(1-u-v)+b*u+d*v:
     sample(i+1,j+1)*(u+v-1)+b*(1-v)+d*(1-u);
   return y-ditchDepth(x,z);
 };
}
