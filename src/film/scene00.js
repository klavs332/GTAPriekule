// From the port door to the boot of the player's Getz, where scene 01 finds him with the crate. Nobody sees him open it.
// Origin in front of ALKO LATS, -Z along Aizputes iela towards Gaisma. The Getz stands exactly where scene 01 has it.
import * as T from 'three';
import {castActor} from './actors.js';
import {aircraft,parachute} from './flight.js';
import {BOOTS,bootLid,crate,rimAt,rimHold,shade} from './props.js';
import {drift,during,keyed,mix,puppet,rise,turned} from './puppet.js';
import {acting,body,glances,hands} from './kit.js';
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
/** Where the picture and the man in it may jump, for film_test.mjs. */
export const cuts=[[JUMP,JUMP+.3],CAR,BOOT,CRATE];
// The room of scene 01, half a turn round: its [x,z] in the metres of this one.
const yard=(x,z)=>[-.35-x,-16.25-z],GETZ=-3.29,CRATED=[0,.73,-1.65],HINGE=BOOTS.getz.hinge,LID=1.66;
const ground=[-3.2,3.55],steps=[8.99,9.45,9.91,10.37,10.83],around=[10.88,11.36,11.84,12.32,12.78,13.22,13.64,14.04,14.4,14.74,15.66,15.9,16.45,16.72];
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
const trail=keyed([[LAND,...ground,2.67],[8.65,...ground,2.67],[9.6,-2.85,2.45,2.66,'go'],[10.5,-2.62,1.3,2.9,'go'],[11.4,-2.5,.1,PI]]);
// Down the kerb side of the Getz, round its corner and, once the lid is up, a step closer.
const round=keyed([[CAR-.5,-1.88,-10.42,PI],[CAR,-1.88,-11.1,PI,'go'],[12.6,-1.84,-14.15,PI,'go'],[13.45,-1.5,-15.33,2.3,'go'],[14.05,-.86,-15.62,1.2,'go'],[14.6,-.35,-15.34,0],[15.46,-.35,-15.34,0],[15.88,-.35,-15.74,0],[16.22,-.35,-15.74,0],[16.8,-.35,-15.19,0]]);
// He sinks into his knees as he lands, reaches for the lid and bends over the crate.
const sink=t=>during(t,LAND-.1,LAND+.16,LAND+.22,8.85),reach=t=>during(t,14.98,15.36,15.52,15.86),bend=t=>rise(t,16.3,16.92);
const walks=[[trail,[LAND,LAND+.04,...steps]],[round,[9.92,10.4,...around]]].map(([path,lands])=>({path,man:body({path:t=>[...path(t),.10,.04],lands,seed:6,
 lean:t=>[.02+.47*sink(t)+.86*reach(t)+.80*bend(t),0,0],low:t=>.22*sink(t)+.10*reach(t)+.05*bend(t),fold:t=>mix(.36,.55,Math.max(reach(t),bend(t)))})}));
const walk=t=>walks[t<CAR?0:1];
export const feet=(s,t)=>walk(t).man.feet(s,t);
/** How far the lid of the boot is up. */
const lifted=keyed([[15.42,0],[15.6,.26,'go'],[15.96,1.12,'go'],[16.4,LID]]),lid=t=>t<15.42?0:lifted(t)[0];
/** A place of the lid, `down` and `back` from its hinge, in this room. */
const onLid=(t,u,down,back,base)=>{const a=lid(t),c=Math.cos(a),s=Math.sin(a);return [u,base+HINGE[0]-down*c+back*s,yard(0,GETZ)[1]-HINGE[1]-down*s-back*c]};
export function journey(t){
 if(t>=LAND){
  const [x,z,yaw]=walk(t).path(t);
  return {x,y:0,z,yaw,angle:lid(t)};
 }
 const s=t-JUMP,run=s<0?s*speed:t<FLARE?travel(s):exit-ground[1]-forward*(LAND-t)**2/(2*(LAND-FLARE));
 const x=-.22-5.22*(1-Math.exp(-Math.max(0,s)*1.45))+2.24*rise(t,OPEN,LAND);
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
  // From the pavement behind the Getz: he comes along it towards us and round to its boot.
  const k=rise(t,CAR,BOOT);
  return {...base,eye:[-3.55+.25*k,1.52,-18.9+.3*k],at:[mix(-1.45,-.75,k),mix(1.12,1.02,k),-14.4-.6*k],fov:40-4*k,focus:mix(7.5,3.9,k)};
 }
 if(t<CRATE){
  const k=rise(t,BOOT,CRATE);
  return {...base,eye:[-2.75+.1*k,1.52,-16.75],at:[-.42,1.24+.12*k,-15.2],fov:40,focus:2.7,open:.17};
 }
 const k=rise(t,CRATE,17.6);
 return {...base,eye:[1.0-.12*k,1.64,-16.15+.1*k],at:[-.32,1.0,-14.85],fov:42-3*k,focus:1.8,open:.2,veil:rise(t,17.55,length)};
}

