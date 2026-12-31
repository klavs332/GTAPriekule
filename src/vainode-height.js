// 8 m grid of bare-earth heights from tools/vainode_land.py. One repeated
// sample around the edge lets the same cubic interpolate up to the boundary.
import south from '../data/gramzda_land.bin';
import north from '../data/bunka_land.bin';
import data from '../data/vainode_land.bin';
import {moveOut} from './map-data.js';

function cubic(a,b,c,d,t){
 return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
}

export function heightGrid(bytes,x0,z0,size){
 const n=size/8+1,stride=n+2,grid=new Float32Array(stride*stride);
 const source=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(source.byteLength!==2*n*n)throw Error('Nepareizs reljefa režģa izmērs');
 const bound=v=>Math.min(n-1,Math.max(0,v));
 for(let j=0;j<stride;j++)for(let i=0;i<stride;i++){
  const index=bound(j-1)*n+bound(i-1);
  grid[j*stride+i]=source.getUint16(index*2,true)*.04-55;
 }
 const row=(i,t)=>cubic(grid[i],grid[i+1],grid[i+2],grid[i+3],t);
 return (x,z)=>{
  const u=bound((x-x0)/8),v=bound((z-z0)/8);
  const i=Math.min(n-2,Math.floor(u)),j=Math.min(n-2,Math.floor(v)),start=i+j*stride,t=u-i;
  return cubic(row(start,t),row(start+stride,t),row(start+stride*2,t),row(start+stride*3,t),v-j);
 };
}

export const vainodeHeight=heightGrid(data,3800,-1800,4000);
export const bunkaHeight=heightGrid(north,-6000,-7500,3000);
export const gramzdaHeight=heightGrid(south,-1400,1200,4000);
for(const file of [data,north,south])moveOut(file); // all of it is in the grids now
