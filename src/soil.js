// What the ground is beside the roads: yards, forecourts, drives and footways. Whoever adds one to the paint of
// ground.js also lays it down here, so that the wheels feel what the eye sees. Types as in surface(), town.js.
const SIZE=16,cells=new Map(),key=(i,j)=>i*4096+j;let count=0;
const step=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
/** The ground a painted colour stands for, by the limits of the shader in ground.js: 0 asphalt or paving, 1 gravel, 2 grass. */
export function kindOf(hex){
 const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
 if(step(.022,.05,g-r)>.5||step(.22,.29,g-b)*step(.028,.052,r-g)>.5)return 2;
 return step(.094,.119,r-g)*(1-step(.30,.35,r-g))>.5?1:0; // the reddest surface is the hard school track
}
function add(item,points,pad,layer){
 item.order=layer*1e6+count++;
 let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const [x,z] of points){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)}
 for(let i=Math.floor((a-pad)/SIZE);i<=Math.floor((c+pad)/SIZE);i++)for(let j=Math.floor((b-pad)/SIZE);j<=Math.floor((d+pad)/SIZE);j++){
  const k=key(i,j),cell=cells.get(k);if(!cell){cells.set(k,[item]);continue}
  let n=cell.length;while(n&&cell[n-1].order<item.order)n--;cell.splice(n,0,item); // the topmost first
 }
}
// Painted in this order, each over the ones before.
export const LAND=0,YARD=1,SQUARE=2,LOT=3,PATH=4,PATCH=5,WALK=6,OVER=7; // the last one is painted over the roads as well
/** An outline, or an outline with holes: [[[x,z],…],…]. */
export function lay(p,type,layer){const rings=p[0][0].length?p:[p];add({rings,type},rings[0],0,layer)}
/** Along a line, `w` metres wide. */
export function strip(p,w,type,layer){for(let i=1;i<p.length;i++)add({a:p[i-1],b:p[i],r2:w*w/4,type},[p[i-1],p[i]],w/2,layer)}
function covers({rings,a,b,r2},x,z){
 if(!rings){
  const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1))),u=a[0]+dx*t-x,v=a[1]+dz*t-z;
  return u*u+v*v<r2;
 }
 let yes=false;
 for(const p of rings)for(let i=0,j=p.length-1;i<p.length;j=i++){const b=p[i][1],v=p[j][1];if((b>z)!==(v>z)&&x<(p[j][0]-p[i][0])*(z-b)/(v-b)+p[i][0])yes=!yes}
 return yes;
}
/** The ground at a place without a road. */
export function soilAt(x,z){
 const cell=cells.get(key(Math.floor(x/SIZE),Math.floor(z/SIZE)));
 if(cell)for(const item of cell)if(covers(item,x,z))return item.type;
 return 2;
}
/** The ground that is painted over the roads too, or -1. */
export function overAt(x,z){
 const cell=cells.get(key(Math.floor(x/SIZE),Math.floor(z/SIZE)));
 if(cell)for(const item of cell){if(item.order<OVER*1e6)break;if(covers(item,x,z))return item.type}
 return -1;
}
