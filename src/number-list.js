// The corners of a shape while it is being put together. A plain list that grows leaves its old copies behind, and a
// phone closes the page before they are cleared away. Here the numbers lie in pieces of one size, and the pieces of a
// finished shape serve the next one. After its last shape a module lets them go with `release`.
import {BufferAttribute} from 'three';

const SIZE=6144; // divides by 2 and 3: the numbers of one corner lie in the same piece
const spare=new Map();
class Numbers{
 constructor(kind){this.kind=kind;this.pieces=[];this.last=null;this.used=SIZE;if(!spare.has(kind))spare.set(kind,[])}
 get length(){return (this.pieces.length-1)*SIZE+this.used}
 more(){this.pieces.push(this.last=spare.get(this.kind).pop()||new this.kind(SIZE));this.used=0}
 one(a){if(this.used===SIZE)this.more();this.last[this.used++]=a}
 /** Any count of numbers. The next two are quicker, but a list holds only twos or only threes then. */
 push(){for(let i=0;i<arguments.length;i++){if(this.used===SIZE)this.more();this.last[this.used++]=arguments[i]}}
 two(a,b){
  if(this.used===SIZE)this.more();
  const l=this.last,i=this.used;l[i]=a;l[i+1]=b;this.used=i+2;
 }
 three(a,b,c){
  if(this.used===SIZE)this.more();
  const l=this.last,i=this.used;l[i]=a;l[i+1]=b;l[i+2]=c;this.used=i+3;
 }
 /** Zeros up to this length. */
 fill(length){
  while(this.length<length){
   if(this.used===SIZE)this.more();
   const to=Math.min(SIZE,this.used+length-this.length);this.last.fill(0,this.used,to);this.used=to;
  }
 }
 at(i){return this.pieces[Math.floor(i/SIZE)][i%SIZE]}
 set(i,v){this.pieces[Math.floor(i/SIZE)][i%SIZE]=v}
 /** All numbers in one array of exactly their length. The list is empty after that. */
 take(kind=this.kind===Float64Array?Float32Array:this.kind){
  const all=new kind(this.length),pieces=this.pieces;
  for(let i=0;i<pieces.length;i++)all.set(i<pieces.length-1?pieces[i]:pieces[i].subarray(0,this.used),i*SIZE);
  this.empty();
  return all;
 }
 /** Writes every three numbers that are not all zero over those in `array`, and empties the list. */
 over(array){
  for(let k=0,at=0;k<this.pieces.length;k++,at+=SIZE){
   const l=this.pieces[k],n=k<this.pieces.length-1?SIZE:this.used;
   for(let i=0;i<n;i+=3)if(l[i]||l[i+1]||l[i+2]){array[at+i]=l[i];array[at+i+1]=l[i+1];array[at+i+2]=l[i+2]}
  }
  this.empty();
 }
 empty(){spare.get(this.kind).push(...this.pieces);this.pieces=[];this.last=null;this.used=SIZE}
 /** The same as an attribute of a shape. */
 attribute(size,normalized=false){return new BufferAttribute(this.take(),size,normalized)}
}
/** The graphics card takes Float32Array. A list whose numbers are worked with again before that needs Float64Array. */
export const numbers=(kind=Float32Array)=>new Numbers(kind);
export function release(){for(const list of spare.values())list.length=0}

const wide=corners=>corners>65535?Uint32Array:Uint16Array; // the same choice as setIndex() of three.js makes
/** The index of a list as three.js would make it from a plain one. */
export function indexOf(list){
 let most=0;
 for(let k=0;k<list.pieces.length;k++){
  const l=list.pieces[k],n=k<list.pieces.length-1?SIZE:list.used;
  for(let i=0;i<n;i++)if(l[i]>most)most=l[i];
 }
 return new BufferAttribute(list.take(wide(most+1)),1);
}
/** The index of a shape made of four-cornered faces only: 0 1 2, 0 2 3 and so on. */
export function quadIndex(corners){
 const index=new (wide(corners))(corners/4*6);
 for(let i=0,k=0;i<corners;i+=4,k+=6){index[k]=i;index[k+1]=i+1;index[k+2]=i+2;index[k+3]=i;index[k+4]=i+2;index[k+5]=i+3}
 return new BufferAttribute(index,1);
}
