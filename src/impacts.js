// Impact simulation in metres, seconds and radians. Street furniture is
// indexed once. Only objects still moving need a per-frame pose update.
import {H,clamp} from './height.js';
import {dimensions} from './vehicle-dimensions.js';
const cells=new Map(),moving=new Set(),damaged=new Set(),events=[];
const cell=x=>Math.floor(x/14),key=(i,j)=>i*1000+j;
const materials={
 // minimum break speed (m/s), speed retained after yielding, travel, restitution
 sign:[1.65,.91,1.05,.29],lamp:[5.6,.68,.42,.18],rail:[4.6,.70,.65,.19],
 fence:[1.95,.87,.84,.27],hedge:[.95,.94,.33,.13],tree:[3.1,.69,.14,.12]
};
export const obstacles=[];
export function addObstacle(o){
 if(!materials[o.kind])throw new Error('Unknown object '+o.kind);
 o.x2??=o.x;o.z2??=o.z;
 o.vx=o.x2-o.x;o.vz=o.z2-o.z;
 o.inv=1/Math.max(.0001,o.vx*o.vx+o.vz*o.vz);
 o.radius??=.08;o.height??=1;
 o.down=false;
 if(!Number.isFinite(o.x+o.z+o.x2+o.z2+o.height+o.radius))throw new Error('Invalid obstacle '+o.kind);
 const pad=o.radius+3.2;
 for(let i=cell(Math.min(o.x,o.x2)-pad);i<=cell(Math.max(o.x,o.x2)+pad);i++)
  for(let j=cell(Math.min(o.z,o.z2)-pad);j<=cell(Math.max(o.z,o.z2)+pad);j++){
   const k=key(i,j);
   if(!cells.has(k))cells.set(k,[]);
   cells.get(k).push(o);
  }
 obstacles.push(o);return o;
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
// Test three overlapping bumper/cabin discs on each simulation substep.
// Maximum travel per substep at the speed limiter is 39 cm.
export function strike(car,x,z){
 const list=cells.get(key(cell(x),cell(z)));
 if(!list||Math.abs(car.speed)<.00001)return 0;
 const size=dimensions[car.kind],offsets=size?.offsets??[1.23,0,-1.23];
 const sign=Math.sign(car.speed),ux=Math.sin(car.dir),uz=-Math.cos(car.dir);
 const dx=Math.sin(car.dir+car.slip)*sign,dz=-Math.cos(car.dir+car.slip)*sign;
 let peak=0;
 for(const o of list){
   if(o.down)continue;
   const radius=(size?.half??.89)+o.radius,reach=(size?Math.max(size.front,size.rear):2.2)+o.radius;
   if(Math.abs(x-o.x)>reach+Math.abs(o.vx)||Math.abs(z-o.z)>reach+Math.abs(o.vz))continue;
   for(let j=0;j<offsets.length;j++){
     const off=offsets[sign>0?j:offsets.length-1-j];
     const cx=x+off*ux,cz=z+off*uz,t=foot(o,cx,cz);
     const px=o.x+o.vx*t,pz=o.z+o.vz*t,nx=px-cx,nz=pz-cz;
     const d2=nx*nx+nz*nz;
     if(d2>=radius*radius)continue;
     const length=Math.max(.0001,Math.sqrt(d2));
     const closing=(nx*dx+nz*dz)/length;
     if(closing<=.001)continue; // reversing away or brushing past
     const v=Math.abs(car.speed),normal=v*closing,threshold=breakSpeed(o);
     if(normal<threshold){
       car.speed=-sign*Math.min(2.4,v*.145);car.slip=0;
       return -Math.max(v,.01);
     }
     let fx=.68*dx+.32*nx/length,fz=.68*dz+.32*nz/length;
     const norm=Math.hypot(fx,fz);fx/=norm;fz/=norm;
     release(o,fx,fz,normal,px,pz);
     const retained=o.kind==='tree'?clamp(.92-o.height*.019,.33,.85):materials[o.kind][1];
     const after=Math.sqrt(Math.max(0,normal*normal-threshold*threshold))*retained;
     car.speed=sign*Math.sqrt(Math.max(0,v*v-normal*normal+after*after));
     peak=Math.max(peak,Math.max(1.7,(v-Math.abs(car.speed))*1.18+normal*.26));
     break;
   }
 }
 return peak;
}
export function advanceImpacts(dt){
 for(const o of moving){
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
   const t=settled?1:clamp(o.time/o.duration,0,1);
   o.pose?.(o.angle,o.dx,o.dz,o.travel*(2*t-t*t),o.jump*4*t*(1-t));
   if(settled)moving.delete(o);
 }
}
export function takeHits(){return events.splice(0)}
export function restoreObjects(){
 const count=damaged.size;
 for(const o of damaged){
   o.down=false;o.angle=0;o.pose?.(0,0,0,0,0);
 }
 moving.clear();damaged.clear();events.length=0;return count;
}
export const damageCount=()=>damaged.size;
/** How many trees lie felled; street furniture does not count. */
export function treesDown(){let n=0;for(const o of damaged)if(o.kind==='tree')n++;return n}
export const inMotion=()=>moving.size>0;
