// Scene 02, "Pie Getza loga": the driver's seat of the yellow Getz on the starting grid, one shot of 28 seconds.
// Gatis comes over from the Golf, opens the player's beer with the player's lighter and threatens him.
// All places are in the metres of the Getz: x to the right, y up, -z ahead, the ground at 0. Everything is worked out
// from the time alone, so any moment can be drawn by itself (tools/film.mjs). The words and noises are in scene02-sound.js.
import * as T from 'three';
import {castActor} from './actors.js';
import * as sound from './scene02-sound.js';
import {bottle,carDoor,crown,lighter,phone,shade} from './props.js';
import {clamp,drift,during,footwork,keyed,mix,puppet,rise,stride,turned} from './puppet.js';
import {onlookers} from '../onlookers.js';
import {plainMaterial} from '../instances.js';
import {enamel} from '../car.js';

export const id='getza-logs',length=29,title='Pie Getza loga';
/** The sky at which the sun is on his face, see skyTime in light.js. */
export const clouds=4;
/** The picture stops under the receipt long enough to read it, then catches up: [stops, goes on, has caught up]. */
export const FREEZE=[5.6,7.1,7.7];
/** The stop makes the scene this much longer. All tables here and in scene02-sound.js are in the time without it: `told(t)`. */
const EXTRA=length-28,told=t=>t<=FREEZE[0]?t:Math.max(FREEZE[0],t-EXTRA),late=c=>c.at!=='crowd'&&c.t>FREEZE[0]+.1?{...c,t:c.t+EXTRA,...c.end&&{end:c.end+EXTRA}}:c;
export const shown=t=>{const [a,b,c]=FREEZE;return t<=a?t:t<=b?a:t>=c?t-EXTRA:a+(t-b)*(c-EXTRA-a)/(c-b)};
export const stamp={from:FREEZE[0],to:FREEZE[1],name:'GATIS',trade:'ČIPOTĀJS',deed:'IZDZERS TAVU ALU!'};
export const {clips}=sound,cues=sound.cues.map(late),speech=sound.speech.map(late),crowd=t=>sound.crowd(told(t)),mouth=(who,t)=>sound.mouth(who,told(t));

// --- the places
const PI=Math.PI,v=(x,y,z)=>new T.Vector3(x,y,z);
export const EYE=v(-.355,1.205,.261);
const SEAT=v(-3.87,.60,-5.72),DASH=v(-.575,.985,-.665),POCKET=v(-.70,.50,-.12),LAP=v(-.265,.700,-.09),SILL=.875;
const BONNET=v(-.1,.93,-1.55),FILMING=v(-6.2,1.5,.4),CRATE=v(-3.5,.9,-4.4),TOMASS=[-3.72,-2.30];

// --- Gatis: the ground under him, and when his soles come down (.06 s after the steps in the sound)
export const LANDS=[-2,-1,.74,1.00,1.48,2.01,2.56,3.11,3.66,4.21,4.66,5.02,22.80,23.11,23.66,24.24,24.81,25.31,25.81,26.31,26.62];
const where=keyed([[0,-4.70,-5.45],[1.12,-4.72,-5.30],[2.0,-4.69,-4.25,'go'],[2.65,-3.98,-3.24,'go'],[3.85,-2.42,-1.32,'go'],[4.85,-1.47,-.14],
 [22.55,-1.47,-.14],[23.2,-1.95,-1.0,'go'],[23.85,-2.62,-2.15],[24.2,-2.66,-2.20],[24.85,-3.55,-3.32,'go'],[25.45,-4.68,-3.95,'go'],[25.95,-4.82,-4.85,'go'],[26.45,-4.72,-5.55],[27.0,-4.05,-6.10]]);
const facing=keyed([[0,-1.5],[.95,-1.45],[1.40,-.8],[1.8,-.02],[2.35,.35,'go'],[3.0,.70],[3.8,.85],[4.65,1.28],[22.5,1.28],[23.0,-1.9],[23.75,-1.75],[24.2,-1.8],[24.7,-2.35],[25.2,-2.35],[25.7,-3.05],[26.4,-3.14]]);
const stance=keyed([[0,.10,0],[4.3,.10,0],[5.0,.19,.16],[22.4,.19,.16],[22.9,.11,0]]);
const path=t=>[...where(t),...facing(t),...stance(t)];
export const feet=footwork(path,LANDS);
const beats=stride(LANDS);
/** Down at the window: 1 while the place of his eyes counts instead of how he stands. */
const low=t=>during(t,4.35,5.35,22.45,23.0);
const eyesAt=keyed([[4.3,-1.15,1.52,-.10],[5.35,-1.01,1.235,-.13],[7.2,-1.00,1.235,-.13],[7.8,-.95,1.225,-.20],[8.5,-.95,1.225,-.18],[9.4,-1.0,1.23,-.12],[12,-1.02,1.24,-.12],[13,-1.05,1.265,-.13],[15.6,-1.02,1.25,-.12],
 [16.35,-.875,1.21,-.085],[18.0,-.865,1.205,-.085],[21.9,-.845,1.200,-.080],[22.5,-1.05,1.33,-.10],[23.0,-1.5,1.6,-.3]]);
