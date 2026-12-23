import raw from '../data/heights.json';
import detail from '../data/center.bin';
import {detailGrid} from './local-height.js';
const n=261;
export const clamp=(a,b,c)=>Math.min(c,Math.max(b,a));
const a=Float32Array.from(raw,v=>v*.1-55);
const tmp=new Float32Array(a.length);
// Fit a continuous slope through the samples to avoid snapping the camera at grid lines.
for(let k=0;k<2;k++){
 for (let i=0;i<a.length;i++) tmp[i]=.6*a[i]+.2*((a[i-1]??a[i])+(a[i+1]??a[i]));
 for (let i=0;i<a.length;i++) a[i]=.6*tmp[i]+.2*((tmp[i-n]??tmp[i])+(tmp[i+n]??tmp[i]));
}
function row(i,s){
 let A=a[i-1],B=a[i],C=a[i+1],D=a[i+2];
 return B+.5*s*(C-A+s*(2*A-5*B+4*C-D+s*(3*(B-C)+D-A)));
}
function broad(x,z){
 let u=clamp(x/20+130,1,258.999),v=clamp(z/20+130,1,258.999);
 const i=Math.floor(u)+n*Math.floor(v);
 u%=1;v%=1;
 const A=row(i-n,u),B=row(i,u),C=row(i+n,u),D=row(i+2*n,u);
 return B+.5*v*(C-A+v*(2*A-5*B+4*C-D+v*(3*(B-C)+D-A)));
}
export const H=detailGrid(detail,broad);
