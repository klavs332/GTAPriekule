// From the port door to the driver's seat. Origin at the parked Getz, -Z along Aizputes iela towards Gaisma.
import * as T from 'three';
import {castActor} from './actors.js';
import {aircraft,parachute} from './flight.js';
import {driverDoor} from './getz-door.js';
import {shade} from './props.js';
import {during,footwork,keyed,mix,puppet,rise,stride,turned} from './puppet.js';
import {makeCar} from '../cars.js';
import durvis from './voices/durvis.mp3';
import cirtiens from './voices/cirtiens.mp3';
import starteris from './voices/starteris.mp3';
import aizbrauc from './voices/aizbrauc.mp3';
import drebes from './voices/drebes.mp3';
import solis1 from './voices/solis1.mp3';
import solis2 from './voices/solis2.mp3';
import solis3 from './voices/solis3.mp3';
import solis4 from './voices/solis4.mp3';

export const id='tomasa-leciens',length=17,title='Tomasa lēciens',clouds=4;
const X=-182.75,Z=-815.25,PI=Math.PI,v=(...a)=>new T.Vector3(...a);
const JUMP=2.1,PULL=4.05,OPEN=4.85,FLARE=7.5,LAND=8.25,ROLL=14.45;
const ground=[-4.25,3.55],steps=[8.99,9.37,9.75,10.13,10.51,10.89,11.27,11.62,12.05,12.43];
export const speech=[],where={sky:0,tomass:18,getz:-14};
export const clips={air,durvis,cirtiens,starteris,aizbrauc,drebes,solis1,solis2,solis3,solis4};
export const cues=[
 {t:0,clip:'air',at:'sky'},{t:JUMP-.12,clip:'drebes',gain:.5,at:'tomass'},{t:PULL,clip:'drebes',gain:.94,at:'tomass'},
 {t:LAND-.06,clip:'solis3',gain:1.15,at:'tomass'},{t:LAND+.02,clip:'solis2',gain:.93,at:'tomass'},
 {t:LAND+.12,clip:'drebes',gain:.77,at:'tomass'},...steps.map((t,i)=>({t:t-.06,clip:'solis'+(1+i%4),gain:.58,at:'tomass'})),
 {t:11.42,clip:'durvis',gain:.65,at:'getz'},{t:12.45,clip:'drebes',gain:.52,at:'getz'},
 {t:13.6,clip:'cirtiens',gain:.88,at:'getz'},{t:13.8,clip:'starteris',gain:.72,at:'getz'},{t:ROLL,clip:'aizbrauc',gain:.85,at:'getz'}
].sort((a,b)=>a.t-b.t);

// The turbine recedes after the jump. Low, turbulent air gives way to a short snap as the wing inflates.
function air(ctx){
 const hz=24000,b=ctx.createBuffer(1,9*hz,hz),out=b.getChannelData(0);
 let seed=127,low=0,mid=0,phase=0;
 for(let i=0;i<out.length;i++){
  const t=i/hz,noise=(seed=seed*16807%2147483647)/1073741824-1;
  low+=.032*(noise-low);mid+=.32*(noise-mid);
  const jet=during(t,0,.42,JUMP,3.86),gust=during(t,1.63,3.12,PULL,OPEN),snap=Math.exp(-Math.abs(t-4.53)*15);
  phase+=(135-46*rise(t,2.1,3.5))*2*PI/hz;
  out[i]=jet*(.057*Math.sin(phase)+.014*Math.sin(phase*8)+.72*low+.071*mid)+
   (low+.19*mid)*(.52*gust+.16*during(t,3.7,4.7,7.44,8.94))+(1.15*low+.24*mid)*snap;
 }
 return b;
}

// Work backwards from touchdown. Gravity until line stretch, braking to a steady glide, then a short flare.
const g=9.81,initial=1.2,glide=7,impact=1.1,fast=g*(PULL-JUMP)-initial;
const low=(LAND-FLARE)*(glide+impact)/2,high=low+(FLARE-OPEN)*glide,full=high+(OPEN-PULL)*(fast+glide)/2;
const height=full+(PULL-JUMP)*(fast-initial)/2;
function above(t){
 if(t<=PULL){const s=Math.max(0,t-JUMP);return height+initial*s-g*s*s/2}
 if(t<OPEN){const s=OPEN-t;return high+glide*s+(fast-glide)*s*s/(2*(OPEN-PULL))}
 if(t<FLARE)return low+glide*(FLARE-t);
 const s=Math.max(0,LAND-t);return impact*s+(glide-impact)*s*s/(2*(LAND-FLARE));
}
const speed=45,forward=5,drag=1.35;
const travel=s=>forward*s+(speed-forward)*(1-Math.exp(-drag*s))/drag;
const exit=ground[1]+travel(FLARE-JUMP)+(LAND-FLARE)*forward/2;
const plane=t=>[1.87,height+.98,exit-11-speed*(t-JUMP)];
const trail=keyed([[LAND,...ground,2.67],[8.65,...ground,2.67],[9.55,-3.56,2.88,2.34,'go'],[10.55,-2.14,1.37,2.47,'go'],
 [11.30,-1.30,.51,1.94],[12.04,-1.43,.76,2.22],[12.45,-1.14,.36,2.97],[12.92,-.71,.16,3.23,'go'],[13.28,-.37,.13,PI]]);