// forward, turned, to the side
const lean=keyed([[0,.35,0,0],[.75,.60,0,0],[1.0,.30,0,0],[1.24,.60,-.10,0],[1.65,.07,0,0],[4.3,.10,0,0],[5.35,.62,0,-.05],[7.8,.70,-.10,-.06],[9.4,.60,.02,-.03],[12.4,.52,.06,.05],[15.5,.58,0,.02],[16.4,.74,0,0],[21.9,.76,0,0],[22.5,.4,0,0],[23,.06,0,0],[23.8,.10,.12,0],[24.3,.09,0,0],[26.3,.10,0,0],[27.0,.35,0,0]]);
const hipsHigh=keyed([[0,-.24],[1.0,-.05],[1.24,-.09],[1.65,-.015],[26.35,-.015],[26.5,-.03]]);
const seated=t=>Math.max(1-rise(t,.50,1.10),rise(t,26.5,27.15));

/** What he looks at: [from, place]. The head follows the eyes a moment later. */
const CAMERA=Symbol();
const gaze=[[0,v(-4.6,.9,-5.2)],[.95,SEAT],[1.5,v(-3.2,1.4,-1)],[2.6,CAMERA],[7.05,DASH],[8.45,CAMERA],[9.2,v(-.74,1.07,.06)],[10.35,CAMERA],[11.75,FILMING],[12.75,CAMERA],[13.45,CRATE],[14.2,CAMERA],
 [18.12,BONNET],[18.72,CAMERA],[22.45,v(-3.6,1.4,-2.3)],[24.25,v(-4.6,1.2,-5)],[26.2,v(-3.9,.8,-6)]];
const aimAt=(t,eye,speed)=>{
 let i=gaze.length-1;while(i&&t<gaze[i][0])i--;
 const at=k=>gaze[k][1]===CAMERA?eye:gaze[k][1];
 return i?at(i-1).clone().lerp(at(i),rise(t,gaze[i][0],gaze[i][0]+speed)):at(0).clone();
};

