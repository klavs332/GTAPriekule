// Impact simulation in metres, seconds and radians. Street furniture is
// indexed once. Only objects still moving need a pose update, once per drawn frame.
import {H,clamp} from './height.js';
import {dimensions} from './vehicle-dimensions.js';
import {against,massOf,pointSpeed,world} from './contact.js';
import {put} from './cell-list.js';
const cells=new Map(),moving=new Set(),stale=new Set(),damaged=new Set(),events=[];
const cell=x=>Math.floor(x/14),key=(i,j)=>i*1000+j;
const materials={
 // minimum break speed (m/s), speed retained after yielding, travel, restitution
 sign:[1.65,.91,1.05,.29],lamp:[5.6,.68,.42,.18],rail:[4.6,.70,.65,.19],
 fence:[1.95,.87,.84,.27],hedge:[.95,.94,.33,.13],tree:[3.1,.69,.14,.12]
};
// How much of the blow turns the car, and how hard it is for the bodywork. A sign gives way before it turns anything.
const bite={sign:[.2,.8],lamp:[.8,1.1],rail:[.8,1],fence:[.45,.8],hedge:[.15,0],tree:[1,1.2]};
/** Something for the splinters and the sound that does not fall over: 'car' or 'wall'. */
export function report(e){if(events.length<40)events.push(e)}
export const obstacles=[];
/** Pils tornītis. It falls in a way of its own: tower-fall.js gives it `start`, `step(dt)`, which tells when all lies still,
 *  `stir()`, whether a car moved the rubble, and `pose()`, which puts it back. */
export const tower={kind:'tower',down:false};
export const FELLS=8; // m/s square into its wall, some 30 km/h
export function topple(x,z,dx,dz,speed){
 if(tower.down||speed<FELLS)return false;
 tower.down=true;damaged.add(tower);moving.add(tower);tower.start?.(x,z,dx,dz,speed);
 report({kind:'tower',x,z,dx,dz,speed});return true;
}
export function addObstacle(o){
 if(!materials[o.kind])throw new Error('Unknown object '+o.kind);
 o.x2??=o.x;o.z2??=o.z;
 o.vx=o.x2-o.x;o.vz=o.z2-o.z;
 o.inv=1/Math.max(.0001,o.vx*o.vx+o.vz*o.vz);
 o.radius??=.08;o.height??=1;
 o.down=false;
 if(!Number.isFinite(o.x+o.z+o.x2+o.z2+o.height+o.radius))throw new Error('Invalid obstacle '+o.kind);
 return enter(o);
}
function enter(o){
 const pad=o.radius+3.2;
 for(let i=cell(Math.min(o.x,o.x2)-pad);i<=cell(Math.max(o.x,o.x2)+pad);i++)
  for(let j=cell(Math.min(o.z,o.z2)-pad);j<=cell(Math.max(o.z,o.z2)+pad);j++)put(cells,key(i,j),o);
 obstacles.push(o);return o;
}
/** An obstacle for every [x,z,height]. There are 113 thousand trees and the browser looks at every number of every object each time
 *  it cleans up its memory. So their places lie together in one array, and what follows from them is worked out when somebody asks. */
