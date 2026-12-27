import {validPosition} from './extent.js';
import {wrap} from './town.js';
// The player's best winning run of each race, driven again beside them. Only poses are
// kept: whole numbers, each the difference from the one before, so a run is some 15 kB.
export const STEP=.16,LIMIT=3000; // seconds between poses; 8 minutes at most
const SCALE=[10,10,100,10,1]; // x, z, heading, speed, metres left
export const ghostKey=(id,kind,snow)=>'spoks.'+id+'.'+kind+(snow?'.ziema':'');

export function pack({time,length,poses}){
 const last=[0,0,0,0,0],n=[];
 for(const p of poses)p.forEach((v,i)=>{const now=Math.round(v*SCALE[i]);n.push(now-last[i]);last[i]=now});
 return JSON.stringify({v:1,time:Math.round(time*100)/100,length:Math.round(length),n});
}
/** The stored run, or null when it is damaged or belongs to another course. */
export function unpack(text,length){
 let o;try{o=JSON.parse(text)}catch{return null}
 if(!o||o.v!==1||o.length!==Math.round(length)||!Number.isFinite(o.time)||!Array.isArray(o.n))return null;
 const count=o.n.length/5;
 if(!Number.isInteger(count)||count<2||count>LIMIT||!o.n.every(Number.isInteger)||Math.abs((count-1)*STEP-o.time)>1)return null;
 const last=[0,0,0,0,0],poses=[];
 for(let k=0;k<count;k++){
  const p=last.map((v,i)=>(last[i]=v+o.n[k*5+i])/SCALE[i]);
  if(!validPosition(p[0],p[1])||Math.abs(p[3])>120)return null;
  poses.push(p);
 }
 return {time:o.time,length,poses};
}

/** `read` and `save` work on short text keys and may fail without harm. */
export function ghosts({read,save}){
 const get=key=>{try{return read(key)}catch{return null}},put=(key,text)=>{try{save(key,text)}catch{}};
 let run=null,best=null,on=get('spoks')!=='no',reach=[];
 const load=(id,kind,snow,length)=>{const text=get(ghostKey(id,kind,snow));return text?unpack(text,length):null};
 return {
  get on(){return on},
  set on(value){on=!!value;put('spoks',on?'yes':'no')},
  has:(id,kind,snow,length)=>!!load(id,kind,snow,length),
  begin(id,kind,snow,length){
   run={key:ghostKey(id,kind,snow),kind,length,poses:[]};best=load(id,kind,snow,length);
   // Metres left never grow again here, or a turn back would make the gap ambiguous.
   let low=Infinity;reach=best?best.poses.map(p=>low=Math.min(low,p[4])):[];
  },
  stop(){run=best=null;reach=[]},
  /** After every step of a race that is on. */
  step(time,left,car){
   if(!run||run.poses.length>=LIMIT||time<run.poses.length*STEP-1e-6)return;
   run.poses.push([car.x,car.z,wrap(car.dir),car.speed,Math.max(0,left)]);
  },
  /** Keeps this run if it won and is the quickest, or, where points count, if it is `best` by them. Call before stop(). */
  finish(won,time,record=null){
   if(!run||!won||!(time>0)||run.poses.length<2||(record===null?best&&best.time<=time:!record))return false;
   const text=pack({...run,time});
   if(!unpack(text,run.length))return false; // too long, or poses are missing
   put(run.key,text);return true;
  },
  /** Seconds behind (+) or ahead (-) of the ghost at this point of the course, or null. */
  gap(time,left){
   if(!best||!on||left>=reach[0])return null;
   let a=0,b=reach.length-1;if(left<=reach[b])return time-best.time;
   while(b-a>1){const m=a+b>>1;if(reach[m]>left)a=m;else b=m}
   const d=reach[a]-reach[b];return time-(a+(d>0?(reach[a]-left)/d:1))*STEP;
  },
  /** The ghost as one of the cars of net.others(), or null. Out of the way when inside the player. */
  pose(time,player){
   if(!best||!on||!(time>0)||time>best.time+1)return null;
   const at=Math.min(time/STEP,best.poses.length-1),i=Math.min(Math.floor(at),best.poses.length-2),f=at-i,a=best.poses[i],b=best.poses[i+1];
   let p=a.map((v,k)=>v+(b[k]-v)*f);p[2]=a[2]+wrap(b[2]-a[2])*f;
   if(Math.hypot(b[0]-a[0],b[1]-a[1])>25)p=f<.5?a:b; // put back on the road
   if(Math.hypot(p[0]-player.x,p[1]-player.z)<2.4)return null;
   return {id:'spoks',ghost:true,name:'Tavs rekords',kind:run.kind,x:p[0],z:p[1],dir:p[2],speed:p[3],steer:0,slip:0,braking:b[3]<a[3]-.6,hand:false};
  }
 };
}
export const gapText=s=>(s<0?'−':'+')+Math.abs(s).toFixed(1).replace('.',',');