// --- his hands. Each pose tells the wrist, where the elbow points, the fingers and the palm.
const unit=a=>{const l=Math.hypot(...a);return a.map(q=>q/l)};
const body=(t,side,up,ahead)=>{const [x,z]=where(t),[yaw]=facing(t),s=Math.sin(yaw),c=Math.cos(yaw);return [x+c*side+s*ahead,up,z-s*side+c*ahead]};
const pace=t=>{const a=where(t-.08),b=where(t+.08);return clamp(Math.hypot(a[0]-b[0],a[1]-b[1])/.16/1.7)};
const way=(t,side,up,ahead)=>{const [yaw]=facing(t),s=Math.sin(yaw),c=Math.cos(yaw);return unit([c*side+s*ahead,up,-s*side+c*ahead])};
/** The wrist of a hand that closes round `c`. */
const round=(c,f,palm,along=.085,out=.040)=>[0,1,2].map(i=>c[i]-f[i]*along-palm[i]*out);
const swing=s=>t=>{
 // The arm is ahead with the other foot.
 const k=pace(t),a=-s*Math.cos(2*PI*beats(t))*k*.72;
 return {at:body(t,s*(.27-.03*k),.86+.05*Math.abs(a)*(a>0?1:.4),.05+.24*a),pole:body(t,s*.42,1.05,-.6),f:way(t,-s*.10,-1,.10+.35*Math.max(0,a)),palm:way(t,-s,-.1,-.15),curl:.38,hang:1};
};
const carry=t=>{ // the bottle by its neck, held a little away from the leg
 const k=pace(t),a=Math.cos(2*PI*beats(t))*k;
 return {at:body(t,-.30,.93+.02*a,.12+.09*a),pole:body(t,-.5,1.0,-.6),f:way(t,.12,-.42,.9),palm:way(t,1,0,-.13),curl:[.75,.86,.9,.9,.9],hang:1};
};
const C=[-.735,.985,.065],HOLD=[unit([.80,-.04,-.6]),unit([-.6,0,-.8])];
const GIVE=[-3.22,1.14,-2.22],GAVE=[unit([-.95,.04,-.30]),unit([-.30,0,.95])],TOOK=[unit([.90,.08,.42]),unit([.42,0,-.90])];
const left={
 swing:swing(1),
 roof:()=>({at:[-4.36,1.44,-5.62],pole:[-5.2,1.1,-5.4],f:unit([.9,-.1,-.2]),palm:unit([.1,-1,0]),curl:.12,shrug:.2}),
 sill:t=>({at:[-.772+.004*drift(t,3),SILL+.052,-.165],pole:[-.80,.60,-.95],f:unit([.34,-.36,.92]),palm:unit([.18,-.95,-.4]),curl:[.2,.22+.05*drift(t*1.7,4),.28,.34,.4],shrug:.10}),
 // In through the window, over the end of the dashboard.
 dash:()=>({at:[DASH.x-.115,DASH.y+.070,DASH.z+.060],pole:[-1.1,.6,-.9],f:unit([.80,-.36,-.46]),palm:unit([-.30,-.93,.12]),curl:[.42,.42,.50,.62,.70],shrug:.1,reach:.35}),
 lift:()=>({at:[-.84,1.075,-.28],pole:[-1.1,.6,-.95],f:unit([.62,.10,.45]),palm:unit([.2,-.75,.5]),curl:[.55,.6,.66,.8,.85],shrug:.05}),
 // The edge of the lighter under the cap, the forefinger of the other hand is the fulcrum.
 cap:()=>({at:[-.751,1.138,-.098],pole:[-1.05,.70,-.85],f:unit([.15,-.05,.95]),palm:unit([-.45,-.88,-.1]),curl:[.62,.68,.74,.85,.9]}),
 pop:()=>({at:[-.765,1.195,-.115],pole:[-1.05,.75,-.85],f:unit([.12,.30,.92]),palm:unit([-.50,-.80,.25]),curl:[.62,.68,.74,.85,.9]}),
 aim:()=>({at:[-.80,1.02,-.10],pole:[-1.15,.6,-.8],f:unit([.85,.05,.35]),palm:unit([.1,.75,-.6]),curl:[.5,.55,.6,.75,.8]}),
 toss:()=>({at:[-.68,1.05,-.04],pole:[-1.1,.6,-.7],f:unit([.92,-.05,.35]),palm:unit([.2,.85,-.4]),curl:[.05,.1,.15,.2,.3]}),
 // "The whole crate": an open hand towards the Golf.
 crate:t=>({at:[-1.13+.01*drift(t*2,6),1.10+.02*Math.sin(t*5),-.60],pole:[-1.35,.75,-.35],f:unit([-.35,.18,-.9]),palm:unit([.35,.90,.1]),curl:[.05,.12,.16,.22,.3],shrug:.12}),
 ready:()=>({at:[-.83,1.10,-.27],pole:[-1.1,.7,-1],f:unit([.6,.35,.65]),palm:unit([.25,-.95,.1]),curl:.04}),
 slap:()=>({at:[-.835,SILL+.030,-.26],pole:[-1.1,.7,-1],f:unit([.55,-.10,.80]),palm:unit([.05,-1,0]),curl:.03})
};
const right={
 carry,swing:swing(-1),
 seat:()=>({at:[-4.05,.86,-5.60],pole:[-4.7,1.2,-5.1],f:unit([.7,-.6,-.2]),palm:unit([.3,-.6,-.7]),curl:.3}),
 wheel:()=>({at:[-3.95,.95,-6.12],pole:[-3.4,.6,-5.9],f:unit([.1,.2,-1]),palm:unit([0,-1,-.2]),curl:.7}),
 // The bottle stands on the edge of the door while he looks for something to open it with.
 show:t=>({at:round([-.80,.99,.115+.003*drift(t,8)],...HOLD),pole:[-1.25,.55,.55],f:HOLD[0],palm:HOLD[1],curl:[.55,.58,.60,.62,.66]}),
 hold:()=>({at:round(C,...HOLD),pole:[-1.2,.55,.6],f:HOLD[0],palm:HOLD[1],curl:[.58,.60,.62,.64,.68]}),
 rest:t=>({at:round([-.815,.985+.003*drift(t,9),.150],...HOLD),pole:[-1.25,.55,.6],f:HOLD[0],palm:HOLD[1],curl:[.55,.58,.60,.62,.66]}),
 bring:t=>({at:body(t,-.22,1.10,.32),pole:body(t,-.6,.8,-.3),f:way(t,.25,0,.95),palm:way(t,.95,0,-.25),curl:[.55,.6,.62,.64,.68]}),
 give:()=>({at:round(GIVE,...GAVE),pole:[-2.7,.6,-1.7],f:GAVE[0],palm:GAVE[1],curl:[.55,.6,.62,.64,.68]}),
 let:()=>({at:round(GIVE,...GAVE).map((q,i)=>q+[.06,.0,-.05][i]),pole:[-2.7,.6,-1.7],f:GAVE[0],palm:GAVE[1],curl:.12})
};
/** [begins, arrives, pose] */
const leftWay=[[-1,-.5,'roof'],[1.15,1.6,'swing'],[4.40,5.05,'sill'],[7.15,7.88,'dash'],[8.15,8.85,'lift'],[9.15,9.5,'cap'],[10.02,10.11,'pop'],[10.45,10.82,'aim'],[10.96,11.10,'toss'],[11.32,11.9,'sill'],
 [12.6,13.15,'crate'],[14.6,15.2,'sill'],[22.02,22.27,'ready'],[22.30,22.40,'slap'],[22.68,23.1,'swing'],[26.35,26.75,'roof'],[27.0,27.5,'swing']];