export function plant(trees){
 const at=new Float64Array(trees.length*3);
 class Trunk{
  constructor(n){this.n=n;this.down=false;this.tree=null;this.pose=null}
  get x(){return at[this.n]}
  get z(){return at[this.n+1]}
  get height(){return at[this.n+2]}
  get x2(){return at[this.n]}
  get z2(){return at[this.n+1]}
  get radius(){return clamp(at[this.n+2]*.0135,.069,.48)}
 }
 Object.assign(Trunk.prototype,{kind:'tree',vx:0,vz:0,inv:1e4});
 return trees.map((t,i)=>{
  if(!Number.isFinite(t[0]+t[1]+t[2]))throw new Error('Invalid obstacle tree');
  at[i*3]=t[0];at[i*3+1]=t[1];at[i*3+2]=t[2];return enter(new Trunk(i*3));
 });
}
function foot(o,x,z){return clamp(((x-o.x)*o.vx+(z-o.z)*o.vz)*o.inv,0,1)}
export function occupied(x,z,r,camera=false){
 const list=cells.get(key(cell(x),cell(z)));
 if(list)for(const o of list){
   if(o.down||(camera&&o.kind!=='tree'))continue;
   const t=foot(o,x,z);
   if((x-o.x-t*o.vx)**2+(z-o.z-t*o.vz)**2<(o.radius+r)**2)return true;
 }
 return false;
}
export function breakSpeed(o){
 // A mature trunk absorbs considerably more energy than a sapling.
 return o.kind==='tree'?clamp(2.15+.365*o.height,3.4,15.2):materials[o.kind][0];
}
function release(o,dx,dz,speed,x,z){
 const tree=o.kind==='tree',size=Math.max(.6,o.height);
 o.down=true;o.dx=dx;o.dz=dz;o.angle=0;o.time=0;o.bounced=false;
 o.omega=clamp(speed/(size*.83),.35,7.3);
 const [,,travel]=materials[o.kind];
 // A light sign tears out of the ground, carrying most of the initial
 // bumper speed. Abrupt deceleration follows when the pole hits the road.
 o.duration=o.kind==='sign'?.68:.54;
 o.travel=o.kind==='sign'?speed*.34:travel*clamp((speed-1)*.105,.14,3.8);
 o.jump=tree?0:clamp(.015*speed,0,.33);
 const px=o.x+o.vx*.5,pz=o.z+o.vz*.5;
 const hill=Math.atan2(H(px+dx*size,pz+dz*size)-H(px,pz),size);
 o.limit=clamp(Math.PI/2-hill-(tree?.105:.045),1.08,1.79);
 damaged.add(o);moving.add(o);
 if(events.length<40)events.push({kind:o.kind,x,z,dx,dz,speed});
}
/** Which side of the car a post touches, as a direction out of the car. The bumper and the sides are flat, only the corners round. */
function face(rx,rz,ux,uz,offsets,radius){
 const long=rx*ux+rz*uz,side=rz*ux-rx*uz,end=long>0?offsets[0]:offsets.at(-1),past=(long-end)*Math.sign(end);
 if(past<=0){const s=Math.sign(side)||1;return [-uz*s,ux*s]}
 const across=Math.sign(side)*Math.max(0,Math.abs(side)-.8*radius)/(.2*radius),l=Math.hypot(past,across*radius);
 const a=past/l*Math.sign(end),b=across*radius/l;return [ux*a-uz*b,uz*a+ux*b];
}
// Test three overlapping bumper/cabin discs on each simulation substep.
// Maximum travel per substep at the speed limiter is 39 cm.
// Returns how hard it was, negative when the obstacle stands and the car may not go on.
export function strike(car,x,z){
 const list=cells.get(key(cell(x),cell(z)));
 if(!list||Math.abs(car.speed)<.00001)return 0;
 const size=dimensions[car.kind],offsets=size?.offsets??[1.23,0,-1.23];
 const ux=Math.sin(car.dir),uz=-Math.cos(car.dir),heavy=Math.sqrt(1500/massOf(car));
 let peak=0;
 for(const o of list){
   if(o.down||car.air?.y>o.height)continue; // or it flies over
   const radius=(size?.half??.89)+o.radius,reach=(size?Math.max(size.front,size.rear):2.2)+o.radius;
   if(Math.abs(x-o.x)>reach+Math.abs(o.vx)||Math.abs(z-o.z)>reach+Math.abs(o.vz))continue;
   for(let j=0;j<offsets.length;j++){
     const off=offsets[car.speed>0?j:offsets.length-1-j];
     const cx=x+off*ux,cz=z+off*uz,t=foot(o,cx,cz);
     const px=o.x+o.vx*t,pz=o.z+o.vz*t,nx=px-cx,nz=pz-cz;
     const d2=nx*nx+nz*nz;
     if(d2>=radius*radius)continue;
     const rx=px-x,rz=pz-z,[ax,az]=o.vx*o.vx+o.vz*o.vz>.4&&t>0&&t<1?[nx/Math.sqrt(d2),nz/Math.sqrt(d2)]:face(rx,rz,ux,uz,offsets,radius);
     const [sx,sz]=pointSpeed(car,rx,rz),normal=sx*ax+sz*az,v=Math.abs(car.speed);
     if(normal<=.001*v)continue; // reversing away or brushing past
     // A heavy van fells what stops a small car.
     const threshold=breakSpeed(o)*heavy,[twist,soft]=bite[o.kind];
     if(normal<threshold){
       against(car,rx,rz,-ax,-az,{twist,soft});
       if(car.blows&&normal>2.5)report({kind:o.kind,x:px,z:pz,dx:ax,dz:az,speed:normal*.5});
       return -Math.max(normal,.01);
     }
     const [vx,vz]=world(car),total=Math.max(.0001,Math.hypot(vx,vz));
     let fx=.68*vx/total+.32*ax,fz=.68*vz/total+.32*az;
     const norm=Math.max(.0001,Math.hypot(fx,fz));fx/=norm;fz/=norm;
     release(o,fx,fz,normal,px,pz);
     const retained=o.kind==='tree'?clamp(.92-o.height*.019,.33,.85):materials[o.kind][1];
     against(car,rx,rz,-ax,-az,{twist,soft,rub:.15,left:n=>Math.sqrt(Math.max(0,n*n-threshold*threshold))*retained});
     peak=Math.max(peak,Math.max(1.7,(v-Math.abs(car.speed))*1.18+normal*.26));
     break;
   }
 }
 return peak;
}
/** The nearest place where the car no longer cuts into what stands. */
export function partFrom(car,x,z,dir){
 const size=dimensions[car.kind],offsets=size?.offsets??[1.23,0,-1.23],ux=Math.sin(dir),uz=-Math.cos(dir);
 for(let n=0;n<4;n++){
  let deep=0,ox=0,oz=0;
  for(const o of cells.get(key(cell(x),cell(z)))||[])if(!o.down)for(const off of offsets){
   const cx=x+off*ux,cz=z+off*uz,t=foot(o,cx,cz),nx=cx-o.x-o.vx*t,nz=cz-o.z-o.vz*t,d=Math.hypot(nx,nz)||1e-6,over=(size?.half??.89)+o.radius-d;
   if(over>deep){deep=over;ox=nx/d;oz=nz/d}
  }
  if(!deep)return [x,z];
  x+=ox*(deep+.002);z+=oz*(deep+.002);
 }
 return null;
}
export function advanceImpacts(dt){
 if(tower.down&&!moving.has(tower)&&tower.stir?.())moving.add(tower);
 for(const o of moving){
   if(o===tower){if(!o.step||o.step(dt))moving.delete(o);continue}
   let settled=false;
   for(let time=dt;time>1e-7;time-=1/100){
     const t=Math.min(time,.01);
     o.time+=t;
     // Uniform rod about a hinge, gravity accelerates it after initial impact.
     o.omega+=t*(14.715/Math.max(.92,o.height)*Math.sin(o.angle)-.31*o.omega);
     o.angle+=o.omega*t;
     if(o.angle>=o.limit){
       o.angle=o.limit;
       if(o.bounced||o.omega<.63){settled=true;break}
       o.bounced=true;o.omega*=-materials[o.kind][3];
     }
   }
   stale.add(o);
   if(settled)moving.delete(o);
 }
}
/** Puts everything that has moved where it now is. For each drawn frame, not for each step: a sign can have thousands
 *  of corners, all of which look for the ground, and a slow phone that takes several steps a frame would never catch up. */
