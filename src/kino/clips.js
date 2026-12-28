// Recorded movements of real people, built by tools/kino/kustibas.py from Microsoft Rocketbox (MIT). No state: the same second gives the same pose.
import * as T from 'three';
import {inflate,open} from './person.js';
let pending=null;
/** {name: clip}. A clip has `length` in seconds, `far`: metres it goes along +Z, and `at(t,out)`. */
export const clips=()=>pending??=read();
async function read(){
 const {bytes,at,info}=await open((await import('./clips.bin')).default),raw=await inflate(bytes.subarray(at)),{bones,fps}=info,wide=bones.length*3+3,all={};let k=0;
 for(const [name,n] of info.clips){
  const size=n*wide,a=new Int16Array(size);for(let j=0;j<wide;j++){let was=0;for(let i=0;i<n;i++){const o=j*n+i;was=(was+((raw[k+o]|raw[k+size+o]<<8)<<16>>16))<<16>>16;a[i*wide+j]=was}}k+=size*2;
  all[name]=clip(name,a,n,wide,bones,fps);
 }
 return all;
}
const A=new T.Quaternion(),B=new T.Quaternion(),SEAM=.7,ease=x=>x*x*(3-2*x);
const turn=(a,o,q)=>{const x=a[o]/32000,y=a[o+1]/32000,z=a[o+2]/32000;return q.set(x,y,z,Math.sqrt(Math.max(0,1-x*x-y*y-z*z)))};
function clip(name,a,n,wide,bones,fps){
 const length=(n-1)/fps,H=wide-3,hip=(i,j)=>a[i*wide+H+j]/8000,extra={},far=hip(n-1,2)>.5?hip(n-1,2):0;
 return {name,length,far,bones,
  /** The turns of the joints against their parents into `out` {bone: Quaternion}, and out.at: [x,y,z] of the hips. A walk goes on for ever when `loop`. */
  at(t,out={},loop=true){
   if(loop&&!far&&length>2*SEAM){ // the end flows into the beginning
    const round=length-SEAM;t-=Math.floor(t/round)*round;this.at(t,out,false);
    if(t<SEAM){const k=1-ease(t/SEAM);this.at(t+round,extra,false);for(const b of bones)out[b].slerp(extra[b],k);for(let j=0;j<3;j++)out.at[j]+=(extra.at[j]-out.at[j])*k}
    return out;
   }
   let rounds=0;if(loop){rounds=Math.floor(t/length);t-=rounds*length}else t=Math.min(length,Math.max(0,t));
   const f=t*fps,i=Math.min(n-2,Math.floor(f)),u=f-i;
   bones.forEach((b,j)=>{(out[b]??=new T.Quaternion()).copy(turn(a,i*wide+j*3,A).slerp(turn(a,(i+1)*wide+j*3,B),u))});
   const p=out.at??=[0,0,0];for(let j=0;j<3;j++)p[j]=hip(i,j)*(1-u)+hip(i+1,j)*u;p[2]+=rounds*far;return out;
  }};
}
