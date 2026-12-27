// Village grids use 8 m steps with one repeated sample at each edge.
import south from '../data/gramzda_land.bin';
import east from '../data/vainode_land.bin';
import north from '../data/bunka_land.bin';

function cubic(a,b,c,d,t){
 return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
}
function sheet(data,N,x0,z0){
 const stride=N+2,grid=new Float32Array(stride*stride);
 const source=new DataView(data.buffer,data.byteOffset,data.byteLength);
 const bound=v=>Math.min(N-1,Math.max(0,v));
 for(let j=0;j<stride;j++)for(let i=0;i<stride;i++){
  const index=bound(j-1)*N+bound(i-1);
  grid[j*stride+i]=source.getUint16(index*2,true)*.04-55;
 }
 const row=(i,t)=>cubic(grid[i],grid[i+1],grid[i+2],grid[i+3],t);
 return (x,z)=>{
  const u=bound((x-x0)/8),v=bound((z-z0)/8);
  const i=Math.min(N-2,Math.floor(u)),j=Math.min(N-2,Math.floor(v)),start=i+j*stride,t=u-i;
  return cubic(row(start,t),row(start+stride,t),row(start+stride*2,t),row(start+stride*3,t),v-j);
 };
}
export const vainodeHeight=sheet(east,501,3800,-1800);
export const bunkaHeight=sheet(north,376,-6000,-7500);
export const gramzdaHeight=sheet(south,501,-1400,1200);
