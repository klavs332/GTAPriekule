// Where the people of street-racers.js stand: the car beside the asphalt a little ahead of the start and its owner by it.
// Nothing is drawn here, see street-folk.js.
import {blocked,closest} from './town.js';
import {cornerAt} from './corners.js';
import {lotAt} from './places.js';
import {footing} from './life.js';
import {bump} from './rivals.js';
import {world,setWorld,sizeOf} from './contact.js';
import {specs} from './specs.js';
import {racerOf} from './street-racers.js';
export const SEEN=230; // metres from which he is there
const EDGE=.35; // metres between the asphalt and the side of his car
/** A whole car fits here beside the road. */
const parks=(x,z,dir,{front,rear,half})=>{
 for(let a=-rear;a<=front+.01;a+=(front+rear)/6){
  const u=x+Math.sin(dir)*a,v=z-Math.cos(dir)*a,q=closest(u,v);
  if(blocked(u,v,half+.12)||q.s&&q.d<q.s.r.w/2+half+EDGE-.1||cornerAt(u,v,half+.1)||lotAt(u,v,1.5))return false;
 }
 return true;
};
/** {car:{x,z,dir},man:{x,z}} beside this start of race-spots.js, on the right if there is room, or null. */
export function standAt(s,kind){
 const f=Math.sin(s.dir),g=-Math.cos(s.dir),size=sizeOf({kind}),at=(a,b)=>[s.x+f*a-g*b,s.z+g*a+f*b];
 for(const out of [0,.5,1.1,1.8,2.6])for(const along of [7,8,6,9,5,10.5,12])for(const side of [1,-1]){
  const b=s.wide/2+size.half+EDGE+out,[x,z]=at(along,side*b);
  if(!parks(x,z,s.dir,size))continue;
  // He waits behind his car, towards the start.
  for(const back of [1.1,1.6,2.2,.8])for(const aside of [0,.5,-.5,1,1.6]){
   const [u,v]=at(along-size.rear-back,side*(b+aside));if(footing(u,v,.3))return {car:{x,z,dir:s.dir},man:{x:u,z:v}};
  }
 }
 return null;
}
/**
 * The nearest of them, as long as the player only drives about. `spots` are those of race-spots.js.
 * `near` is {id,car,man} or null: `car` in the shape of net.others(), `man` {x,z,dir,look,hidden}.
 */
export function streetFolk(spots){
 const all=spots.filter(s=>racerOf(s.id)),stands=new Map();let now=null;
 function make(s){
  const r=racerOf(s.id);if(!stands.has(s.id))stands.set(s.id,standAt(s,r.kind));
  const at=stands.get(s.id);if(!at)return {id:s.id,car:null,man:null};
  return {id:s.id,car:{id:'iela-'+r.who,name:r.name+' · '+r.ps+' ZS',kind:r.kind,color:r.color,plate:r.plate,...at.car,speed:0,steer:0,slip:0,turn:0,braking:false,hand:false,spin:0,gas:0,spec:specs[r.kind]},
   man:{...at.man,dir:0,look:r.look,hidden:false}};
 }
 return {
  get near(){return now?.car?now:null},
  /** `free` is false while there is something else to do. Returns how hard the player has touched the car, in m/s. */
  step(dt,p,free){
   if(!free){now=null;return 0}
   let best=SEEN,spot=null;for(const s of all){const d=Math.hypot(s.x-p.x,s.z-p.z);if(d<best){best=d;spot=s}}
   if(now?.id!==spot?.id)now=spot&&make(spot);
   if(!now?.car)return 0;
   const c=now.car,m=now.man,dx=m.x-p.x,dz=m.z-p.z,hit=best<40?bump(p,c):0;
   m.dir=Math.atan2(-dx,dz);
   // Nobody is ever hit: he is out of the way as long as a car is where he stands.
   const inside=(o,r)=>{const s=sizeOf(o),u=m.x-o.x,v=m.z-o.z,a=u*Math.sin(o.dir)-v*Math.cos(o.dir),b=u*Math.cos(o.dir)+v*Math.sin(o.dir);return a>-s.rear-r&&a<s.front+r&&Math.abs(b)<s.half+r};
   m.hidden=inside(p,m.hidden?1.6:.7+Math.min(3,Math.abs(p.speed)*.25))||inside(c,.15);
   // Pushed, it slides to a stop and stays there until the player has been away.
   const v=Math.abs(c.speed);
   if(v>.02){
    const [vx,vz]=world(c),x=c.x+vx*dt,z=c.z+vz*dt;
    if([-1.12,0,1.12].every(o=>!blocked(x+o*Math.sin(c.dir),z-o*Math.cos(c.dir),.88))){c.x=x;c.z=z}else c.speed*=.2;
    c.dir+=c.turn*dt;setWorld(c,vx,vz);c.turn*=Math.exp(-2.2*dt);c.speed=Math.sign(c.speed)*Math.max(0,Math.abs(c.speed)-6.5*dt);
   }else c.speed=c.slip=c.turn=0;
   return hit;
  }};
}