export async function build(host){
 const actor=await castActor('tomass'),rig=puppet(actor),set=new T.Group(),man=new T.Group(),jet=aircraft(),chute=parachute();
 const car=makeCar('getz',{remote:true}),shadow=shade(1.35,1.04);
 const boot=bootLid(car,BOOTS.getz),box=crate();
 // The shop paving ends at the kerb, 8.4 cm above the terrain (shops.js).
 const floor=(x,z)=>host.floor(X-x,Z-z)-set.position.y+.084*rise(-x,2.02,2.17);
 set.name='Aina · '+title;set.position.set(X,host.floor(X,Z),Z);set.rotation.y=PI;
 man.add(actor.group);set.add(man,chute.group,jet,car.group,box,shadow);
 {
  const [x,z]=yard(0,GETZ),y=floor(x,z)+.02;
  car.group.position.set(x,y,z);car.group.rotation.y=box.rotation.y=PI;box.position.set(...crated(y));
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

// --- Tomass
const aloft=t=>during(t,JUMP,JUMP+.72,PULL,OPEN);
/** Spread against the wind, then up on the lines. */
function flight(t,side){
 const s=side==='Left'?1:-1,flying=aloft(t),steer=during(t,4.0,4.68,8.12,8.74),spread=during(t,1.6,2.52,4.08,4.64),gust=flying*.022*drift(t*5,s);
 const at=v(s*(.25+.49*spread),.86+.58*spread+.12*flying+gust,.10+.32*flying+gust*.7).lerp(v(.32*s,1.76-.25*rise(t,7.52,8.2)+s*.062*Math.sin(3*t),.15),steer);
 return {at:at.toArray(),pole:[s*.55,1,-.36],f:[s*(spread-.1),-1+1.55*steer+spread,.14+.72*steer],palm:[-s*(1-spread),-.28-.7*spread,-.12],curl:.28+.56*steer-.19*spread,spread:.5*spread,hang:1,shrug:.31*steer};
}
/** The right hand pulls at the handle over the plate, then goes under the edge that has sprung up and lifts it, as far as the lid does not go on by itself. */
const EDGE=[-.50,.868,.462],HANDLE=[-.47,.668,.482],under=t=>rise(t,15.5,15.64);
const held=(t,base)=>{const k=under(t),a=onLid(t,...HANDLE,base),b=onLid(t,...EDGE,base);return a.map((n,i)=>mix(n,b[i],k)-(i===2?.05*Math.sin(PI*k):0))};
const lifting=(t,side,{base,local})=>{
 const p=held(t,base),k=rise(lid(t),.5,1.25),f=[.05,mix(.34,.80,k),mix(.94,.60,k)],l=Math.hypot(...f),n=f.map(c=>c/l),palm=[.05,n[2],-n[1]];
 return {at:local(p[0]+0,p[1],p[2]).map((c,i)=>c-n[i]*.115-palm[i]*.022),pole:[-.62,.92,-.30],f:n,palm,curl:[.2,.30,.32,.36,.40],reach:.3};
};
/** Both take the crate by its short sides. */
const self=(...a)=>{const l=Math.hypot(...a);return a.map(n=>n/l)},crated=base=>{const [x,y,z]=CRATED,[a,b]=yard(x,z);return [a,base+y,b]};
const taking=(t,side,{base,local})=>{const q=side==='Left'?1:-1;return {...rimHold(q,local(...crated(base)),self),pole:[q*.62,.75,-.25]}};
const reaching=hands({left:[[-1,0,flight],[8.3,9.12,'brīvi'],[16.36,16.92,taking]],right:[[-1,0,flight],[8.26,9.06,'brīvi'],[15.02,15.36,lifting],[16.02,16.36,'brīvi'],[16.36,16.92,taking]]},{},{seed:6});
// First the way, then the shop door and the street: nobody is looking.
const sight=glances([[0,[-3.4,1.2,-4]],[9.2,[-5.4,1.7,-7.4]],[9.9,[-2.0,1.3,-14]],[11.5,[-.5,1.15,-13.4]],[12.35,[-1.7,1.1,-17]],[13.2,[-.45,1.0,-14.9]],[14.42,[-6.5,1.6,-13.6]],[14.98,[-.45,.75,-14.7]],[15.6,[-.42,1.05,-14.1]],[16.1,[-.35,.85,-14.5]],[16.92,[3.4,1.4,-9]],[17.62,[-.35,.85,-14.5]]]
 .map(([t,p])=>[t,(_,to)=>to?to.local(...p):p]),{seed:6});
const mien=acting({seed:6,blinks:[2.15,4.6,8.35,10.2,12.63,14.62,15.9,17.3],own:t=>({squint:.26*(1-rise(t,8.4,9.4))+.10}),feelings:[[0,'lepnums',.7],[2.02,'pārsteigums',.45],[3.0,'smaids',.5],[4.05,'sāpes',.45],[4.9,'smaids',.6],[7.5,'miers'],[8.2,'sāpes',.35],[8.75,'lepnums',.9],[11.4,'miers'],[14.4,'šaubas',.5],[15.35,'viltība',.5],[15.95,'smaids',.85],[16.95,'viltība',.8]]});

/** What his hands really hold, for film_test.mjs. */
const carAt=stage=>stage.car.group.position.y;
export const touches=[
 {who:'tomass',side:'Right',from:15.37,to:16,at:(t,stage)=>v(...held(t,carAt(stage)))},
 ...['Left','Right'].map(side=>({who:'tomass',side,from:16.94,to:length,at:(t,stage)=>rimAt(side==='Left'?1:-1,crated(carAt(stage)),self)}))];

export function pose(t,stage){
 const {rig,actor,car,jet,man,chute,boot,floor,shadow}=stage,{x,y,z,yaw,angle}=journey(t);
 jet.visible=t<5.55;jet.position.set(...plane(t));
 boot.open(angle);
 const groundY=floor(...(t<LAND?ground:[x,z]))*rise(t,5,7),base=car.group.position.y-groundY;
 man.position.set(x,groundY+y,z);man.rotation.y=yaw;
 const down=t-LAND,open=rise(t,PULL,OPEN),sin=Math.sin(yaw),cos=Math.cos(yaw);
 const local=(u,h,w)=>[(u-x)*cos-(w-z)*sin,h,(u-x)*sin+(w-z)*cos];
 function foot(s){
  const planted=feet(s,t),[u,,w]=local(planted.x,0,planted.z);
  if(down>=0)return {x:u,z:w,yaw:planted.yaw-yaw,lift:planted.lift+floor(planted.x,planted.z)-groundY,roll:planted.roll};
  const flying=aloft(t),legs=during(t,JUMP,2.86,7.51,LAND),kick=.05*flying*Math.sin(3.1*t+s);
  return {x:s*(.13+.16*flying),z:legs*(.27-.62*flying+s*.088+kick),yaw:s*.14,lift:legs*(.17+.20*flying+.064*s*Math.sin(5*t)),roll:legs*(.72*flying-.18)};
 }
 const g=sight(t),arms=reaching(t);let o={feet:[foot(1),foot(-1)],base,local,angle,...arms},chest;
 { // in the air, and the landing itself
  const flying=aloft(t),brace=during(t,1.67,2.01,JUMP,2.45),sunk=sink(t),lean=.06+.32*brace+.63*flying-.23*open*(1-rise(t,7.36,8.21))+.47*sunk;
  chest=turned(.05*flying*Math.sin(2.3*t),lean,.05*flying*Math.sin(1.7*t+1));
  o={...o,chest,hips:turned(-.04*flying*Math.sin(2.3*t),lean*.41),head:turned(.16*Math.sin(2*t),.14+.05*open*(1-rise(t,7.6,LAND))),at:v(0,rig.hipHeight-.024-.18*brace-.22*sunk,-.11*sunk)};
 }
 const w=rise(t,LAND,LAND+.4);
 if(w>0){
  const k=walk(t).man(t,{gaze:g}),back=q=>q.premultiply(turned(-yaw)),[u,,q]=local(k.at.x,0,k.at.z);
  chest.slerp(back(k.chest),w);o.hips.slerp(back(k.hips),w);o.head.slerp(back(k.head),w);o.at.lerp(v(u,rig.hipHeight*(1-k.drop),q),w);
  o.gait=k.gait;o.breath=k.breath*w;o.knees=k.knees;
 }
 rig.pose(o);
 if(down>.2){const [a,b,far]=sight(t,{local}).look(rig),k=rise(t,LAND+.2,LAND+.3);actor.look(a*k,mix(-.11,b,k),far)}else actor.look(.05*drift(t*2,3),-.11);
 actor.face(mien(t));
 chute.group.position.copy(man.position);chute.group.rotation.copy(man.rotation);
 if(down>0){chute.group.position.set(ground[0],floor(...ground),ground[1]);chute.group.rotation.y=2.67}
 chute.show(rig,t,open,down,chest);
 shadow.visible=t>=FLARE;shadow.position.set(x,floor(x,z)+.034,z);shadow.material.opacity=.6*rise(t,FLARE,LAND);
}
