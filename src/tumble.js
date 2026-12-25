import * as T from 'three';
import {clamp} from './height.js';

// How the yellow Getz of the career's first race ends up in the ditch: the tail steps out, it slides
// broadside off the edge, trips, rolls one and a half times and rocks to rest. Where it starts and
// where it has to lie are given, so the way between is drawn with curves; only the height
// is a real fall with impacts, worked out from the shape of the car and of the ground.
const pi=Math.PI,G=9.81,STEP=1/120,ease=(t,a=0,b=1)=>{t=clamp((t-a)/(b-a),0,1);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/** Metres before the wreck at which a car of this speed (m/s) should lose it to look natural. */
export const runUp=speed=>clamp(speed*speed/16,14,50);

/** The outermost points of the body, one in every 20 cm: enough to feel where it touches the ground. */
export function hullPoints(geometry){
 const p=geometry.attributes.position,cells=new Map();
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),key=[x,y,z].map(v=>Math.round(v/.2)).join(),r=x*x+(y-.7)**2+z*z*.3,old=cells.get(key);
  if(!old||r>old[3])cells.set(key,[x,y,z,r]);
 }
 // Points well inside the body never touch anything.
 return [...cells.values()].filter(([x,y])=>Math.abs(x)>.5||y<.2||y>1.25).map(a=>new T.Vector3(a[0],a[1],a[2]));
}

/**
 * The whole accident. `start` {x,y,z,dir,pitch,roll,speed,way} with `way` the direction of travel, `end` {x,y,z,dir,pitch,roll},
 * both as body.rotation.set(pitch,-dir,roll,'YXZ'); `ground(x,z)` the height; `points` from hullPoints.
 * Returns {time, at(t), hits}: the pose at t seconds, and every blow as {t,strength,x,z}.
 */