export function showImpacts(){
 for(const o of stale){
   const t=moving.has(o)?clamp(o.time/o.duration,0,1):1;
   o.pose?.(o.angle,o.dx,o.dz,o.travel*(2*t-t*t),o.jump*4*t*(1-t));
 }
 stale.clear();
}
export function takeHits(){return events.splice(0)}
/** One crash of two cars, or into a wall, touches for several steps: only the first, or a clearly harder one, throws splinters. */
export function onlyFresh(){
 const last={};
 return (hits,now)=>hits.filter(h=>{
  if(h.kind!=='car'&&h.kind!=='wall')return true;
  const was=last[h.kind];
  if(was&&now-was.now<300&&h.speed<was.speed*1.3)return false;
  last[h.kind]={now,speed:h.speed};return true;
 });
}
export function restoreObjects(){
 const count=damaged.size;
 for(const o of damaged){
   o.down=false;o.angle=0;o.pose?.(0,0,0,0,0);
 }
 moving.clear();stale.clear();damaged.clear();events.length=0;return count;
}
export const damageCount=()=>damaged.size;
/** How many trees lie felled; street furniture does not count. */
export function treesDown(){let n=0;for(const o of damaged)if(o.kind==='tree')n++;return n}
export const inMotion=()=>moving.size>0;
