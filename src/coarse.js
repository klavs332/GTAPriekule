// Shapes for far away: corners within one cell of a grid become one, and what is left without a surface goes.
import * as T from 'three';
import {light} from './device.js';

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

// Finished shapes: cars of a kind differ only in their colours. The oldest goes first.
const known=new Map(),KEPT=light?12:30;
/** What the shape depends on. A few corners of every part tell a dented or changed one from the others. */
function signature(parts,cell){
 let sum=cell;const add=v=>{sum=(sum*31+Math.round(v*1e4))%9007199254;};
 for(const [g,{elements:e},,tinted,out=0] of parts){
  const p=g.attributes.position,step=Math.max(1,Math.floor(p.count/24));add(p.count);add(g.index?.count||0);add(tinted?1:0);add(out);
  for(const v of e)add(v);
  for(let i=0;i<p.count;i+=step){add(p.getX(i));add(p.getY(i));add(p.getZ(i))}
 }
 return parts.length+' '+sum;
}
/** Colours of the corners of `made`: that of the part, times the corner's own. */
function geometryOf(made,parts){
 const n=made.pos.length/3,rgb=new Uint8Array(n*4),g=new T.BufferGeometry();
 made.ends.forEach((end,k)=>{const {r,g:green,b}=parts[k][2];for(let i=k?made.ends[k-1]:0;i<end;i++){rgb[i*4]=byte(r*made.tint[i*3]);rgb[i*4+1]=byte(green*made.tint[i*3+1]);rgb[i*4+2]=byte(b*made.tint[i*3+2]);rgb[i*4+3]=255}});
 g.setIndex(new T.BufferAttribute(made.index.slice(),1));g.setAttribute('position',new T.BufferAttribute(made.pos.slice(),3));g.setAttribute('normal',new T.BufferAttribute(made.nor.slice(),4,true));g.setAttribute('color',new T.BufferAttribute(rgb,4,true));
 return g;
}
/**
 * One geometry of [[geometry,matrix,colour,tinted,out]] on a grid of `cell` metres, in steps. `tinted`: its corners have colours of
 * their own. `out` metres outwards: panes, so that nothing from inside shows through them.
 */
export function*coarse(parts,cell){
 const key=signature(parts,cell),old=known.get(key);
 if(old){known.delete(key);known.set(key,old);return geometryOf(old,parts)}
 const pos=[],nor=[],tint=[],index=[],ends=[],turn=new T.Matrix3();
 for(const [g,matrix,,tinted,out=0] of parts){
  const {position,normal,color}=g.attributes,count=position.count,own=tinted&&color,e=matrix.elements,f=turn.getNormalMatrix(matrix).elements;
  const cells=new Map(),of=new Uint32Array(count),face=new Uint8Array(count),turned=new Float32Array(count*3),sums=[];
  for(let i=0;i<count;i++){
   if(i%AT_ONCE===0&&i)yield;
   const a=position.getX(i),b=position.getY(i),c=position.getZ(i),u=normal.getX(i),v=normal.getY(i),w=normal.getZ(i);
   const X=e[0]*a+e[4]*b+e[8]*c+e[12],Y=e[1]*a+e[5]*b+e[9]*c+e[13],Z=e[2]*a+e[6]*b+e[10]*c+e[14];
   let x=f[0]*u+f[3]*v+f[6]*w,y=f[1]*u+f[4]*v+f[7]*w,z=f[2]*u+f[5]*v+f[8]*w;const l=Math.sqrt(x*x+y*y+z*z)||1;x/=l;y/=l;z/=l;turned[i*3]=x;turned[i*3+1]=y;turned[i*3+2]=z;
   const at=cellOf(X,Y,Z,cell);let k=cells.get(at);if(k===undefined){cells.set(at,k=cells.size);sums.push(0,0,0,0,0,0,0)}
   of[i]=k;k*=7;sums[k]+=X+x*out;sums[k+1]+=Y+y*out;sums[k+2]+=Z+z*out;
   if(own){sums[k+3]+=color.getX(i);sums[k+4]+=color.getY(i);sums[k+5]+=color.getZ(i)}else{sums[k+3]++;sums[k+4]++;sums[k+5]++}sums[k+6]++;
   // Which way it looks, one of six. Both sides of a thin sheet are in one cell, and a normal between them would be none.
   const p=Math.abs(x),q=Math.abs(y),r=Math.abs(z);face[i]=p>q&&p>r?x>0?0:1:q>r?y>0?2:3:z>0?4:5;
  }
  yield;
  // Triangles between three different cells, each once from every side. A corner is a cell and a way to look.
  const ix=g.index?.array,all=ix?ix.length:count,seen=new Set(),size=cells.size,corners=new Int32Array(size*6).fill(-1),first=pos.length;
  const corner=v=>{
   const at=of[v]*6+face[v];let c=corners[at];
   if(c<0){c=corners[at]=pos.length/3;const k=of[v]*7,n=sums[k+6];pos.push(sums[k]/n,sums[k+1]/n,sums[k+2]/n);tint.push(sums[k+3]/n,sums[k+4]/n,sums[k+5]/n);nor.push(0,0,0)}
   nor[c*3]+=turned[v*3];nor[c*3+1]+=turned[v*3+1];nor[c*3+2]+=turned[v*3+2];return c;
  };
  for(let i=0;i<all;i+=3){
   if(i%(AT_ONCE*6)===0&&i)yield;
   const u=ix?ix[i]:i,v=ix?ix[i+1]:i+1,w=ix?ix[i+2]:i+2,a=of[u],b=of[v],c=of[w];if(a===b||b===c||a===c)continue;
   const low=Math.min(a,b,c),high=Math.max(a,b,c),at=((low*size+a+b+c-low-high)*size+high)*6+face[u];if(seen.has(at))continue;
   seen.add(at);index.push(corner(u),corner(v),corner(w));
  }
  ends.push(pos.length/3);if(pos.length!==first)yield;
 }
 const n=pos.length/3,flat=new Int16Array(n*4);
 for(let i=0;i<n;i++){const l=Math.hypot(nor[i*3],nor[i*3+1],nor[i*3+2])||1;for(let k=0;k<3;k++)flat[i*4+k]=Math.round(nor[i*3+k]/l*32767)}
 const made={pos:new Float32Array(pos),nor:flat,tint:new Float32Array(tint),index:n>65535?new Uint32Array(index):new Uint16Array(index),ends};
 known.set(key,made);if(known.size>KEPT)known.delete(known.keys().next().value);
 yield;return geometryOf(made,parts);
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