export function tumble(start,end,ground,points,axles=[-1.185,1.27]){
 const speed=Math.max(4,Math.abs(start.speed)),far=Math.hypot(end.x-start.x,end.z-start.z);
 const right=[Math.cos(end.dir),Math.sin(end.dir)],nose=[Math.sin(end.dir),-Math.cos(end.dir)];
 // It arrives sideways, along the road, and rolls over whichever flank leads.
 const lead=Math.sign((end.x-start.x)*right[0]+(end.z-start.z)*right[1])||1;
 const into=[lead*right[0]+.3*nose[0],lead*right[1]+.3*nose[1]],n=Math.hypot(...into);
 const path=new T.CubicBezierCurve(new T.Vector2(start.x,start.z),
  new T.Vector2(start.x+Math.sin(start.way)*far*.36,start.z-Math.cos(start.way)*far*.36),
  new T.Vector2(end.x-into[0]/n*far*.3,end.z-into[1]/n*far*.3),new T.Vector2(end.x,end.z));
 path.arcLengthDivisions=240;
 const length=Math.max(.01,path.getLength()),stop=clamp(2.1*length/speed,2.75,3.6),k=speed*stop/length;
 // Distance covered, 0..1: it leaves at the speed it had and comes to a stop, never going back.
 const gone=t=>{const q=clamp(t/stop,0,1);return k>3?1-(1-q)**k:3*q*q-2*q*q*q+k*q*(1-q)**2};
 // The wheels dig in some ten metres before the end.
 let trip=0;while(trip<stop&&(1-gone(trip))*length>10.5)trip+=STEP;
 trip=clamp(trip,.75,stop-1.7);
 const over=stop-.08,time=stop+.75,turned=wrap(end.dir-start.dir),spin=-lead;
 // One full roll and the half that leaves it on its roof.
 let rolls=end.roll;while(rolls*spin<2*pi)rolls+=spin*2*pi;while(rolls*spin>4*pi)rolls-=spin*2*pi;
 const LAST=.30,rock=8.6,sway=LAST*Math.abs(rolls)/(over-trip)/rock;
 const rolled=t=>{
  if(t<=trip)return 0;
  if(t<over){const q=(t-trip)/(over-trip);return rolls*(3*q*q-2*q*q*q+LAST*(q*q*q-q*q))}
  const s=t-over,left=clamp(1-s/(time-over),0,1);
  return rolls+spin*sway*Math.sin(rock*s)*Math.exp(-2.6*s)*left*left*(3-2*left);
 };
 const spot=new T.Vector2(),spare=new T.Vector2();
 const where=t=>path.getPointAt(clamp(gone(t),0,1),spot);
 const lie=(x,z,dir)=>{
  const f=Math.sin(dir),g=-Math.cos(dir),[a,b]=axles;
  return [Math.atan((ground(x-f*a,z-g*a)-ground(x-f*b,z-g*b))/(b-a)),Math.atan((ground(x-g*.72,z+f*.72)-ground(x+g*.72,z-f*.72))/1.44)];
 };
 function pose(t){
  const {x,y:z}=where(t),q=clamp((t-trip)/(over-trip),0,1);
  // First a hand's breadth the wrong way, then the tail comes round; in the air it swings past a little.
  const flick=-.07*Math.sin(pi*clamp(t/.5,0,1))**2,swing=.16*Math.sin(pi*q)**2;
  const dir=start.dir+turned*(ease(t,.2,trip+.45)+swing)+Math.sign(turned)*flick;
  const [pitch,bank]=lie(x,z,dir),loose=ease(q,.05,.6);
  return {x,z,dir,q,pitch:mix(pitch,end.pitch,loose)+.17*Math.sin(2*pi*q)*Math.sin(pi*q),roll:bank*(1-ease(q,0,.25))+rolled(t)};
 }
 const zero=pose(0),slack={pitch:start.pitch-zero.pitch,roll:start.roll-zero.roll};
 function angled(t){
  const p=pose(t),fade=1-ease(t,0,.5);
  p.pitch+=slack.pitch*fade;p.roll+=slack.roll*fade;
  return p;
 }
 // The height at which the lowest point just touches the ground, and that point.
 const turn=new T.Matrix4(),angles=new T.Euler(),touch=[0,0];
 function rest(p){
  const e=turn.makeRotationFromEuler(angles.set(p.pitch,-p.dir,p.roll,'YXZ')).elements;let top=-Infinity;
  for(const {x,y,z} of points){
   const X=p.x+e[0]*x+e[4]*y+e[8]*z,Z=p.z+e[2]*x+e[6]*y+e[10]*z,h=ground(X,Z)-(e[1]*x+e[5]*y+e[9]*z);
   if(h>top){top=h;touch[0]=X;touch[1]=Z}
  }
  return top;
 }
 // Fall, land and be thrown up again by the corners that dig in.
 const heights=[],hits=[],count=Math.ceil(time/STEP);
 const soft=rest(angled(time))-end.y,stand=start.y-rest(angled(0));
 let y=start.y,v=0,before=y;
 for(let i=0;i<=count;i++){
  const t=i*STEP,p=angled(t),floor=rest(p)-soft*ease(t,over-.3,time)+stand*(1-ease(t,0,.4));
  if(i){
   v-=G*STEP;y+=v*STEP;
   const lift=(floor-before)/STEP;
   if(y<=floor){
    const blow=lift-v,most=t<trip?.8:mix(2.1,.4,ease(p.q,.35,1)); // the ground gives way and takes the rest
    y=floor;
    if(blow>1.1&&t>trip-.05&&!(hits.length&&t-hits.at(-1).t<.14))hits.push({t,strength:clamp(blow/6.5,.12,1),x:touch[0],z:touch[1]});
    v=Math.min(most,Math.max(lift,0)+(blow>1.5?.22*blow:0));
   }else if(t<trip-.15&&y>floor+.05){y=floor+.05;v=Math.min(v,lift)} // on its wheels the springs hold it down
  }else y=floor;
  before=floor;
  heights.push(mix(y,floor,ease(t,over,time-.1)));
 }
 if(!hits.some(h=>Math.abs(h.t-trip)<.2)){const p=pose(trip);hits.push({t:trip,strength:.55,x:p.x,z:p.z});hits.sort((a,b)=>a.t-b.t)}
 /** Besides the pose: `v` m/s over the ground, `way` where to, `slide` 0..1 broadside on its wheels, `steer`, `lean`, `air` metres off the ground. */
 function at(t){
  t=clamp(t,0,time);
  if(t>=time)return {...end,v:0,way:start.way,slide:0,steer:0,lean:0,upright:false};
  const p=angled(t),i=Math.min(count-1,Math.floor(t/STEP)),height=mix(heights[i],heights[i+1],t/STEP-i);
  const h=.004,a=clamp(gone(t),0,1),v=(gone(t+h)-gone(t))/h*length;
  path.getTangentAt(Math.min(.9999,a),spare);
  const way=Math.atan2(spare.x,-spare.y),slide=clamp(Math.abs(Math.sin(way-p.dir))*1.3,0,1)*ease(t,0,.3),wheels=1-ease(t,trip-.1,trip+.3);
  return {x:p.x,y:height,z:p.z,dir:p.dir,pitch:p.pitch,roll:p.roll,v,way,slide:slide*wheels,
   steer:clamp(wrap(way-p.dir),-.55,.55)*ease(t,.1,.5)*(1-ease(t,trip,over)),lean:lead*.075*slide*wheels,upright:t<trip+.1};
 }
 return {time,trip,over,length,hits,at};
}
