// Shapes for far away: corners within one cell of a grid become one, and what is left without a surface goes.
import * as T from 'three';

const AT_ONCE=1200; // corners in a step
/** Keeps only triangles between three different corners, each once. `of` tells the new corner of each old one. */
function faces(g,of,n,out){
 const ix=g.index,all=(ix||g.attributes.position).count,seen=new Set();
 for(let i=0;i<all;i+=3){
  const a=of[ix?ix.getX(i):i],b=of[ix?ix.getX(i+1):i+1],c=of[ix?ix.getX(i+2):i+2];if(a===b||b===c||a===c)continue;
  const low=Math.min(a,b,c),high=Math.max(a,b,c),key=(low*n+a+b+c-low-high)*n+high;
  if(!seen.has(key)){seen.add(key);out.push(a,b,c)}
 }
}
const cellOf=(x,y,z,cell)=>((Math.round(x/cell)+512)*1024+Math.round(y/cell)+512)*1024+Math.round(z/cell)+512;
const byte=v=>v>=1?255:v<=0?0:Math.round(v*255);

/**
 * One geometry of [[geometry,matrix,colour,tinted,out]] on a grid of `cell` metres, in steps. `tinted`: its corners have colours of
 * their own. `out` metres outwards: panes, so that nothing from inside shows through them.
 */
export function*coarse(parts,cell){
 const pos=[],nor=[],rgb=[],index=[],p=new T.Vector3(),n=new T.Vector3(),turn=new T.Matrix3();
 for(const [g,matrix,colour,tinted,out=0] of parts){
  const {position,normal,color}=g.attributes,cells=new Map(),of=new Uint32Array(position.count),face=new Uint8Array(position.count),sums=[];turn.getNormalMatrix(matrix);
  for(let i=0;i<position.count;i++){
   if(i%AT_ONCE===0&&i)yield;
   p.fromBufferAttribute(position,i).applyMatrix4(matrix);n.fromBufferAttribute(normal,i).applyMatrix3(turn).normalize();
   const key=cellOf(p.x,p.y,p.z,cell);let c=cells.get(key);if(c===undefined){cells.set(key,c=cells.size);sums.push([0,0,0,0,0,0,0])}
   const s=sums[of[i]=c],own=tinted&&color;s[0]+=p.x+n.x*out;s[1]+=p.y+n.y*out;s[2]+=p.z+n.z*out;s[3]+=own?color.getX(i):1;s[4]+=own?color.getY(i):1;s[5]+=own?color.getZ(i):1;s[6]++;
   // Which way it looks, one of six. Both sides of a thin sheet are in one cell, and a normal between them would be none.
   const x=Math.abs(n.x),y=Math.abs(n.y),z=Math.abs(n.z);face[i]=x>y&&x>z?n.x>0?0:1:y>z?n.y>0?2:3:n.z>0?4:5;
  }
  yield;
  // Triangles between three different cells, each once from every side. A corner is a cell and a way to look.
  const ix=g.index,all=(ix||position).count,seen=new Set(),corners=new Map(),way=[],size=sums.length;
  const corner=(v,side)=>{const key=of[v]*6+side;let c=corners.get(key);if(c===undefined){corners.set(key,c=pos.length/3);const s=sums[of[v]],k=s[6];pos.push(s[0]/k,s[1]/k,s[2]/k);rgb.push(byte(colour.r*s[3]/k),byte(colour.g*s[4]/k),byte(colour.b*s[5]/k),255);way.push([0,0,0])}
   n.fromBufferAttribute(normal,v).applyMatrix3(turn).normalize();const w=way[c-first];w[0]+=n.x;w[1]+=n.y;w[2]+=n.z;return c};
  const first=pos.length/3;
  for(let i=0;i<all;i+=3){
   if(i%(AT_ONCE*3)===0&&i)yield;
   const u=ix?ix.getX(i):i,v=ix?ix.getX(i+1):i+1,w=ix?ix.getX(i+2):i+2,a=of[u],b=of[v],c=of[w];if(a===b||b===c||a===c)continue;
   const low=Math.min(a,b,c),high=Math.max(a,b,c),key=((low*size+a+b+c-low-high)*size+high)*6+face[u];if(seen.has(key))continue;
   seen.add(key);index.push(corner(u,face[u]),corner(v,face[v]),corner(w,face[w]));
  }
  for(const w of way){const l=Math.hypot(...w)||1;for(const q of w)nor.push(Math.round(q/l*32767));nor.push(0)}
  yield;
 }
 const made=new T.BufferGeometry();made.setIndex(index);
 made.setAttribute('position',new T.Float32BufferAttribute(pos,3));made.setAttribute('normal',new T.Int16BufferAttribute(nor,4,true));made.setAttribute('color',new T.Uint8BufferAttribute(rgb,4,true));
 return made;
}
/** The same for a parked car, whose corners say what they are made of (`surface`, see parked-body.js) and only meet their like. */
export function coarser(g,cell){
 const {position:p,surface,color}=g.attributes,cells=new Map(),keep=[],of=new Uint32Array(p.count),index=[];
 for(let i=0;i<p.count;i++){
  const key=cellOf(p.getX(i),p.getY(i),p.getZ(i),cell)+' '+surface.getX(i)+' '+color.getX(i).toFixed(2);
  if(!cells.has(key)){cells.set(key,keep.length);keep.push(i)}of[i]=cells.get(key);
 }
 faces(g,of,keep.length,index);
 const used=[...new Set(index)],to=new Map(used.map((v,i)=>[v,i])),made=new T.BufferGeometry();made.setIndex(index.map(v=>to.get(v)));
 for(const [name,a] of Object.entries(g.attributes)){
  const n=a.itemSize,list=new a.array.constructor(used.length*n);
  used.forEach((v,i)=>{for(let k=0;k<n;k++)list[i*n+k]=a.array[keep[v]*n+k]});made.setAttribute(name,new T.BufferAttribute(list,n,a.normalized));
 }
 return made;
}
