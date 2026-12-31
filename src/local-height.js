// Sample the four-metre grid at the same lattice as the visible terrain.
// The outer cells fade into the national DEM. LĢIA class 2 is the *bed*
// of a river, so the deck through each crossing is interpolated separately.
import town from '../data/town.json';
import {shops,local} from './places.js';
import {SLUICE,sluice} from './dambja-dam.js';
import {bridgeEnds} from './valley-bridge.js';

export function detailGrid(data,broad){
 const nx=1001,nz=964,x0=-1500,z0=-2500,step=4;
 const grid=new Float32Array(nx*nz);
 const view=new DataView(data.buffer,data.byteOffset,data.byteLength);
 if(view.byteLength!==nx*nz*2)throw Error('Nepilnīgi reljefa dati');
 for(let i=0;i<grid.length;i++){
   const word=view.getUint16(i*2,true);
   const weight=word&15;
   const fine=(word>>4)*.04-55;
   if(weight===15){grid[i]=fine;continue}
   const wide=broad(x0+(i%nx)*step,z0+Math.floor(i/nx)*step);
   const w=weight/15;
   grid[i]=wide+(fine-wide)*w*w*(3-2*w);
 }
 function raw(x,z){
   const u=(x-x0)/step,v=(z-z0)/step;
   if(u<0||v<0||u>=nx-1||v>=nz-1)return null;
   const i=Math.floor(u)+nx*Math.floor(v);
   const a=u%1,b=v%1;
   return (grid[i]*(1-a)+grid[i+1]*a)*(1-b)+(grid[i+nx]*(1-a)+grid[i+nx+1]*a)*b;
 }
 // The sluice on Dambja iela is a footbridge on the map. Its deck is narrow: the banks on both sides stay low.
 // The bridge to Pumpura iela is not on the map at all.
 for(const r of [...town.roads,{p:bridgeEnds,valley:true}])if(r.valley||r.bridge&&r.w>2||r.i===SLUICE){
   const dam=r.valley||r.i===SLUICE,[[x,z],[u,v]]=r.i===SLUICE?sluice:[r.p[0],r.p[r.p.length-1]],reach=dam?9.5:r.w+9,slope=dam?3.4:7;
   const length=Math.hypot(u-x,v-z);
   const dx=(u-x)/length,dz=(v-z)/length;
   const a=raw(x-dx*7,z-dz*7),b=raw(u+dx*7,v+dz*7);
   if(a===null||b===null)continue;
   // Only the points that can lie under it, not the whole map.
   const from=(o,d,e)=>Math.max(0,Math.ceil((o+Math.min(-7*d,(length+7)*d)-reach*Math.abs(e))/step)-1),to=(o,d,e,n)=>Math.min(n-1,Math.floor((o+Math.max(-7*d,(length+7)*d)+reach*Math.abs(e))/step)+1);
   const I=to(x-x0,dx,dz,nx),J=to(z-z0,dz,dx,nz);
   for(let j=from(z-z0,dz,dx);j<=J;j++)for(let i=from(x-x0,dx,dz);i<=I;i++){
     const px=x0+i*step-x,pz=z0+j*step-z;
     const s=px*dx+pz*dz,lateral=Math.abs(px*dz-pz*dx);
     if(s<-7||s>length+7||lateral>reach)continue;
     const k=i+j*nx,t=(s+7)/(length+14);
     const fall=Math.min(1,Math.max(0,(reach-lateral)/slope));
     const deck=a*(1-t)+b*t+.16*Math.sin(Math.PI*t);
     grid[k]+=fall*Math.max(0,deck-grid[k]);
   }
 }
 // The survey smooths the bank behind Baznīcas 18 right through its garage. The yard of the tyre
 // workshop is level, and the bank rises beyond its walls.
 {
   const s=shops.find(s=>s.id==='riepas'),I=Math.round((s.x-x0)/step),J=Math.round((s.z-z0)/step),level=raw(s.x,s.z)+.9;
   for(let j=J-8;j<=J+8;j++)for(let i=I-8;i<=I+8;i++){
     const [u,v]=local(s,x0+i*step,z0+j*step),out=Math.hypot(Math.max(0,Math.abs(u)-9),Math.max(0,v-13,-6-v));
     const near=Math.max(0,1-out/11),k=i+j*nx;grid[k]+=near*near*(3-2*near)*(level-grid[k]);
   }
 }
 function row(i,t){
   const a=grid[i-1],b=grid[i],c=grid[i+1],d=grid[i+2];
   return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
 }
 return (x,z)=>{
   const u=(x-x0)/step,v=(z-z0)/step;
   const edge=Math.min(u,v,nx-1-u,nz-1-v);
   if(edge<=1)return raw(x,z)??broad(x,z);
   const i=Math.floor(u)+nx*Math.floor(v);
   const a=row(i-nx,u%1),b=row(i,u%1),c=row(i+nx,u%1),d=row(i+2*nx,u%1),t=v%1;
   return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
 };
}