const rightWay=[[-1,-.5,'seat'],[1.32,1.68,'carry'],[4.40,5.15,'show'],[8.75,9.3,'hold'],[11.1,11.8,'rest'],[22.6,23.0,'bring'],[23.55,23.98,'give'],[24.12,24.24,'let'],[24.28,24.7,'swing'],[26.4,26.9,'wheel']];
const HANDOVER=24.10;
const fix=(a,b,k)=>{const l=(p,q)=>p.map((q0,i)=>mix(q0,q[i],k)),many=c=>Array.isArray(c)?c:[c,c,c,c,c];
 return {at:l(a.at,b.at),pole:l(a.pole,b.pole),f:unit(l(a.f,b.f)),palm:unit(l(a.palm,b.palm)),curl:l(many(a.curl),many(b.curl)),shrug:mix(a.shrug||0,b.shrug||0,k),reach:mix(a.reach||0,b.reach||0,k),hang:mix(a.hang||0,b.hang||0,k)}};
const hands=(list,poses)=>t=>{
 let now=poses[list[0][2]](t);
 for(const [a,b,name] of list.slice(1)){if(t<=a)break;const k=rise(t,a,b);now=k>=1?poses[name](t):fix(now,poses[name](t),k)}
 return now;
};
const leftHand=hands(leftWay,left),rightHand=hands(rightWay,right);
/** Hands that are lifted over the edge of the door do not go through it. */
const over=(h,t,a,b,up)=>{const k=Math.sin(PI*clamp((t-a)/(b-a)));if(k>0)h.at=[h.at[0],h.at[1]+up*k,h.at[2]]};

// --- his face
const LIDS=.085,blinks=[.7,2.55,3.3,4.45,7.0,8.4,10.3,11.72,12.8,15.2,16.2,22.45,23.4],lids=t=>{let k=0;for(const b of blinks)k=Math.max(k,1-Math.abs(t-b-LIDS)/LIDS);return clamp(k*1.35)};
const MIEN=['smile','press','sneer','browDown','browUp','browInner','squint'],FORCE=[1,.8,.45,.55,1,1,.34],mienAt=keyed([
 [0,0,.1,0,.2,0,0,.1],[4.8,0,.25,.1,.35,0,0,.25],[5.5,.12,.2,.22,.42,0,0,.35],[7.0,.05,.15,.1,.3,0,0,.25],[7.35,.25,0,.05,0,.45,0,0],[8.4,.35,0,.15,.05,.3,0,.2],[9.6,.05,.4,.05,.35,0,0,.4],[10.3,.45,0,.15,0,.3,0,.2],
 [11.7,.55,0,.05,0,.45,0,.15],[12.6,.85,0,.05,0,.5,0,.4],[15.2,.8,0,.1,0,.35,0,.4],[15.8,.4,.1,.15,.15,.05,0,.3],[16.35,0,.35,.45,.75,0,0,.75],[18.0,0,.75,.55,.85,0,0,.9],[18.3,0,.6,.35,.5,.1,0,.6],[18.8,0,.35,.6,.85,0,0,.85],[21.95,0,.8,.7,.85,0,0,.95],[22.5,.25,.1,.1,.2,0,0,.2],[24,0,.2,0,.3,0,0,.2]]);
// Wider than this the teeth show too much.
const JAW=.48;
const faceOf=(who,t,own)=>{
 const w={...own},m=mouth(who,t)||{},talk=clamp((m.jaw||0)+(m.round||0)+(m.closed||0)+(m.wide||0));
 w.press=(w.press||0)*(1-talk);for(const [k,x] of Object.entries(m))w[k]=(w[k]||0)+x;
 w.jaw=JAW*(1-Math.exp(-(w.jaw||0)/JAW));return w;
};
// Small nods with the words, none during the threat.
const nod=t=>{let k=0;for(const s of speech)if(s.who==='gatis'&&s.end<16&&t>s.t&&t<s.end)k+=Math.sin((t-s.t)*7.4)*.035*Math.sin(PI*(t-s.t)/(s.end-s.t));return k};
const cocked=keyed([[0,0],[4.8,0],[5.5,.09],[7.4,-.10],[9.2,.14],[10.6,.02],[12.3,-.08],[14.6,.12],[15.9,.03],[16.4,0],[21.8,0],[22.5,.06],[24,0]]);

