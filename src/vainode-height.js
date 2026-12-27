// Vaiņode and Gramzda, 8 m grid of bare-earth heights from tools/vainode_land.py.
// One repeated sample around the edge lets the same cubic interpolate
// right up to the boundary, including the join with the shortened roads.
import data from '../data/vainode_land.bin';
import south from '../data/gramzda_land.bin';
const N=501,stride=N+2;
function heightGrid(data,x0,z0){
 const grid=new Float32Array(stride*stride);
 const source=new DataView(data.buffer,data.byteOffset,data.byteLength);
 const bound=v=>Math.min(N-1,Math.max(0,v));
 for(let j=0;j<stride;j++)for(let i=0;i<stride;i++){
  const index=bound(j-1)*N+bound(i-1);
  grid[j*stride+i]=source.getUint16(index*2,true)*.04-55;
 }

 function cubic(a,b,c,d,t){
  return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
 }
 const row=(i,t)=>cubic(grid[i],grid[i+1],grid[i+2],grid[i+3],t);
 return (x,z)=>{
  const u=bound((x-x0)/8),v=bound((z-z0)/8);
  const i=Math.min(N-2,Math.floor(u)),j=Math.min(N-2,Math.floor(v)),start=i+j*stride,t=u-i;
  return cubic(row(start,t),row(start+stride,t),row(start+stride*2,t),row(start+stride*3,t),v-j);
 };
}
export const vainodeHeight=heightGrid(data,3800,-1800);
export const gramzdaHeight=heightGrid(south,-1400,1200);
