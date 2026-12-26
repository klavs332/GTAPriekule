// From the port door to the boot of the player's Getz, where scene 01 finds him with the crate. Nobody sees him open it.
// Origin in front of ALKO LATS, -Z along Aizputes iela towards Gaisma. The Getz stands exactly where scene 01 has it.
import * as T from 'three';
import {castActor} from './actors.js';
import {aircraft,parachute} from './flight.js';
import {bootLid,crate,shade} from './props.js';
import {during,footwork,keyed,mix,puppet,rise,stride,turned} from './puppet.js';
import {makeCar} from '../cars.js';
import klikskis from './voices/klikskis.mp3';
import kaste from './voices/kaste.mp3';
import drebes from './voices/drebes.mp3';
import solis1 from './voices/solis1.mp3';
import solis2 from './voices/solis2.mp3';
import solis3 from './voices/solis3.mp3';
import solis4 from './voices/solis4.mp3';

export const id='tomasa-leciens',length=18,title='Tomasa lēciens',clouds=4;
const X=-182.75,Z=-815.25,PI=Math.PI,v=(...a)=>new T.Vector3(...a);
const JUMP=2.1,PULL=4.05,OPEN=4.85,FLARE=7.5,LAND=8.25;
/** The cuts of the second half: along the Getz, at its boot, over the crate. */
export const CAR=10.4,BOOT=14.6,CRATE=16.2;
// The room of scene 01, half a turn round: its [x,z] in the metres of this one.
const yard=(x,z)=>[-.35-x,-16.25-z],GETZ=-3.29,HINGE=[1.42,1.43],LID=1.32;
const ground=[-4.25,3.55],steps=[8.99,9.45,9.91,10.37,10.83],around=[10.88,11.36,11.84,12.32,12.78,13.22,13.64,14.04,14.4,14.74,16.45,16.72];
export const speech=[],where={sky:0,tomass:18,getz:-10};
export const clips={air,klikskis,kaste,drebes,solis1,solis2,solis3,solis4};
export const cues=[
 {t:0,clip:'air',at:'sky'},{t:JUMP-.12,clip:'drebes',gain:.5,at:'tomass'},{t:PULL,clip:'drebes',gain:.94,at:'tomass'},
 {t:LAND-.06,clip:'solis3',gain:1.15,at:'tomass'},{t:LAND+.02,clip:'solis2',gain:.93,at:'tomass'},
 {t:LAND+.12,clip:'drebes',gain:.77,at:'tomass'},...[...steps.slice(0,3),...around].map((t,i)=>({t:t-.06,clip:'solis'+(1+i%4),gain:.58,at:'tomass'})),
 {t:15.42,clip:'klikskis',gain:.55,at:'getz'},{t:15.5,clip:'drebes',gain:.5,at:'getz'},{t:17.05,clip:'kaste',gain:.5,at:'getz'}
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
const trail=keyed([[LAND,...ground,2.67],[8.65,...ground,2.67],[9.6,-3.5,2.45,2.5,'go'],[10.5,-2.9,1.3,2.8,'go'],[11.4,-2.6,.1,PI]]);
// Down the kerb side of the Getz, round its corner and, once the lid is up, a step closer.
const round=keyed([[CAR-.5,-1.88,-10.42,PI],[CAR,-1.88,-11.1,PI,'go'],[12.6,-1.84,-14.15,PI,'go'],[13.45,-1.5,-15.33,2.3,'go'],[14.05,-.86,-15.62,1.2,'go'],[14.6,-.35,-15.55,0],[16.25,-.35,-15.55,0],[16.8,-.35,-15.27,0]]);
const walks=[[trail,[LAND,LAND+.04,...steps]],[round,[9.92,10.4,...around]]].map(([path,lands])=>({path,plant:footwork(path,lands),beat:stride(lands)}));
const walk=t=>walks[t<CAR?0:1];
export const feet=(s,t)=>walk(t).plant(s,t);
/** How far the lid of the boot is up. */
const lid=t=>LID*rise(t,15.45,16.15);
export function journey(t){
 if(t>=LAND){
  const [x,z,yaw]=walk(t).path(t);
  return {x,y:0,z,yaw,angle:lid(t)};
 }
 const s=t-JUMP,run=s<0?s*speed:t<FLARE?travel(s):exit-ground[1]-forward*(LAND-t)**2/(2*(LAND-FLARE));
 const x=-.22-5.22*(1-Math.exp(-Math.max(0,s)*1.45))+1.19*rise(t,OPEN,LAND);
 const yaw=mix(1.5*PI,PI-.18,rise(t,JUMP,4.55))-.29*rise(t,5.75,LAND);
 return {x,y:above(t),z:exit-run,yaw,angle:0};
}

export function view(t){
 const base={left:0,roll:0,focus:5,open:0,steady:0,grade:.95,bars:1,away:true};
 const {x,y,z}=journey(t);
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
 if(t<CAR){
  // Up from the road to the red lettering over the shop entrance.
  const k=rise(t,6.65,8.66),walk=rise(t,8.72,10.65);
  return {...base,eye:[-.42-1.38*walk,1.21+.46*walk,-5.64+.96*walk],at:[x+.55,2.46+.76*y-1.34*walk,z-1.05],fov:55-12*k-14*walk,focus:9};
 }
 if(t<BOOT){
  // From behind the Getz: he comes along its far side and round to the boot.
  const k=rise(t,CAR,BOOT);
  return {...base,eye:[2.75-.5*k,1.62,-19.1+.35*k],at:[mix(-.75,-.45,k),1.0,-14.2-.7*k],fov:39-3*k,focus:5};
 }
 if(t<CRATE){
  const k=rise(t,BOOT,CRATE);
  return {...base,eye:[-2.75+.1*k,1.52,-16.75],at:[-.42,1.24,-15.2],fov:37-2*k,focus:2.7,open:.17};
 }
 const k=rise(t,CRATE,17.6);
 return {...base,eye:[1.0-.12*k,1.64,-16.15+.1*k],at:[-.32,1.0,-14.85],fov:42-3*k,focus:1.8,open:.2,veil:rise(t,17.55,length)};
}

export async function build(host){
 const actor=await castActor('tomass'),rig=puppet(actor),set=new T.Group(),man=new T.Group(),jet=aircraft(),chute=parachute();
 const car=makeCar('getz',{remote:true}),shadow=shade(1.35,1.04);
 const boot=bootLid(car,{line:[[.62,1.90],[.95,1.88],[1.1,1.66],[1.42,1.48]]}),box=crate();
 // The shop paving ends at the kerb, 8.4 cm above the terrain (shops.js).
 const floor=(x,z)=>host.floor(X-x,Z-z)-set.position.y+.084*rise(-x,2.02,2.17);
 set.name='Aina · '+title;set.position.set(X,host.floor(X,Z),Z);set.rotation.y=PI;
 man.add(actor.group);set.add(man,chute.group,jet,car.group,box,shadow);
 {
  const [x,z]=yard(0,GETZ),[bx,bz]=yard(0,-1.72);
  car.group.position.set(x,floor(x,z)+.02,z);car.group.rotation.y=box.rotation.y=PI;box.position.set(bx,floor(...yard(0,0))+.76,bz);
 }
 let gone=false;
 const stage={set,actor,rig,car,jet,man,chute,boot,floor,shadow,
  fix(){set.updateMatrixWorld(true)},
  leave(){stage.dispose()},
  dispose(){
   if(gone)return;gone=true;set.removeFromParent();actor.dispose();car.dispose();
   const materials=new Set();
   for(const thing of [jet,chute.group,box,shadow])thing.traverse(o=>{o.geometry?.dispose();if(o.material)materials.add(o.material)});
   for(const m of materials){if(m.map!==shade.map)m.map?.dispose();m.dispose()}
  }};
 return stage;
}

export function pose(t,stage){
 const {rig,actor,car,jet,man,chute,boot,floor,shadow}=stage,{x,y,z,yaw,angle}=journey(t);
 jet.visible=t<5.55;jet.position.set(...plane(t));
 boot.open(angle);
 const groundY=floor(...(t<LAND?ground:[x,z]))*rise(t,5,7),base=car.group.position.y-groundY;
 man.position.set(x,groundY+y,z);man.rotation.y=yaw;
 const down=t-LAND,open=rise(t,PULL,OPEN),flying=during(t,JUMP,JUMP+.72,PULL,OPEN);
 const brace=during(t,1.67,2.01,JUMP,2.45),sink=during(t,LAND-.1,LAND+.16,LAND+.22,8.85);
 const pace=2*PI*walk(t).beat(t),going=t<CAR?rise(t,8.61,8.98):1-rise(t,14.2,14.6),swing=Math.cos(pace)*going;
 const reach=during(t,15.05,15.4,15.75,16.2),bend=rise(t,16.3,17);
 const lean=.06+.32*brace+.63*flying-.23*open*(1-rise(t,7.36,8.21))+.47*sink+.27*reach+.5*bend;
 const high=rig.hipHeight-.024-.18*brace-.22*sink-.03*going-.022*Math.cos(pace*2)*going-.02*bend;
 const sin=Math.sin(yaw),cos=Math.cos(yaw);
 const local=(u,h,w)=>[(u-x)*cos-(w-z)*sin,h,(u-x)*sin+(w-z)*cos];
 function foot(s){
  const planted=feet(s,t),[u,,w]=local(planted.x,0,planted.z);
  if(down>=0)return {x:u,z:w,yaw:planted.yaw-yaw,lift:planted.lift+floor(planted.x,planted.z)-groundY,roll:planted.roll};
  const legs=during(t,JUMP,2.86,7.51,LAND);
  return {x:s*(.13+.16*flying),z:legs*(.27-.62*flying+s*.088),yaw:s*.14,lift:legs*(.17+.20*flying+.064*s*Math.sin(5*t)),roll:legs*(.72*flying-.18)};
 }
 function hand(s){
  const steer=during(t,4.0,4.68,8.12,8.74),spread=during(t,1.6,2.52,4.08,4.64),a=-s*swing;
  const target=v(s*(.25+.49*spread),.86+.58*spread+.06*a*a+.12*flying,.10+.22*a+.32*flying);
  target.lerp(v(.32*s,1.76-.25*rise(t,7.52,8.2)+s*.062*Math.sin(3*t),.15),steer);
  // The right hand takes the lid by its handle and goes up with it, then both take the crate by its short sides.
  const pull=s<0?during(t,15.08,15.42,16.15,16.5):0,take=rise(t,16.4,17);
  const dy=-.52*Math.cos(angle)+.46*Math.sin(angle),dz=.52*Math.sin(angle)+.46*Math.cos(angle);
  target.lerp(v(...local(-.45,base+HINGE[0]+dy,yard(0,GETZ)[1]-HINGE[1]-dz-.05)),pull);
  const [bx,bz]=yard(0,-1.72);target.lerp(v(...local(bx+s*.235,base+.79,bz-.03)),take);
  const hold=Math.max(steer,pull,take),grip=(a,b)=>a.map((n,i)=>mix(n,b[i],take));
  return {at:target.toArray(),pole:grip([s*.55,1,-.36],[s*.62,.75,-.25]),f:grip([s*(spread-.1),-1+1.55*steer+1.1*pull+spread,.14+.72*hold],[-s*.18,-.35,.92]),
   palm:grip([-s*(1-spread),-.28-.7*spread,-.12],[-s,-.1,-.05]),curl:.28+.56*hold-.19*spread,hang:1-Math.max(pull,take),shrug:.31*steer,reach:.3*Math.max(pull,take)};
 }
 // First the shop door, then the street: nobody is looking.
 const look=-1.25*during(t,14.45,14.72,15.0,15.2)-.35*during(t,11.4,11.8,12.3,12.8)+.5*during(t,16.95,17.15,17.8,18),chest=turned(.10*swing+.3*look,lean);
 rig.pose({chest,hips:turned(-.10*swing,lean*.41),head:turned(.16*Math.sin(2*t)*(t<CAR?1:0)+look,.14+.2*reach+.3*bend),
  at:v(.018*swing,high,-.11*sink-.12*bend),feet:[foot(1),foot(-1)],left:hand(1),right:hand(-1)});
 actor.look(.3*look,-.11);actor.face({smile:.55*rise(t,15.9,16.6),browUp:.35*flying,squint:.34,blink:Math.max(0,...[2.15,4.6,8.35,10.2,12.63,14.62,15.9,17.3].map(b=>1-Math.abs(t-b)/.088))});
 chute.group.position.copy(man.position);chute.group.rotation.copy(man.rotation);
 if(down>.46){chute.group.position.set(ground[0],floor(...ground),ground[1]);chute.group.rotation.y=2.67}
 chute.show(rig,t,open,down,chest);
 shadow.visible=t>=FLARE;shadow.position.set(x,floor(x,z)+.034,z);shadow.material.opacity=.6*rise(t,FLARE,LAND);
}
