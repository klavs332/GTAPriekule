// Collisions between real players. Every page moves only its own car: here it is hit by the others, on their pages they are
// hit by it, each time with half of the same blow. The others come over net.js, posed for now by predict(), and what they
// were given shows in their poses only a few tenths of a second later. Metres, seconds and radians.
import {overlap,trade,massOf,world,setWorld} from './contact.js';
import {blocked} from './town.js';
import {report} from './impacts.js';
const NEAR=8,JUMP=4,MINE=2; // m: who is looked at, and what is no driving: his way beyond his speed between two frames, mine in one step
const STILL=3,CRAWL=.5; // s of standing at less than this speed, and nobody has to hit him any more
const HOLD=.36,FADE=.2,BIN=.05; // s: until his answer is seen here at the latest, how long the rest of it fades, blows closer than this are one
const PART=2.5; // m/s at most by which two cars inside each other are pushed apart
const free=(c,x,z)=>[-1.12,0,1.12].every(d=>!blocked(x+d*Math.sin(c.dir),z-d*Math.cos(c.dir),.88));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),still=c=>Math.abs(c.speed)<CRAWL;

/** `quiet`: no splinters and no sound, for a car that is not the player's. `now` tells the milliseconds of the picture being made, for which net.others() poses the cars (the time of requestAnimationFrame). */
export function contacts({now=()=>performance.now(),quiet=false,street=false,damage=!street}={}){
 const cars=new Map(),box={x:0,z:0,dir:0,speed:0,slip:0,turn:0,kind:''};
 let T=0,seen=null,lag=null,round=0,mine=null,rest=0;
 function reset(){cars.clear();T=0;seen=lag=mine=null;rest=0}
 /** Steps of .01 s do not fit into a frame: `lag` is how far the clock of the steps is behind that of the pictures when they do. */
 function clock(){
  const n=now()/1000;if(seen!==null&&n-seen<.0025)return;
  if(seen!==null){const d=seen-T;lag=lag===null||Math.abs(d-lag)>.03?d:Math.min(lag+.0002,d)}
  seen=n;
 }
 /** A new pose of `o`. What he took of my blows since the last one is no longer owed to him. */
 function sample(s,o){
  const [vx,vz]=world(o),gap=Math.max(.004,seen-s.at),ux=vx-s.vx,uz=vz-s.vz;
  if(Math.hypot(o.x-s.x,o.z-s.z)>JUMP+Math.hypot(vx,vz)*gap*1.5){s.solid=false;s.blows.length=0;s.turn=0}
  else{
   s.turn+=(Math.max(-3,Math.min(3,wrap(o.dir-s.dir)/gap))-s.turn)*Math.min(1,gap*12);
   const all=s.ox*s.ox+s.oz*s.oz,k=all>1e-9?Math.max(0,Math.min(1,(ux*s.ox+uz*s.oz)/all)):0;
   for(const b of s.blows){
    b.x*=1-k;b.z*=1-k;b.r*=1-k;b.ax*=1-k;b.az*=1-k;
   }
  }
  s.x=o.x;s.z=o.z;s.dir=o.dir;s.speed=o.speed;s.slip=o.slip||0;s.vx=vx;s.vz=vz;s.at=seen;
 }
 /** Where he is at this step, as a body of his own: the entry of the list is also drawn and stays as it is. */
 function place(s,kind,dt){
  const age=lag===null?0:Math.max(-.3,Math.min(.1,T+lag-s.at));
  let x=0,z=0,r=0,ax=0,az=0,most=0;
  for(let i=s.blows.length;i--;){
   const b=s.blows[i],f=Math.min(1,1-(T-b.t-HOLD)/FADE);if(f<=0){s.blows.splice(i,1);continue}
   b.ax+=b.x*dt;b.az+=b.z*dt;x+=b.x*f;z+=b.z*f;r+=b.r*f;ax+=b.ax*f;az+=b.az*f;
  }
  s.ox=x;s.oz=z;
  box.kind=kind;box.dir=s.dir+s.turn*age;box.x=s.x+s.vx*age+ax;box.z=s.z+s.vz*age+az;box.turn=s.turn+r;box.speed=0;box.slip=0;
  setWorld(box,s.vx+x,s.vz+z);
 }
 function owe(s,x,z,r){
  let b=s.blows.at(-1);if(!b||T-b.t>BIN)s.blows.push(b={x:0,z:0,r:0,ax:0,az:0,t:T});
  b.x+=x;b.z+=z;b.r+=r;
 }
 function step(dt,player,list){
  T+=dt;round++;clock();let hit=0;
  if(!Number.isFinite(player.x+player.z+player.dir+player.speed+(player.slip||0)))return 0;
  const jumped=!mine||Math.hypot(player.x-mine.x,player.z-mine.z)>MINE;
  // On their pages I am air as well once I have stood for a while.
  rest=still(player)?rest+dt:0;
  for(const o of list){
   if(!Number.isFinite(o.x+o.z+o.dir+o.speed+(o.slip||0)))continue;
   let s=cars.get(o.id);
   if(!s||s.round!==round-1){const [vx,vz]=world(o);cars.set(o.id,s={x:o.x,z:o.z,dir:o.dir,speed:o.speed,slip:o.slip||0,vx,vz,at:seen,turn:0,rest:0,solid:false,blows:[],ox:0,oz:0})}
   else if(o.x!==s.x||o.z!==s.z||o.dir!==s.dir||o.speed!==s.speed)sample(s,o);
   s.round=round;s.rest=still(o)?s.rest+dt:0;
   // Whoever has just been put back on the course is air on every page, and solid again only once he is clear.
   const air=!!(player.spared||o.spared);
   const ghost=air||(!street&&(rest>STILL||s.rest>STILL));
   if(jumped||ghost)s.solid=false;
   if(Math.abs(o.x-player.x)>NEAR||Math.abs(o.z-player.z)>NEAR){s.blows.length=0;s.solid=!ghost;continue}
   // A predicted push can carry the box right through a parked car while its driver
   // holds the brakes. Limit the gap until the other page confirms movement.
   if(street&&s.solid&&still(o)&&s.blows.length){
    const touch=overlap(player,o);
    if(touch&&touch.over>.18){
     const {nx,nz}=touch,[vx,vz]=world(player),into=(vx-s.vx)*nx+(vz-s.vz)*nz;
     if(into>0)setWorld(player,vx-into*nx,vz-into*nz);
     const d=Math.min(touch.over-.18,.35),x=player.x-d*nx,z=player.z-d*nz;
     if(free(player,x,z)){player.x=x;player.z=z}
    }
   }
   place(s,o.kind,dt);
   const c=overlap(player,box);
   if(!c){if(!ghost)s.solid=true;continue}
   if(player.spared)player.spared.touch=true;
   if(!s.solid)continue;
   // Only my own part of the way out, and gently: he makes his on his page. Never into a wall.
   const ma=massOf(player),mb=massOf(box),far=Math.min(PART*dt,c.over*mb/(ma+mb)*.2),x=player.x-c.nx*far,z=player.z-c.nz*far;
   if(free(player,x,z)){player.x=x;player.z=z}
   const [vx,vz]=world(box),r=box.turn,way=player.dir+(player.slip||0)+(player.speed<0?Math.PI:0),blow=trade(player,box,c,damage);
   if(!blow)continue;
   const [ux,uz]=world(box);owe(s,ux-vx,uz-vz,box.turn-r);hit=Math.max(hit,blow);
   if(blow>1.8&&!quiet)report({kind:'car',x:c.x,z:c.z,dx:Math.sin(way),dz:-Math.cos(way),speed:blow});
  }
  if(cars.size>list.length)for(const [id,s] of cars)if(s.round!==round)cars.delete(id);
  mine??={x:0,z:0};mine.x=player.x;mine.z=player.z;
  return hit;
 }
 return {step,reset};
}