const lands=[LAND,LAND+.04,...steps],plant=footwork(trail,lands),beat=stride(lands);
const door=t=>1.15*during(t,11.44,12.05,13.17,13.63);
export function journey(t){
 if(t>=LAND){
  const [x,z,yaw]=trail(t),s=Math.max(0,t-ROLL);
  return {x,y:0,z,yaw,way:1.58*s*s,angle:door(t)};
 }
 const s=t-JUMP,run=s<0?s*speed:t<FLARE?travel(s):exit-ground[1]-forward*(LAND-t)**2/(2*(LAND-FLARE));
 const x=-.22-5.22*(1-Math.exp(-Math.max(0,s)*1.45))+1.19*rise(t,OPEN,LAND);
 const yaw=mix(1.5*PI,PI-.18,rise(t,JUMP,4.55))-.29*rise(t,5.75,LAND);
 return {x,y:above(t),z:exit-run,yaw,way:0,angle:0};
}

export function view(t){
 const base={left:0,roll:0,focus:5,open:0,steady:0,grade:.95,bars:1,away:true};
 const {x,y,z,way}=journey(t);
 if(t<1.58){
  const [a,b,c]=plane(t),k=t/1.58;
  return {...base,eye:[a-34+3*k,b+4+1.6*k,c-16+18*k],at:[a,b+.4,c+.6*k],fov:41+2*k,roll:-.045};
 }
 if(t<3.53){
  const k=rise(t,JUMP,3.53);
  return {...base,eye:[x-4.1-1.6*k,y+1.32-1.92*k,z-1.4-1.8*k],at:[x,y+.91+.45*k,z],fov:35+10*k,roll:.06*k,open:.23,focus:4.5};
 }
 if(t<5.55){
  const k=rise(t,3.53,4.86);
  return {...base,eye:[x-3.1-1.8*k,y+1.75,z-4.1-4.9*k],at:[x,y+1.07+2.18*k,z],fov:38+11*k,roll:.05*Math.sin(t*4)};
 }
 if(t<6.65)return {...base,eye:[x+8,y+12,z+8],at:[x,y+.6,z-1],fov:49,roll:-.08};
 if(t<10.38){
  // Looking past the car to the red lettering over the shop entrance.
  const k=rise(t,6.65,8.66),walk=rise(t,8.72,10.65);
  return {...base,eye:[-.42-1.38*walk,1.21+.46*walk,-5.64+.96*walk],at:[x+.55,2.46+.76*y-1.34*walk,z-1.05],fov:55-12*k-14*walk,focus:9};
 }
 if(t<13.73){
  const k=rise(t,10.38,12.9);
  return {...base,eye:[-4.8+.95*k,1.78-.48*k,2.7-1.25*k],at:[x+.12,1.04-.12*k,z-.34],fov:41-6*k,focus:3.85,open:.17};
 }
 if(t<15.32)return {...base,eye:[-2.18,1.20,-.61-way],at:[-.4,1.12,.025-way],fov:25,focus:1.92,open:.27};
 return {...base,eye:[-3.98,1.34,.4-way*.39],at:[-.12,.87,-way-.08],fov:44,veil:rise(t,16.75,length)};
}

export async function build(host){
 const actor=await castActor('tomass'),rig=puppet(actor),set=new T.Group(),man=new T.Group(),jet=aircraft(),chute=parachute();
 const car=makeCar('getz',{remote:true}),shadow=shade(1.35,1.04),leaf=driverDoor(car);
 // The shop paving ends at the kerb, 8.4 cm above the terrain (shops.js).
 const floor=(x,z)=>host.floor(X-x,Z-z)-set.position.y+.084*rise(-x,2.02,2.17);
 set.name='Aina · '+title;set.position.set(X,host.floor(X,Z),Z);set.rotation.y=PI;
 man.add(actor.group);set.add(man,chute.group,jet,car.group,shadow);
 let gone=false;
 const stage={set,actor,rig,car,jet,man,chute,leaf,floor,shadow,
  fix(){set.updateMatrixWorld(true)},
  leave(){stage.dispose()},
  dispose(){
   if(gone)return;gone=true;set.removeFromParent();actor.dispose();car.dispose();
   const materials=new Set();
   for(const thing of [jet,chute.group,shadow])thing.traverse(o=>{o.geometry?.dispose();if(o.material)materials.add(o.material)});
   for(const m of materials){if(m.map!==shade.map)m.map?.dispose();m.dispose()}
  }};
 return stage;
}