// --- the player's eyes: [time, turned left, down, to the side, up, ahead, view, distance in focus, how shallow]
const deg=PI/180;
const looks=keyed([[0,21,1,0,0,0,50,7,.25],[1.6,25,1,0,0,.02,48,7,.25],[3.0,33,1,0,0,.02,47,4,.35],[4.3,48,-8,-.01,0,0,45,1.8,.5],[5.25,57,2,-.01,0,0,42,.78,.9],[6.9,57,2,-.01,0,0,41,.76,.9],
 [7.55,36,13,0,.01,-.03,41,.95,1],[8.05,38,12,0,.01,-.03,41,.90,1],[8.75,56,4,0,0,0,41,.74,.9],[9.35,60,8,0,.01,0,40,.52,1],[10.2,60,8,0,.01,0,40,.52,1],[10.7,57,3,0,0,0,41,.74,.9],
 [11.05,56,5,0,0,0,41,.72,.9],[11.38,14,47,0,0,0,46,.60,.9],[11.72,14,47,0,0,0,46,.60,.9],[12.2,57,1,.01,0,0,42,.80,.8],[15.3,57,1,.01,0,0,41,.78,.8],[16.4,54,1,.015,.005,.01,35.5,.61,1],[21.9,54,1,.015,.005,.01,33.5,.59,1],
 [22.45,58,0,.01,0,0,42,.9,.7],[23.1,53,0,.01,0,0,45,2.4,.5],[24.1,50,0,.01,0,0,45,3.4,.45],[24.9,30,1,0,0,0,56,6,.25],[25.8,14,.5,0,0,0,62,7,.12],[27.2,0,0,0,0,0,66,9,0],[28,0,0,0,0,0,66,9,0]]);
/** Where the player looks: metres and radians on top of the driver's usual place. `steady` 1 at the end: exactly the game's own view. */
export function view(t){
 const s=shown(t),[left0,down,x,y,z,fov,focus,open]=looks(s),still=mix(1,.28,during(s,16,16.5,21.8,22.2)),hand=(1-rise(s,25.6,27.2))*still,breath=Math.sin(s*1.55)*.0022;
 // The slap on the door is felt.
 const knock=s>22.4?Math.exp(-(s-22.4)*9)*Math.sin((s-22.4)*62)*.010:0;
 return {left:left0*deg+hand*.0085*drift(s*1.25,1),down:down*deg+hand*.0065*drift(s*1.4,2)+knock,roll:hand*.006*drift(s*.9,3),x:x+hand*.003*drift(s,4),y:y+hand*breath+knock*.3,z,fov,focus:focus*(1+.02*hand*drift(s*2.2,5)),open,steady:rise(told(t),27.2,27.98),
  // The colours of 2005 let go of the picture while the lights of the start come on.
  grade:1-rise(told(t),27.0,27.98),bars:1-rise(told(t),27.3,27.95)};
}
/** The foot of the player on the gas, once, as an answer. */
export const pedal=t=>.62*during(told(t),15.42,15.50,15.74,15.86);

