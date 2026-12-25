// What the player draws on the picture of a place: a point, a line or an outline, and what it says
// about the town. Points are [u,v], 0..1 of the picture from its top left corner. No DOM here.
import {inside} from './town.js';
export const MOST=6;
export const colors=[['#ff2f45','sarkana'],['#ffd21f','dzeltena'],['#19c8ff','zila'],['#ff5bd0','rozā'],['#7dff5a','zaļa'],['#ff8a1f','oranža']];
const reach=([a,b],[c,d],aspect=1)=>Math.hypot((c-a)*aspect,d-b);
export function bounds(points){
 const us=points.map(p=>p[0]),vs=points.map(p=>p[1]),x=Math.min(...us),y=Math.min(...vs);
 return {x,y,w:Math.max(...us)-x,h:Math.max(...vs)-y};
}
/** So many points at equal steps along a line. */
export function spread(points,count,aspect=1){
 const far=[0];for(let i=1;i<points.length;i++)far.push(far[i-1]+reach(points[i-1],points[i],aspect));
 const whole=far.at(-1);let i=1;
 if(!whole)return [points[0]];
 return Array.from({length:count},(_,n)=>{
  const d=whole*n/(count-1);while(i<points.length-1&&far[i]<d)i++;
  const t=(d-far[i-1])/(far[i]-far[i-1]||1),[a,b]=points[i-1],[c,e]=points[i];
  return [a+(c-a)*t,b+(e-b)*t];
 });
}
/** The outline around all points, for a patch that was scribbled over. */
function hull(points){
 const all=[...points].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),half=list=>{
  const out=[];
  for(const p of list){while(out.length>1&&(out.at(-1)[0]-out.at(-2)[0])*(p[1]-out.at(-2)[1])<=(out.at(-1)[1]-out.at(-2)[1])*(p[0]-out.at(-2)[0]))out.pop();out.push(p)}
  return out.slice(0,-1);
 };
 return [...half(all),...half(all.reverse())];
}
/** What a stroke of the pen is: {kind:'punkts'|'līnija'|'laukums', points, area?}. */
export function shape(points,aspect=1){
 const {x,y,w,h}=bounds(points),size=Math.hypot(w*aspect,h);
 if(size<.012)return {kind:'punkts',points:[[x+w/2,y+h/2]]};
 let long=0;const line=[points[0]];
 for(const p of points.slice(1)){long+=reach(line.at(-1),p,aspect);if(reach(line.at(-1),p,aspect)>.002||p===points.at(-1))line.push(p)}
 if(long>size*4.5)return {kind:'laukums',points:line,area:hull(line)};
 const full=Math.abs(line.reduce((s,[a,b],i)=>{const [c,d]=line[(i+1)%line.length];return s+a*d-c*b},0))/2;
 if(long>size*1.6&&reach(line[0],line.at(-1),aspect)<size*.35&&full*aspect>.004*long*long)return {kind:'laukums',points:line,area:line};
 return {kind:'līnija',points:line};
}
/** Which points of the picture tell about it: along its line and in it, the most telling first. */
export function probes({kind,points,area},aspect=1){
 if(kind==='punkts'){
  const [u,v]=points[0];
  return {path:[],within:[[u,v],...Array.from({length:8},(_,i)=>[u+Math.cos(i*Math.PI/4)*.012/aspect,v+Math.sin(i*Math.PI/4)*.012])]};
 }
 if(kind==='līnija'){
  const path=spread(points,13,aspect);
  return {path,within:[...path].sort((a,b)=>Math.abs(path.indexOf(a)-6)-Math.abs(path.indexOf(b)-6))};
 }
 const {x,y,w,h}=bounds(area),middle=[x+w/2,y+h/2],within=[];
 for(let i=0;i<7;i++)for(let j=0;j<7;j++){const p=[x+w*(i+.5)/7,y+h*(j+.5)/7];if(inside(...p,area))within.push(p)}
 if(!within.length)within.push(middle);
 return {path:spread([...area,area[0]],13,aspect).slice(0,-1),within:within.sort((a,b)=>reach(a,middle,aspect)-reach(b,middle,aspect))};
}
const ways=['Z','ZA','A','DA','D','DR','R','ZR'];
/** Which way a surface faces. */
export function facing(normal){
 if(!normal)return '';
 const [x,y,z]=normal;
 if(y>.9)return 'līdzena virsma';if(y<-.7)return 'apakšpuse';
 return (Math.abs(y)<.3?'stāva':'slīpa')+' virsma pret '+ways[(Math.round(Math.atan2(x,-z)/Math.PI*4)+8)%8];
}
/**
 * The drawing in the town. `look` is that of world.js, `view` its camera.
 * target: the middle of it; path: along its line; things: what is there and how much of it; size: metres across.
 */
export function measure(mark,look,view,aspect=1){
 // The points of a line are the same ones twice.
 const {path,within}=probes(mark,aspect),all=[...new Set([...within,...path])],found=look(all.map(p=>p.map(v=>Math.min(.9999,Math.max(0,v))))),hit=p=>found[all.indexOf(p)];
 const inner=within.map(hit),target=inner.find(Boolean)||null,groups=new Map();
 for(const h of inner){
  const key=h?h.what||'nav zināms':'debesis',g=groups.get(key);
  if(!g)groups.set(key,{what:key,count:1,first:h,stands:h?.at?[h.at]:[]});
  else{g.count++;if(h?.at&&g.stands.length<3&&!g.stands.some(p=>p.every((v,i)=>v===h.at[i])))g.stands.push(h.at)}
 }
 const things=[...groups.values()].sort((a,b)=>b.count-a.count).slice(0,5).map(({count,...g})=>({...g,share:count/inner.length}));
 let size=null;
 if(target&&view&&mark.kind!=='punkts'){
  const {w,h}=bounds(mark.points),flat=Math.cos(view.pitch),deep=(target.x-view.x)*Math.sin(view.dir)*flat+(target.y-view.y)*Math.sin(view.pitch)-(target.z-view.z)*Math.cos(view.dir)*flat;
  const tall=2*Math.tan(view.fov*Math.PI/360)*deep;size=[w*aspect*tall,h*tall];
 }
 return {target,things,size,path:path.map(hit)};
}
/** A square part of the picture around the mark, {x,y,w}, or null when the mark fills the picture anyway. */
export function closeup({points}){
 const {x,y,w,h}=bounds(points),wide=Math.max(.14,Math.max(w,h)*1.7),keep=c=>Math.min(1-wide,Math.max(0,c-wide/2));
 return wide>.7?null:{x:keep(x+w/2),y:keep(y+h/2),w:wide};
}
