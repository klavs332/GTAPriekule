// The staircases of the blocks of flats on Liepājas iela and the slabs that lead from them to the drive.
import {blocks} from './flats.js';
import {town} from './town.js';
import {yardAt} from './liepajas-map.js';

const wings={627441577:[[-24.7,1.45,57.56,12.58,3],[26.85,-1.55,50.9,13.13,3]],627441578:[[-21.39,-6.2,15.95,18.55,1],[11.29,3.3,50.54,11.12,3]]}; // as in flats.js
export const isYardBlock=id=>[627441583,627441582,627441579,627441576,627441577,627441584,627441578,627441588,627441587,627441586].includes(id);
let doors=null,walks=null;
/** {b, side: 1 or -1 across the house, list: [[x,z,out x,out z], …]} for every house, in its own axes. */
export function yardDoors(){
 if(doors)return doors;
 doors=[];
 for(const [id,[,,stairs,side]] of blocks){
  const b=isYardBlock(id)&&town.buildings.find(b=>b.i===id);if(!b)continue;
  const c=Math.cos(b.a),s=Math.sin(b.a),list=[];
  for(const [u,v,l,w,n] of wings[id]||[[0,0,b.l,b.w,stairs]])for(let i=0;i<n;i++){
   const e=u-l/2+l/n*(i+.5),f=v+side*w/2;list.push([b.x+e*c-f*s,b.z+e*s+f*c,-side*s,side*c]);
  }
  doors.push({b,side,list});
 }
 return doors;
}
/** Metres straight ahead to the first hard ground, or 0. */
const ahead=(x,z,u,v,far=15)=>{for(let d=.6;d<far;d+=.3)if((yardAt(x+u*d,z+v*d)?.type??2)<2)return d;return 0};
/** {p,w}: from each door straight to the drive, or along the wall where the drive is on the other side. */
export function yardWalks(){
 if(walks)return walks;
 walks=[];
 for(const {b,list} of yardDoors()){
  const lost=[];
  for(const [x,z,u,v] of list){
   const d=ahead(x,z,u,v);
   if(!d){lost.push([x,z,u,v]);continue}
   walks.push({w:1.5,p:[[x-u*.2,z-v*.2],[x+u*(d+.25),z+v*(d+.25)]]});
  }
  if(!lost.length)continue;
  const [x,z,u,v]=lost[0],c=Math.cos(b.a),s=Math.sin(b.a),off=1.9,mid=(b.x-x)*c+(b.z-z)*s,at=t=>[x+u*off+c*(mid+t),z+v*off+s*(mid+t)];
  const ends=[-1,1].map(k=>[k,ahead(...at(k*(b.l/2)),c*k,s*k,22)]).filter(e=>e[1]);
  if(!ends.length)continue;
  walks.push({w:1.5,p:[at(ends[0][0]*(b.l/2+ends[0][1])),at(-ends[0][0]*(ends[1]?b.l/2+ends[1][1]:Math.max(...lost.map(q=>Math.abs((q[0]-b.x)*c+(q[1]-b.z)*s)))))]});
  for(const [x,z,u,v] of lost)walks.push({w:1.4,p:[[x-u*.2,z-v*.2],[x+u*off,z+v*off]]});
 }
 return walks;
}
