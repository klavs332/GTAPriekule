// The largest number of trees of each type in view at once, see trees.js.
// Send only a cell number and a type per tree. Round to cells here, before any loss of precision.
function grid(trees,kindOf,side){
 let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;
 for(let i=0;i<trees.length;i++){
  const x=trees[i][0],z=trees[i][1];a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z);
 }
 const w=trees.length?Math.floor((c-a)/side)+1:0,h=trees.length?Math.floor((d-b)/side)+1:0,cells=new Int32Array(trees.length);
 for(let i=0;i<trees.length;i++)cells[i]=(Math.floor((trees[i][1]-b)/side)+1)*(w+1)+Math.floor((trees[i][0]-a)/side)+1;
 return {w,h,cells,kindOf,side};
}
// Also runs as source in a worker. Finish all distances of a type together so one prefix table suffices.
function counter({w,h,cells,kindOf,side}){
 const s=new Int32Array((w+1)*(h+1));let last=-1;
 return (type,reach)=>{
  if(type!==last){
   s.fill(0);last=type;
   for(let i=0;i<cells.length;i++)if(kindOf[i]===type)s[cells[i]]++;
   for(let j=1;j<=h;j++)for(let i=1;i<=w;i++){const k=j*(w+1)+i;s[k]+=s[k-1]+s[k-w-1]-s[k-w-2]}
  }
  const k=Math.ceil(reach/side);let most=0;
  for(let j=0;j<h;j++){
   const t=Math.max(0,j-k)*(w+1),u=Math.min(h,j+k+1)*(w+1);
   for(let i=0;i<w;i++){
    const l=Math.max(0,i-k),r=Math.min(w,i+k+1);
    const n=s[u+r]-s[u+l]-s[t+r]+s[t+l];if(n>most)most=n;
   }
  }
  return Math.max(1,most);
 };
}
export function crowds(trees,kindOf,types,side=25){
 const count=counter(grid(trees,kindOf,side)),known=Array.from({length:types},()=>new Map());
 return (type,reach)=>{
  const seen=known[type];
  if(!seen.has(reach))seen.set(reach,count(type,reach));
  return seen.get(reach);
 };
}
function table(count,types,distances){
 return Array.from({length:types},(_,type)=>distances.map(reach=>count(type,reach)));
}
/** While the town is built. Never wait for a worker or depend on one being allowed. */
export function countAhead(trees,kindOf,types,distances){
 let worker,result,url;
 const stop=()=>{worker?.terminate();worker=null;if(url){URL.revokeObjectURL(url);url=null}};
 try{
  const code='onmessage=({data})=>postMessage(('+table+')(('+counter+')(data),data.types,data.distances))';
  url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
  worker=new Worker(url);
  worker.onerror=worker.onmessageerror=stop;
  worker.onmessage=({data})=>{result=data;stop()};
  const data=grid(trees,kindOf,25);
  worker.postMessage({...data,types,distances},[data.cells.buffer]);
 }catch{stop()}
 return ()=>{
  stop();
  result??=table(counter(grid(trees,kindOf,25)),types,distances);
  return (type,reach)=>result[type][distances.indexOf(reach)];
 };
}