export function pose(t,stage){
 const {rig,actor,car,jet,man,chute,leaf,floor,shadow}=stage,{x,y,z,yaw,way,angle}=journey(t);
 jet.visible=t<5.55;jet.position.set(...plane(t));
 const base=floor(0,-way)+.024,tilt=.021*during(t,ROLL,ROLL+.36,15.2,15.7);
 car.group.position.set(0,base,-way);car.chassis.rotation.x=tilt;leaf(angle);
 for(const wheel of car.wheels)wheel.rolling.rotation.x=-way/.307;
 const groundY=t<LAND?floor(...ground)*rise(t,5,7):mix(floor(x,z),base,rise(t,12.44,13.21));
 man.position.set(x,groundY+y,z-way);man.rotation.y=yaw;
 const down=t-LAND,open=rise(t,PULL,OPEN),flying=during(t,JUMP,JUMP+.72,PULL,OPEN);
 const brace=during(t,1.67,2.01,JUMP,2.45),sink=during(t,LAND-.1,LAND+.16,LAND+.22,8.85);
 const walk=during(t,8.61,8.98,10.96,11.41),pace=2*PI*beat(t),swing=Math.cos(pace)*walk;
 const reach=during(t,11,11.39,11.69,12.04),sit=rise(t,12.25,13.18),duck=during(t,12.23,12.75,13.04,13.39);
 const lean=.06+.32*brace+.63*flying-.23*open*(1-rise(t,7.36,8.21))+.47*sink+.25*reach+.76*duck;
 const high=mix(rig.hipHeight-.024-.18*brace-.22*sink-.03*walk-.022*Math.cos(pace*2)*walk,.52,sit)-.12*duck;
 const sin=Math.sin(yaw),cos=Math.cos(yaw);
 const local=(u,h,w)=>[(u-x)*cos-(w-z)*sin,h,(u-x)*sin+(w-z)*cos];
 function foot(s){
  const planted=plant(s,t),[u,,w]=local(planted.x,0,planted.z),seat=rise(t,s<0?12.26:12.81,s<0?12.91:13.33);
  if(down>=0)return {x:mix(u,s*.126,seat),z:mix(w,.54,seat),yaw:mix(planted.yaw-yaw,s*.09,seat),
   lift:mix(planted.lift+floor(planted.x,planted.z)-groundY,.23,seat)+.23*Math.sin(PI*seat),roll:planted.roll*(1-seat)};
  const legs=during(t,JUMP,2.86,7.51,LAND);
  return {x:s*(.13+.16*flying),z:legs*(.27-.62*flying+s*.088),yaw:s*.14,lift:legs*(.17+.20*flying+.064*s*Math.sin(5*t)),roll:legs*(.72*flying-.18)};
 }
 function hand(s){
  const steer=during(t,4.0,4.68,8.12,8.74),spread=during(t,1.6,2.52,4.08,4.64),a=-s*swing;
  const target=v(s*(.25+.49*spread),.86+.58*spread+.06*a*a+.12*flying,.10+.22*a+.32*flying);
  target.lerp(v(.32*s,1.76-.25*rise(t,7.52,8.2)+s*.062*Math.sin(3*t),.15),steer);
  // Pull the outside handle, then reach back for the inside of the door.
  const pull=s>0?during(t,11.07,11.4,11.86,12.26):0,close=s>0?during(t,12.71,13.14,13.54,13.92):0;
  target.lerp(v(...local(-.87-.87*Math.sin(angle),.84,-.75+.88*Math.cos(angle))),pull);
  target.lerp(v(...local(-.755-.46*Math.sin(angle),.76,-.75+.46*Math.cos(angle))),close);
  target.lerp(v(.3*s,.80,.35),duck*(1-close));
  const drive=rise(t,s>0?13.52:12.35,s>0?13.92:13.04);
  target.lerp(v(.16*s,.953,.425),drive);
  const hold=Math.max(steer,pull,close,drive);
  return {at:target.toArray(),pole:[s*.55,1-.42*sit,-.36],f:[s*(spread-.1),-1+1.55*steer+.88*drive+spread,.14+.72*hold],palm:[-s*(1-spread),-.28-.7*spread,-.12],curl:.28+.56*hold-.19*spread,hang:1,shrug:.31*steer};
 }
 const look=.77*during(t,13.49,13.96,14.49,15.02),chest=turned(.10*swing,lean,-.28*duck);
 rig.pose({chest,hips:turned(-.10*swing,lean*.41),head:turned(.16*Math.sin(2*t)*(1-sit)+look,.14+.44*reach+.46*duck-.15*sit),
  at:v(.018*swing,high,-.11*sink),feet:[foot(1),foot(-1)],left:hand(1),right:hand(-1)});
 actor.look(.22*look,-.11*(1-sit));actor.face({smile:.58*look+.22*sit,browUp:.35*flying,squint:.34*(1-sit),blink:Math.max(0,...[2.15,4.6,8.35,10.4,12.63,14.78].map(b=>1-Math.abs(t-b)/.088))});
 chute.group.visible=t<10.38;
 if(chute.group.visible){
  chute.group.position.copy(man.position);chute.group.rotation.copy(man.rotation);
  if(down>.46){chute.group.position.set(ground[0],floor(...ground),ground[1]);chute.group.rotation.y=2.67}
  chute.show(rig,t,open,down,chest);
 }
 shadow.visible=t>=FLARE&&t<12.97;shadow.position.set(x,floor(x,z)+.034,z);shadow.material.opacity=.6*rise(t,FLARE,LAND);
}