// ---------------------------------------------------------------------------------------------------------
/** The hand and the sleeve behind a phone that is held out: what is seen of the one who films. */
const SLEEVE=[-.24,-.06,.62]; // towards his shoulder
function filming(p){
 const cloth=enamel(0x24282b,10,0x101010),skin=enamel(0x9a6a50,30,0x2a2018),add=(g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.userData.moves=true;p.add(o);return o};
 // The phone looks along -z of its own, he stands behind its screen.
 for(let i=0;i<4;i++){const f=add(new T.CapsuleGeometry(.0085,.045,4,8),skin,.030+i*.016,-.036,-.004);f.rotation.x=.5}
 add(new T.SphereGeometry(.036,14,10),skin,.052,-.058,.022).scale.set(1,1,.8);
 const from=new T.Vector3(.054,-.078,.042),to=new T.Vector3(...SLEEVE),way=to.clone().sub(from),arm=add(new T.CylinderGeometry(.062,.040,way.length(),14),cloth,0,0,0);arm.position.copy(from).addScaledVector(way,.5);arm.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),way.normalize());
 return p;
}
/** The jeans of the player, seen for a moment when the lighter lands on them. */
function thighs(){
 const g=new T.Group(),m=enamel(0x28364a,8,0x101010);
 for(const [x0,x1] of [[-.445,-.52],[-.265,-.245]]){const a=new T.Vector3(x0,.605,.16),b=new T.Vector3(x1,.625,-.30),d=b.clone().sub(a),o=new T.Mesh(new T.CylinderGeometry(.066,.086,d.length(),18,1),m),k=new T.Mesh(new T.SphereGeometry(.067,18,12),m),s=new T.Mesh(new T.CylinderGeometry(.052,.064,.40,16),m);
  o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());k.position.copy(b);s.position.set(x1,.45,-.38);s.rotation.x=.42;g.add(o,k,s)}
 g.traverse(o=>{if(o.isMesh)o.receiveShadow=true});return g;
}
/** The window of the driver's door is down. It stays so: this car ends in the ditch. */
function lowered(auto){
 let n=0;auto.group.traverse(o=>{
  if(!o.isMesh||o.renderOrder!==5||!o.material.transparent)return;
  const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++)if(p.getX(i)<-.4&&p.getY(i)>SILL-.01&&Math.abs(p.getZ(i))<1.2){p.setY(i,SILL-.01);n++}
  p.needsUpdate=true;
 });
 return n;
}
/** `host`: {seat():auto of the player, golf():auto|null, floor(x,z)}: floor gives the height of the ground in the world. */
export async function build(host){
 const [gatis,tomass]=await Promise.all([castActor('gatis'),castActor('tomass')]);
 const set=new T.Group();set.name='Aina · '+title;set.matrixAutoUpdate=false;
 const men={gatis:{actor:gatis,rig:puppet(gatis)},tomass:{actor:tomass,rig:puppet(tomass)}};
 for(const {actor} of Object.values(men)){set.add(actor.group);actor.group.traverse(o=>{// The shadow map is too coarse for a face at arm's length: it would draw hard patches on it.
   if(o.isMesh){o.frustumCulled=false;o.userData.moves=true;if(/skin|hair|beard|brow/.test(o.name))o.receiveShadow=false}})}
 const beer=bottle(),loose=crown(),fire=lighter(),mobile=filming(phone('E91')),shades=[shade(.10,.07,.75),shade(.30,.10,.55),shade(.06,.06,.6)],legs=thighs(),things=[beer.group,loose,fire.group,mobile,...shades,legs];
 set.add(...things);
 // People with phones. They stay for the start of the race, except the one who comes too close.
 const people=new T.Group();people.name='Skatītāji';set.add(people);
 const kinds=onlookers(),stuff=plainMaterial(),fans=[];
 const stand=(x,z,yaw,kind,tall=1)=>{
  const one=new T.Group(),m=new T.Mesh(kinds[kind].near,stuff);m.castShadow=m.receiveShadow=m.userData.moves=true;one.add(m);one.position.set(x,0,z);one.rotation.y=yaw;one.scale.setScalar(tall);
  people.add(one);const f={one,x,z,seed:fans.length*1.7};fans.push(f);return f;
 };
 [[-6.6,-7.4,1.1,1],[-7.0,-5.4,1.4,4],[-6.5,-2.9,1.5,1],[-7.3,-2.2,1.35,2],[-6.3,-.3,1.7,1],[-6.9,.9,1.9,5],[-6.2,2.3,2.1,3],[4.9,-9.6,-1.0,1],[5.2,-8.4,-1.2,6],[5.0,-5.2,-1.3,1],[5.6,-4.4,-1.4,0],[5.1,-1.6,-1.8,2]]
  .forEach(([x,z,yaw,kind],i)=>stand(x,z,yaw,kind%kinds.length,.95+.09*((i*.618)%1)));
 // Eduards films from beside the mirror.
 const eduards=stand(-1.22,-1.85,.30,1,1.02);
 let golf=null,door=null,pane=null;
 const inv=new T.Matrix4(),p=v(0,0,0);
 const part=()=>{for(const {actor} of Object.values(men)){actor.group.removeFromParent();actor.dispose?.()}};
 const stage={set,men,legs,beer,loose,fire,mobile,shades,fans,eduards:eduards.one,people,star:[gatis.group,beer.group],
  /** Hangs the scene onto the car where it stands now. */
  fix(matrix){
   set.matrix.copy(matrix);set.matrixWorldNeedsUpdate=true;set.updateMatrixWorld(true);inv.copy(set.matrixWorld).invert();
   for(const f of fans)f.one.position.y=stage.floor(f.x,f.z);
   pane??=lowered(host.seat());
  },
  /** The ground at a place of the scene. */
  floor(x,z){p.set(x,0,z).applyMatrix4(set.matrixWorld);p.y=host.floor(p.x,p.z);return p.applyMatrix4(inv).y},
  door(angle){
   const now=host.golf();if(now!==golf){door?.dispose();door=null;golf=now;if(golf)door=carDoor(golf)}
   door?.open(angle);
  },
  /** Only the people at the roadside stay while the race begins: the actors are far too heavy for it. */
  leave(){door?.dispose();door=null;golf=null;part();for(const o of set.children)o.visible=o===people;eduards.one.visible=false},
  dispose(){door?.dispose();door=null;golf=null;part();set.removeFromParent();for(const o of things)o.traverse(q=>{q.geometry?.dispose();if(q.material&&q.material.map!==shade.map)q.material.map?.dispose();q.material?.dispose()})}
 };
 return stage;
}

