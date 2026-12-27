/**
 * Fills the grid: each cell looks in 26 directions until something stands in the way. Red, green and blue
 * hold where the light comes from, alpha the root of how much there is.
 */
function* rays({solid,NX,NY,NZ}){
 const at=(i,j,k)=>(k*NY+j)*NX+i,EPS=1e-6,clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
 // Share of the open sky's light from this direction.
 const sent=(x,y,z)=>y>.01?.5+.5*Math.min(1,y*1.5):y>-.01?.42:.2;
 const sum=new Float32Array(NX*NY*NZ),dir=new Float32Array(NX*NY*NZ*3),ray=new Float32Array(NX*NY*NZ);
 let whole=0;
 for(let dz=-1;dz<=1;dz++)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
  const n=Math.abs(dx)+Math.abs(dy)+Math.abs(dz);if(!n)continue;
  yield;
  const f=1/Math.sqrt(n),ex=dx*f,ey=dy*f,ez=dz*f,weight=[0,.0476,.0381,.0321][n],outside=sent(ex,ey,ez);
  if(ey>=0)whole+=weight*outside*Math.max(.25,ey);
  const go=(d,N)=>d>0?[N-1,-1,-1]:[0,N,1],[i0,i1,is]=go(dx,NX),[j0,j1,js]=go(dy,NY),[k0,k1,ks]=go(dz,NZ);
  for(let k=k0;k!==k1;k+=ks)for(let j=j0;j!==j1;j+=js)for(let i=i0;i!==i1;i+=is){
   const u=i+dx,v=j+dy,w=k+dz,h=at(i,j,k);let l;
   if(u<0||v<0||w<0||u>=NX||v>=NY||w>=NZ)l=outside;else{const g=at(u,v,w);l=solid[g]?0:ray[g]}
   ray[h]=l;l*=weight;sum[h]+=l;dir[h*3]+=l*ex;dir[h*3+1]+=l*ey;dir[h*3+2]+=l*ez;
  }
 }
 // Soften the steps of the grid along slanted parts; cells inside of something hardly count.
 const beside=[-1,1,-NX,NX,-NX*NY,NX*NY];
 const soft=function*(from,k){
  const to=new Float32Array(from.length),share=new Float64Array(6);
  for(let h=0;h<solid.length;h++){
   if(h%12000===11999)yield;
   const own=solid[h]?.25:2;let w=own;
   for(let n=0;n<6;n++){const g=h+beside[n];w+=share[n]=g<0||g>=solid.length?0:solid[g]?.12:1}
   for(let c=0;c<k;c++){let t=Math.fround(from[h*k+c]*own);for(let n=0;n<6;n++)if(share[n])t=Math.fround(t+from[(h+beside[n])*k+c]*share[n]);to[h*k+c]=t/w}
  }
  return to;
 };
 const sum2=yield*soft(yield*soft(sum,1),1),dir2=yield*soft(yield*soft(dir,3),3),data=new Uint8Array(NX*NY*NZ*4);
 for(let h=0;h<sum.length;h++){
  const s=sum2[h]+EPS;
  for(let i=0;i<3;i++)data[h*4+i]=clamp(128+127*dir2[h*3+i]/s,0,255);
  data[h*4+3]=clamp(255*Math.sqrt(s/whole*.62),0,255);
 }
 return data;
}

// Only one grid in flight, even when looking through a whole garage. The car can go away
// before its answer arrives. Returning from the generator then also stops the worker.
let busy=false;
export function* daylightGrid(grid,immediate=false){
 if(!immediate&&!busy&&typeof Worker!=='undefined'){
  let worker,url,result,failed=false;
  const stop=()=>{if(worker){worker.terminate();worker=null;busy=false}};
  try{
   const code='onmessage=({data})=>{const job=('+rays+')(data);let r;do r=job.next();while(!r.done);postMessage(r.value,[r.value.buffer])}';
   url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
   worker=new Worker(url);busy=true;
   worker.onmessage=({data})=>{result=data;stop()};
   worker.onerror=worker.onmessageerror=()=>{failed=true;stop()};
   // Keep our small copy for an immediate switch to the driver's seat or a worker error.
   worker.postMessage(grid);
   const end=performance.now()+8000;
   while(!result&&!failed&&performance.now()<end)if(yield true)break;
   if(result)return result;
  }catch{
   // A browser may forbid workers made from blobs.
  }finally{
   stop();
   if(url)URL.revokeObjectURL(url);
  }
 }
 return yield* rays(grid);
}