const NECK=.078,BELLY=-.022,Yup=v(0,1,0),turnOf=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
const doorWay=keyed([[0,0],[.33,0],[.85,1.12],[26.85,1.12],[27.25,.95],[27.6,0]]);
/** The whole scene at the time `t`. */
export function pose(t,stage){
 const s=shown(t),{men:{gatis,tomass},beer,loose,fire,mobile,shades}=stage,eye=EYE.clone(),here=t<length-.02;
 stage.door(doorWay(s));
 { // --- Gatis
  const {rig,actor}=gatis,[x,z]=where(s),[yaw]=facing(s),[fwd,twist,side]=lean(s),k=low(s),sit=seated(s),walk=pace(s),beat=2*PI*beats(s),sy=Math.sin(yaw),cy=Math.cos(yaw);
  const breath=Math.sin(s*1.9)*.012,shift=.022*walk*Math.cos(beat+.7)+.012*drift(s*.7,7)*(1-walk),high=rig.hipHeight+hipsHigh(s)[0]-.018*walk-.020*walk*Math.cos(beat*2-.5);
  const at=v(x+cy*shift-sy*.30*k,mix(high,SEAT.y+.02,sit),z-sy*shift-cy*.30*k);
  if(sit>0){at.x=mix(at.x,SEAT.x,sit);at.z=mix(at.z,SEAT.z,sit)}
  const e=eyesAt(s),from=k>.5?v(e[0],e[1],e[2]):v(x,1.62,z),d=aimAt(s-.06,eye,.42).sub(from);
  let turn=Math.atan2(d.x,d.z)-yaw;turn-=Math.round(turn/(2*PI))*2*PI;turn=clamp(turn,-1.15,1.15)*.86;
  const chest=turned(yaw+twist+turn*.16-.10*walk*Math.cos(beat),fwd+breath*.6,side-.03*walk*Math.cos(beat)),hips=turned(yaw+.13*walk*Math.cos(beat),fwd*mix(.35,.78,k),side*.5);
  const head=turned(yaw+turn,clamp(-Math.atan2(d.y,Math.hypot(d.x,d.z)),-.5,.75)*.8+nod(s)+.03*walk*Math.cos(beat*2),cocked(s)[0]+.02*drift(s*.8,11)*(1-during(s,16,16.4,21.6,22)));
  const l=leftHand(s),r=rightHand(s);
  over(l,s,4.40,5.05,.10);over(l,s,7.15,7.88,.05);over(r,s,4.4,5.15,.06);r.at[1]+=breath*.25; // breathing lifts what does not lie on the door
  const stand=[feet(1,s),feet(-1,s)].map(f=>sit?{...f,x:mix(f.x,SEAT.x+.05,sit),z:mix(f.z,SEAT.z-.55,sit),lift:f.lift+.22*sit}:f);
  rig.pose({chest,hips,head,at,eyes:{x:e[0],y:e[1]+breath*.3,z:e[2]},held:k,feet:stand,floor:stage.floor,knees:mix(.12,.42,k),left:l,right:r});
  // Eyes jump, they do not glide.
  const [a,b]=rig.towards(aimAt(s,eye,.07));actor.look(clamp(a,-.6,.6)+.012*Math.sin(Math.floor(s*2.3)*12.9),clamp(b,-.4,.4)+.006*Math.sin(Math.floor(s*3.1)*7.7));
  const m=mienAt(s);actor.face({...faceOf('gatis',t,Object.fromEntries(MIEN.map((n,i)=>[n,m[i]*FORCE[i]]))),blink:lids(s)});
  actor.group.visible=here;
 }
 { // --- Tomass in his suit, the hands folded in front of him until there is a beer in it for him
  const {rig,actor}=tomass,[x,z]=TOMASS,yaw=1.25,sy=Math.sin(yaw),cy=Math.cos(yaw),arm=during(s,23.4,23.95,25.4,26.2),back=rise(s,24.12,24.7),sway=.016*drift(s*.45,13);
  const at=(side,up,ahead)=>[x+cy*side+sy*ahead,up,z-sy*side+cy*ahead],to=(side,up,ahead)=>unit([cy*side+sy*ahead,up,-sy*side+cy*ahead]);
  const folded=q=>({at:at(q*.075,.885+(q<0?.022:0),.175+(q<0?.03:0)),pole:at(q*.46,1.08,-.30),f:to(-q*.72,-.68,.12),palm:to(0,-.15,-1),curl:[.3,.42,.46,.5,.5]});
  const take={at:round([mix(GIVE[0],GIVE[0]-.13,back),GIVE[1]+.05*back,mix(GIVE[2],GIVE[2]-.05,back)],...TOOK),pole:at(-.6,.7,-.3),f:TOOK[0],palm:TOOK[1],curl:mix(.12,.6,rise(s,23.98,24.10))};
  const look=s<23?v(-1.2,1.35,-.1):s<24.3?v(-2.9,1.2,-2.2):eye,d=look.clone().sub(v(x,1.6,z));
  const plant=a=>({x:x+cy*.12*a,z:z-sy*.12*a+(a>0?.05:-.03),yaw:yaw+a*.2,lift:0,roll:0});
  rig.pose({chest:turned(yaw+.04*drift(s*.4,14),-.03+Math.sin(s*1.6)*.008+.10*arm,.02),hips:turned(yaw,0,sway*1.5),head:turned(mix(yaw,Math.atan2(d.x,d.z),.8),clamp(-Math.atan2(d.y,Math.hypot(d.x,d.z)),-.4,.4)-.05,.05),
   at:v(x+cy*sway,rig.hipHeight-.012,z-sy*sway),held:0,feet:[plant(1),plant(-1)],floor:stage.floor,left:folded(1),right:fix(folded(-1),take,arm)});
  const [a,b]=rig.towards(look);actor.look(clamp(a,-.5,.5),clamp(b,-.3,.3));
  actor.face({...faceOf('tomass',t,{smile:.35+.2*arm,squint:.3,press:.1,sneer:.15}),blink:Math.max(0,1-Math.abs(((s+1.3)%3.7)-.08)/.08)});
  actor.group.visible=here;
 }
 const G=gatis.rig;
 { // --- the beer
  const tip=v(0,1,0),got=1.28,[yaw]=facing(s),loosely=pace(s)*(1-rise(s,4.55,5.2)),passed=s>=HANDOVER;
  if(s<got){beer.group.position.set(-3.86,.70,-5.55);tip.set(.9,.35,-.2)}
  else{
   tip.set(Math.sin(yaw)*.22*loosely,1,Math.cos(yaw)*.22*loosely);
   // Tilted towards the lighter while the cap goes.
   const open=during(s,8.9,9.4,10.15,10.7);tip.x-=.10*open;tip.z-=.18*open;tip.normalize();
   beer.group.position.copy((passed?tomass.rig:G).grip('Right',.085,.040)).addScaledVector(tip,-mix(NECK,BELLY,rise(s,4.55,5.2)));
  }
  beer.group.quaternion.setFromUnitVectors(Yup,tip.normalize());beer.group.visible=here;
  // The cap flies up, turns over and drops into the pocket of the door.
  const off=10.08,land=10.56,top=v(0,.1195,0).applyQuaternion(beer.group.quaternion).add(beer.group.position);
  beer.cap.visible=s<off;loose.visible=s>=off&&s<land+.02;
  if(loose.visible){const u=(s-off)/(land-off);loose.position.lerpVectors(top,POCKET,u);loose.position.y+=1.0*u*(1-u);loose.rotation.set(u*15,u*4,u*9)}
 }
 { // --- the lighter: on the dashboard, in his hand, in the player's lap
  const f=fire.group,took=7.92,gone=11.08,land=11.38,lying=turnOf(-PI/2,0,.55);f.visible=here;
  if(s<took){f.position.copy(DASH);f.quaternion.copy(lying)}
  else if(s<gone){f.position.copy(G.grip('Left',.108,.026,.004));f.quaternion.copy(lying).slerp(G.turn('Left').multiply(turnOf(-PI/2,0,PI/2)),rise(s,took,took+.2))}
  else{const u=clamp((s-gone)/(land-gone));f.position.lerpVectors(v(-.60,1.07,-.03),LAP,u);f.position.y+=.42*u*(1-u);f.quaternion.copy(turnOf(-PI/2+u*PI*2,u*.6,.7+u*2.2))}
  shades[0].visible=s<took+.1;shades[0].position.set(DASH.x+.004,DASH.y-.0062,DASH.z+.004);shades[0].rotation.y=.55;
  shades[1].visible=s>5&&s<7.2||s>11.85&&s<12.7||s>15.1&&s<22.1;shades[1].position.set(-.765,SILL+.004,-.27);shades[1].rotation.y=PI/2;
  stage.legs.visible=s>11&&s<12.3;
  shades[2].visible=s>=land&&here;shades[2].position.set(LAP.x,LAP.y-.008,LAP.z);
 }
 // --- those who watch
 for(const {one,seed} of stage.fans){one.rotation.z=.018*drift(s*.8,seed);one.rotation.x=.012*drift(s*1.1,seed+1)}
 // Eduards holds his phone into the picture and is gone when the player looks there again.
 const held=during(s,2.5,3.2,4.65,5.2);stage.eduards.visible=s<6.95;mobile.visible=held>0;
 mobile.position.set(-1.03+.006*drift(s*1.6,21),1.285+.005*drift(s*1.3,22)-.10*(1-held),mix(-1.45,-1.22,held));mobile.rotation.set(.02,PI+.62+.02*drift(s,23),.03);
}
