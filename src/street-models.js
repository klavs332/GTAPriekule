// The shapes of street-life.js, made of boxes and rods. Metres, foot at y=0, front towards +z.
// A pole carries its wires at the heights in `lines`: [to the side, height].
import * as T from 'three';
import {kit} from './instances.js';
import {festive} from './season.js';
import {splitLog} from './yard-more.js';
import {level,ultra} from './device.js';
import {BOARD,CONCRETE,LOG,PAINT,PLAIN,ZINC} from './street-surface.js';

const phone=level!=='full',TAU=Math.PI*2,steel=0x7d868a,dark=0x3d4549,plank=0x86664a,grey=0x8b8374,concrete=0xaaa79d,white=0xece8dc;
// Round things get more sides on a strong computer.
const round=(r,R,h,n=8)=>new T.CylinderGeometry(r,R,h,ultra?Math.round(n*1.8):n);
export const lines={wood:[[-.25,8.12],[.25,7.87],[-.25,7.55],[.25,7.3]],concrete:[[.17,7.95]]};

/** A pin insulator of white porcelain on its hook, `u` to the side of the pole at the height `y`. */
function insulator(k,u,y,z=0){
 const s=Math.sign(u);
 if(phone){k.rod(.012,[0,y-.12,z],[u,y-.1,z],dark,4).rod(.012,[u,y-.12,z],[u,y-.03,z],dark,4);return k.add(round(.026,.045,.1,7),0xe4e6df,[u,y-.01,z])}
 // The hook is one bent bar: out of the wood, down a little and up into the bell.
 k.as(PAINT);const bend=[[s*.06,y-.10],[u-s*.045,y-.105],[u-s*.012,y-.088],[u,y-.05],[u,y-.015]];
 for(let i=1;i<bend.length;i++)k.rod(.0095,[...bend[i-1],z],[...bend[i],z],0x3a3d3c,5);
 k.as(PLAIN).add(round(.034,.047,.045,9),0xe6e7e0,[u,y-.03,z]).add(round(.024,.031,.03,9),0xdadbd3,[u,y+.007,z]).add(round(.031,.026,.022,9),0xe9eae4,[u,y+.032,z]);
 return k.as();
}
/** The yellow triangle with a flash that every pole and transformer carries. */
function danger(k,x,y,z,size=.1){
 if(phone)return k.add(new T.CylinderGeometry(size,size,.012,3),0xf0c419,[x,y,z],[Math.PI/2,0,0]);
 k.as(PLAIN).add(new T.CylinderGeometry(size*1.14,size*1.14,.006,3),0x1b1c1a,[x,y,z-.002],[Math.PI/2,0,0]).add(new T.CylinderGeometry(size,size,.009,3),0xe9bd1d,[x,y,z],[Math.PI/2,0,0]);
 const f=size*.5;
 return k.box(f*.28,f*.75,.004,0x1b1c1a,[x+f*.1,y+f*.42,z+.006],[0,0,-.35]).box(f*.28,f*.8,.004,0x1b1c1a,[x-f*.06,y-f*.2,z+.006],[0,0,-.35]).box(f*.5,f*.18,.004,0x1b1c1a,[x+f*.02,y+f*.1,z+.006],[0,0,.25]).as();
}
/** A tarred pole tied to a concrete stub, with insulators on iron hooks. */
function pole({strut=0,transformer=false}={}){
 const k=kit().as(LOG).add(round(.085,.125,8.1),0x7b7263,[0,4.3,0],[0,0,0],.8).as(CONCRETE).box(.2,1.75,.17,concrete,[.17,.82,0],[0,0,0],.75).as();
 for(const y of [.62,1.42])if(phone)k.box(.42,.05,.31,0x4c4a45,[.07,y,0]);else{
  // Three turns of thick wire, twisted tight.
  k.as(ZINC);for(let i=0;i<3;i++)k.box(.40,.010,.285,0x5c5a55,[.075,y+i*.017,0]);k.rod(.011,[.07,y-.01,.142],[.07,y+.05,.150],0x5c5a55,4);k.as();
 }
 for(const [u,y] of lines.wood)insulator(k,u,y);
 if(!phone)k.as(ZINC).add(round(.088,.094,.05,8),0x868c8d,[0,8.35,0]).as(PLAIN).box(.105,.15,.008,0xe6e3d6,[0,2.55,.108],[-.005,0,0]).box(.06,.02,.004,0x2a2c2b,[0,2.585,.113]).box(.045,.02,.004,0x2a2c2b,[-.005,2.545,.113]).as();
 if(strut)k.as(LOG).rod(.085,[0,-.1,strut],[0,6.3,.06],0x756c5e,7).as().box(.24,.12,.3,0x4c4a45,[0,6.22,.08]);
 if(transformer){
  k.as(PAINT).box(.12,.1,1.1,dark,[.12,4.1,0]).box(.12,.1,1.1,dark,[.86,4.13,0]).box(.74,.95,.62,0x8c9895,[.55,4.68,0],[0,0,0],.8).box(.8,.06,.68,0x717d7b,[.55,5.18,0]);
  const fins=phone?5:9;for(let i=0;i<fins;i++)k.box(phone?.07:.022,.75,.76,0x7d8a87,[.23+i*.64/(fins-1),4.66,0]);
  if(!phone){k.rod(.05,[.25,5.32,.0],[.25,5.32,.0001],0x7d8a87).rod(.095,[.34,5.36,-.26],[.34,5.36,.26],0x87938f,8).rod(.02,[.34,5.2,.12],[.34,5.32,.12],0x7d8a87,5).box(.18,.12,.01,0xd8d8cf,[.62,4.85,.385]);for(const z of [-.45,.45])k.rod(.02,[.0,3.6,z*.5],[.86,4.1,z],dark,5)}
  for(const z of [-.2,0,.2]){k.as(PLAIN).rod(.03,[.55,5.18,z],[.55,5.42,z],0x6b4436,6);if(!phone)for(const y of [5.25,5.32,5.39])k.add(round(.045,.05,.016,8),0x7a4d3c,[.55,y,z]);k.as().rod(.012,[.55,5.42,z],[z<0?-.25:.25,7.3,0],dark,3)}
  k.as(PAINT).box(1.5,.08,.09,0x5b6260,[0,6.35,0]);
  for(const x of [-.6,0,.6]){k.as(PLAIN).rod(.03,[x,6.38,0],[x,6.6,0],0x6b4436,6);if(!phone)for(const y of [6.43,6.5,6.57])k.add(round(.045,.05,.016,8),0x7a4d3c,[x,y,0])}
  k.as();danger(k,0,2.1,.125,.12);
 }
 return k.done();
}
export const poleWood=()=>pole();
export const poleStrut=()=>pole({strut:2.3});
export const poleTransformer=()=>pole({transformer:true});
export const poleFar=()=>kit().as(LOG).add(round(.09,.13,8.2,4),0x7b7263,[0,4.1,0]).box(.5,.5,.05,0x8d8b83,[0,7.7,0]).done();
/** The square, tapering concrete pole of the seventies with one bundled cable. */
export function poleConcrete(){
 const k=kit().as(CONCRETE).add(new T.CylinderGeometry(.11,.17,8.4,4,1).rotateY(Math.PI/4),concrete,[0,4.1,0],[0,0,0],.82).as();
 if(phone)k.box(.09,.09,.3,dark,[.11,7.98,0]).rod(.02,[.1,7.95,0],[.2,7.95,0],dark,5);
 else{
  // Steel band, hook and the plastic clamp that holds the bundle.
  for(const y of [7.86,8.06])k.as(ZINC).box(.185,.022,.185,0x8b9294,[0,y,0]);
  k.box(.045,.26,.09,0x7d8486,[.105,7.96,0]).rod(.0105,[.12,8.0,0],[.17,8.0,0],0x6f7678,5).as(PLAIN).box(.05,.1,.15,0x1d2021,[.17,7.94,0]).rod(.021,[.17,7.95,-.14],[.17,7.95,.14],0x1d2021,6);
  // The slots for climbing irons run up two of its sides.
  k.as(CONCRETE);for(let i=0;i<9;i++)k.box(.05,.26,.006,0x7f7c73,[0,2.9+i*.55,.131-i*.0036]);k.as();
  k.as(PAINT).rod(.006,[-.09,.02,-.125],[-.062,7.7,-.085],0x6a6f70,4).as();
 }
 k.as(PLAIN).box(.13,.17,.012,0xe4e1d3,[0,2.3,phone?.155:.139]).as();
 return danger(k,0,1.95,phone?.165:.146,.1).done();
}
export const concreteFar=()=>kit().add(round(.11,.17,8.3,4),concrete,[0,4.1,0]).done();

export function bench(){
 const k=kit(),slat=phone?0:.012;
 for(const x of [-.72,.72]){
  k.as(CONCRETE).box(.09,.44,.42,concrete,[x,.2,.02],[0,0,0],.7);if(!phone)k.box(.13,.06,.48,0x9c998e,[x,.03,.02],[0,0,0],.7);
  k.as(PAINT).box(.06,.5,phone?.05:.012,dark,[x,.66,phone?-.23:-.245],[-.17,0,0]);
 }
 k.as(BOARD);
 for(let i=0;i<4;i++)k.box(1.85+slat*(i%2),.04,.095,i%2?plank:0x7c5d43,[slat*(i-1.5)*.4,.45,-.13+i*.108]);
 for(let i=0;i<3;i++)k.box(1.85,.095,.03,i%2?plank:0x7c5d43,[slat*(1-i)*.5,.6+i*.115,-.215-i*.02],[-.17,0,0]);
 // Coach bolts through every board.
 if(ultra){k.as(ZINC);for(const x of [-.72,.72]){for(let i=0;i<4;i++)k.add(new T.CylinderGeometry(.011,.013,.006,8),0x83898b,[x,.472,-.13+i*.108]);for(let i=0;i<3;i++)k.add(new T.CylinderGeometry(.011,.013,.006,8),0x83898b,[x,.6+i*.115,-.199-i*.02],[1.4,0,0])}}
 return k.done();
}
export const benchFar=()=>kit().box(1.85,.09,.44,plank,[0,.43,.02]).box(1.85,.32,.05,plank,[0,.71,-.23]).box(1.5,.4,.3,0x6c6a62,[0,.18,.02]).done();
export function bin(){
 const k=kit().as(CONCRETE).add(round(.24,.2,.62,8),concrete,[0,.3,0],[0,0,0],.72);
 if(phone)return k.add(round(.25,.25,.05,8),0x8f8c83,[0,.62,0]).as(PLAIN).add(round(.2,.2,.02,8),0x1f2325,[0,.641,0]).done();
 // Washed gravel with ribs, and a zinc can hanging in it.
 const n=ultra?20:10;for(let i=0;i<n;i++){const a=i/n*TAU;k.box(.026,.5,.03,0x9d9a90,[Math.sin(a)*.222,.33,Math.cos(a)*.222],[.063,a,0],.75)}
 k.add(round(.262,.255,.055,10),0x99958a,[0,.61,0]).add(round(.23,.24,.04,10),0x8b887e,[0,.02,0]);
 return k.as(ZINC).add(new T.TorusGeometry(.2,.011,5,ultra?22:12).rotateX(Math.PI/2),0x80878a,[0,.642,0]).as(PLAIN).add(round(.195,.195,.01,10),0x16191a,[0,.639,0]).done();
}
/** A steel bin on a post, by the stops. */
export function binPost(){
 return kit().rod(.026,[0,0,-.17],[0,1.05,-.17],dark,6).add(round(.19,.16,.52,9),0x3c5a45,[0,.6,0],[0,0,0],.8)
  .add(round(.2,.2,.03,9),0x30493a,[0,.86,0]).add(round(.165,.165,.015,9),0x1c2022,[0,.876,0]).done();
}
/** The yellow letter box. */
export function letterBox(){
 const k=kit(),yellow=0xf0b70f;
 if(phone)return k.rod(.035,[0,0,0],[0,1.05,0],0x55595a,6).box(.44,.6,.3,yellow,[0,1.33,0],[0,0,0],.92).box(.48,.05,.35,0xd99f0a,[0,1.655,.01]).box(.3,.028,.012,0x2a2414,[0,1.5,.152]).box(.24,.14,.01,0xf6f2e4,[0,1.26,.152]).done();
 k.as(CONCRETE).add(round(.12,.14,.1,10),concrete,[0,.0,0]).as(PAINT).rod(.032,[0,0,0],[0,1.1,0],0x4d5152,8);
 // A sheet steel box with a rounded roof that keeps the rain off the slot.
 k.box(.42,.52,.28,yellow,[0,1.33,0],[0,0,0],.93);
 k.add(new T.CylinderGeometry(.152,.152,.44,ultra?22:12,1,false,0,Math.PI).rotateZ(Math.PI/2).scale(1,.62,1),0xe8ae0c,[0,1.588,.004]);
 k.box(.31,.022,.02,0x201c12,[0,1.505,.139]).box(.34,.012,.045,0xd9a00b,[0,1.527,.155],[.35,0,0]).box(.40,.40,.008,0xf3bd18,[0,1.27,.143]);
 k.as(PLAIN).box(.2,.13,.006,0xf4f1e6,[0,1.29,.149]);for(let i=0;i<4;i++)k.box(i?.15:.09,i?.006:.012,.004,0x3c3a33,[i?0:-.03,1.33-i*.024,.153]);
 k.as(ZINC).add(new T.CylinderGeometry(.013,.013,.012,10).rotateX(Math.PI/2),0x8d9496,[.155,1.2,.149]);
 for(const y of [1.12,1.45])k.box(.012,.05,.02,0xb98709,[-.205,y,.14]);
 return k.done();
}
/** The letter boxes of a whole staircase, or of the farms at the end of a road, under a small roof. */
export function boxRow(){
 const k=kit();
 for(const x of [-.86,.86])k.box(.07,1.62,.07,0x5d5145,[x,.8,-.05]);
 k.box(1.9,.74,.03,0x6a5d4e,[0,1.14,-.1]).box(2.06,.035,.46,0x59463a,[0,1.62,.03],[.12,0,0]);
 const tones=[0x4d6272,0x7b4238,0x4a6a55,0x6d6f6d,0x35505f,0x8a6d3d];
 for(let j=0;j<2;j++)for(let i=0;i<6;i++){
  const x=-.72+i*.288,y=.96+j*.36,c=tones[(i*5+j*3)%6];
  k.as(PAINT).box(.26,.32,.17,c,[x,y,.01],[0,0,0],.85);if(!phone)k.box(.236,.296,.008,c,[x,y,.097]).as(ZINC).box(.018,.022,.012,0x9aa0a1,[x+.09,y-.02,.1]).as(PAINT);
  k.box(.17,.014,.008,0x1b1f21,[x,y+.1,.098]).box(.055,.045,.008,white,[x-.06,y+.02,.098]);
 }
 return k.done();
}
export function noticeBoard(){
 const k=kit();
 for(const x of [-.78,.78])k.box(.09,2.15,.09,0x5a4534,[x,1.05,0]);
 k.box(1.5,1.06,.05,0x7a5f47,[0,1.42,0]);
 for(const s of [-1,1])k.box(1.95,.035,.34,0x4c3b2f,[0,2.2,s*.13],[s*.5,0,0]);
 const papers=[[-.52,1.62,.27,.37,0xf3efdf],[-.17,1.6,.29,.41,0xe9d89a],[.21,1.64,.3,.3,0xf6f4ec],[.56,1.58,.25,.36,0xc9dbe4],[-.5,1.16,.3,.21,0xf4f1e6],[-.1,1.13,.21,.29,0xe8b8a4],[.23,1.2,.3,.42,0xf5f2e8],[.57,1.13,.22,.3,0xf1ecd6]];
 for(const [i,[x,y,w,h,c]] of papers.entries()){
  k.box(w,h,.008,c,[x,y,.03],[0,0,(i%3-1)*.025]);
  k.box(w*.72,.03,.004,i%2?0x7a2f2c:0x2f4a5e,[x,y+h*.33,.036]);
  for(let j=0;j<3;j++)k.box(w*.66,.009,.004,0x77736b,[x,y+h*(.12-j*.15),.036]);
 }
 return k.done();
}
/** Bent tubes, a metre and a half of them. */
export function bikeRack(bikes=false){
 const k=kit();
 for(const z of [-.2,.2])k.rod(.02,[-1.05,.03,z],[1.05,.03,z],steel,5);
 for(let i=0;i<5;i++){
  const x=-.9+i*.45;
  for(const z of [-.2,.2])k.rod(.016,[x,.02,z],[x,.55,z*.8],steel,5);
  k.rod(.016,[x,.55,-.16],[x,.55,.16],steel,5);
 }
 if(bikes)for(const [x,c] of [[-.68,0x7c2b2a],[.68,0x2f5872]]){
  for(const z of [-.18,.88])k.add(new T.TorusGeometry(.32,.018,4,14).rotateY(Math.PI/2),0x24282a,[x,.34,z]).add(round(.03,.03,.09,5).rotateZ(Math.PI/2),steel,[x,.34,z]);
  const bar=(a,b,r=.016)=>k.rod(r,[x,...a],[x,...b],c,5);
  bar([.34,.88],[.82,.7]);bar([.8,.7],[.3,.36]);bar([.3,.36],[.78,.22]);bar([.74,.7],[.74,.24]);bar([.34,.88],[.3,.36],.012);bar([.74,.24],[.34,.88],.012);bar([.62,.02],[.34,-.18],.013);bar([.77,.66],[.62,.02],.013);
  k.rod(.012,[x-.24,.93,.02],[x+.24,.93,.02],dark,4).rod(.013,[x,.62,.02],[x,.93,.02],steel,4).box(.13,.05,.24,0x201d1b,[x,.88,.72]).rod(.013,[x,.76,.7],[x,.87,.72],steel,4);
 }
 return k.done();
}
export const bikeRackUsed=()=>bikeRack(true);
export function cabinet(){
 const k=kit().as(CONCRETE).box(1.02,.16,.4,0x8a867c,[0,.06,0]).as(PAINT).box(.96,1.12,.34,0x9aa39b,[0,.7,0],[0,0,0],.85).box(1.03,.05,.42,0x848d86,[0,1.28,0]).as();
 if(phone){k.box(.008,1.02,.01,0x5d655f,[0,.7,.172]).box(.03,.14,.03,dark,[.07,.74,.18]);for(const x of [-.25,.25])for(let j=0;j<3;j++)k.box(.26,.012,.008,0x6f7871,[x,1.08+j*.035,.172]);return k.box(.13,.1,.008,0xe8c62e,[-.3,.88,.174]).done()}
 k.as(PAINT).box(1.0,.03,.38,0x8f988f,[0,1.315,0]);
 for(const s of [-1,1]){
  // Two doors with pressed ribs, hinges and rows of slots under the roof.
  k.box(.455,1.04,.018,0x9da69e,[s*.235,.7,.176]).box(.36,.5,.008,0x949d95,[s*.235,.55,.188]);
  for(let j=0;j<6;j++)k.box(.28,.008,.012,0x5b635d,[s*.235,1.03+j*.024,.186]);
  for(const y of [.32,1.08])k.as(ZINC).rod(.011,[s*.468,y-.05,.186],[s*.468,y+.05,.186],0x858c8b,6).as(PAINT);
 }
 k.as(PLAIN).box(.026,.13,.014,0x23282a,[.045,.74,.192]).box(.018,.1,.016,0x3a4042,[.045,.76,.204]).as();
 danger(k,-.3,.86,.196,.075);
 // Somebody has stuck up a notice, half of it is torn away.
 return k.as(PLAIN).box(.21,.16,.003,0xd9d6c8,[.27,.62,.194],[0,0,.03]).box(.15,.018,.003,0x7c3a34,[.27,.665,.196],[0,0,.03]).done();
}
/** A red plate that shows where the hydrant is. */
export function hydrant(){
 const k=kit().as(ZINC).rod(.024,[0,-.05,0],[0,1.9,0],steel,8).as(PLAIN),red=0xb9242b;
 if(!phone){k.add(round(.027,.027,.02,8),0x2b2f31,[0,1.905,0]).as(CONCRETE).add(round(.1,.12,.09,10),concrete,[0,.0,0]).as(ZINC);for(const y of [1.63,1.85])k.box(.07,.022,.062,0x747b7e,[0,y,.004]);k.as(PLAIN)}
 k.box(.3,.3,.008,red,[0,1.74,.034]).box(.272,.272,.004,white,[0,1.74,.039]).box(.252,.252,.004,red,[0,1.74,.042]);
 // H 100 and the distances to the lid.
 for(const x of [-.092,-.044])k.box(.016,.088,.004,white,[x,1.785,.0455]);k.box(.04,.016,.004,white,[-.068,1.785,.0455]);
 for(const [x,w] of [[.005,.012],[.045,.028],[.09,.028]])k.box(w,.084,.004,white,[x,1.785,.0455]);for(const x of [.045,.09])k.box(.010,.052,.004,red,[x,1.785,.0475]);
 k.box(.2,.008,.004,white,[0,1.722,.0455]).box(.008,.07,.004,white,[0,1.682,.0455]);
 for(const [x,y] of [[-.052,1.69],[.05,1.69]])k.box(.05,.034,.004,white,[x,y,.0455]);
 return k.done();
}
export function stone(){
 const g=new T.IcosahedronGeometry(.23,1),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=1+.16*Math.sin(x*17+y*9)+.1*Math.cos(z*21);p.setXYZ(i,x*s*1.1,y*s*.78,z*s*.92)}
 g.computeVertexNormals();return kit().add(g,0xf1efe6,[0,.1,0],[0,0,0],.62).done();
}
/** Split birch and alder under a sheet of roofing. */
export function firewood(){
 const k=kit();let n=7;const r=()=>(n=(n*16807)%2147483647)/2147483647;
 k.box(2.2,1.02,.42,0x4a382a,[0,.62,0],[0,0,0],.7);
 for(let j=0;j<7;j++)for(let i=0;i<13;i++){
  const c=[0xc9a878,0xb99263,0xd3b88c,0xa87f55][Math.floor(r()*4)],w=.075+r()*.02,x=-1.02+i*.17+(j%2)*.05,y=.17+j*.15;
  if(ultra)splitLog(k,x,y,.23+.05*r(),w*1.12,r,c);
  else k.add(new T.CircleGeometry(w,5),c,[x,y,.225],[0,0,r()*3]); // only the cut ends that face away from the wall
 }
 for(const x of [-1.15,1.15])k.box(.07,1.35,.07,0x6c5a46,[x,.64,0]);
 for(const z of [-.16,.16])k.box(2.3,.07,.08,0x6c5a46,[0,.05,z]);
 return k.box(2.55,.025,.72,0x757a7a,[0,1.3,.02],[.1,0,0]).done();
}
export const firewoodFar=()=>kit().box(2.3,1.15,.45,0xa07d57,[0,.62,0],[0,0,0],.7).box(2.55,.03,.72,0x757a7a,[0,1.3,.02],[.1,0,0]).done();
export function well(){
 const k=kit().add(round(.58,.6,.95,14),concrete,[0,.42,0],[0,0,0],.68).add(round(.6,.6,.05,14),plank,[0,.92,0]);
 for(const s of [-1,1]){
  k.box(.09,2,.09,0x5d4a3a,[s*.68,.98,0]);
  k.box(1.75,.035,.72,0x6d4a3c,[0,2.12,s*.27],[s*.72,0,0]);
 }
 k.rod(.075,[-.66,1.35,0],[.66,1.35,0],grey,8).rod(.015,[.68,1.35,0],[.9,1.35,0],dark,4).rod(.015,[.9,1.35,0],[.9,1.08,0],dark,4);
 k.rod(.008,[.12,1.33,.07],[.12,1.18,.07],0x3b3a36,3).add(round(.13,.1,.24,9),0x8f9698,[.12,1.06,.07]);
 return k.done();
}
/** Where the milk churns of a farm waited for the lorry. */
export function milkStand(){
 const k=kit();
 for(const x of [-.62,.62])for(const z of [-.32,.32])k.box(.1,.75,.1,0x6e6354,[x,.35,z]);
 for(let i=0;i<5;i++)k.box(1.5,.045,.155,i%2?grey:0x7d7566,[0,.75,-.33+i*.165]);
 for(const x of [-.32,.12]){
  k.add(round(.16,.17,.46,10),0xa9aeb0,[x,1,0]).add(round(.1,.16,.1,10),0x9ca1a3,[x,1.28,0]).add(round(.115,.115,.05,10),0xb7bcbd,[x,1.35,0]);
  k.rod(.012,[x-.2,1.12,0],[x-.2,1.26,0],steel,4).rod(.012,[x+.2,1.12,0],[x+.2,1.26,0],steel,4);
 }
 return k.done();
}
/** A stork's nest on its own pole, with the pair at home in summer. */
export function nest(){
 const k=kit().add(round(.1,.14,8.4,8),0x7b7263,[0,4.1,0],[0,0,0],.8).box(1.1,.06,.1,grey,[0,8.3,0]).box(.1,.06,1.1,grey,[0,8.36,0]);
 k.add(round(.78,.5,.42,12),0x5f5040,[0,8.58,0],[0,0,0],.7).add(round(.62,.7,.1,12),0x86744f,[0,8.83,0]);
 let n=5;const r=()=>(n=(n*16807)%2147483647)/2147483647;
 for(let i=0;i<34;i++){const a=r()*TAU,h=8.45+r()*.36,R=.62+r()*.16,t=a+.9+r()*.7;k.rod(.012,[Math.cos(a)*R,h,Math.sin(a)*R],[Math.cos(t)*(R+.08),h+r()*.1,Math.sin(t)*(R+.08)],i%3?0x55473a:0x74644f,3)}
 if(!festive)for(const [x,z,turn] of [[-.2,.1,.5],[.28,-.12,-1.2]]){
  const c=Math.cos(turn),s=Math.sin(turn),at=(f,y,o=0)=>[x+s*f+c*o,8.87+y,z+c*f-s*o];
  const body=new T.IcosahedronGeometry(.17,1).scale(.85,.8,1.75);
  k.add(body,0xf4f2ea,at(0,.62),[0,turn,0]).add(new T.IcosahedronGeometry(.12,1).scale(1.35,.7,2.1),0x1f2124,at(-.17,.61),[0,turn,0]);
  for(const o of [-.06,.06])k.rod(.012,at(.02,0,o),at(0,.52,o),0xc6452c,4);
  k.rod(.045,at(.2,.68),at(.28,1.02),0xf4f2ea,6).add(new T.IcosahedronGeometry(.07,1),0xf4f2ea,at(.3,1.05)).rod(.014,at(.34,1.05),at(.62,.99),0xc6452c,4);
 }
 return k.done();
}
/** A town transformer: rendered walls, steel doors and a yellow warning. */
export function kiosk(){
 const k=kit().box(2.75,.3,2.35,0x86837a,[0,.05,0]).box(2.6,2.35,2.2,0xd8d2c0,[0,1.35,0],[0,0,0],.84).box(2.95,.16,2.55,0x6d6b66,[0,2.6,0]);
 for(const x of [-.58,.58]){
  k.box(1.02,1.85,.05,0x6b7d74,[x,1.2,1.11]);
  for(let j=0;j<5;j++)k.box(.7,.03,.02,0x52625a,[x,1.72+j*.06,1.14]);
  k.add(new T.CylinderGeometry(.14,.14,.014,3),0xf0c419,[x,1.35,1.142],[Math.PI/2,0,0]);
 }
 k.box(.05,.16,.05,dark,[.08,1.15,1.15]);
 for(const s of [-1,1])for(let j=0;j<5;j++)k.box(.02,.04,.7,0x777a72,[s*1.31,1.7+j*.08,0]);
 return k.done();
}
/** The state flag on a slanting staff beside the door of a public house. The wall is at z=0. */
export function flag(){
 const k=kit().box(.1,.3,.05,dark,[0,0,.02]).rod(.017,[0,0,.03],[0,1.75,1.05],0xd8d5cb,6).add(new T.IcosahedronGeometry(.035,0),0xc9a64a,[0,1.77,1.06]);
 const cloth=(y0,y1,c)=>{ // hangs from the staff in folds
  const g=new T.BufferGeometry(),p=[],n=7,at=(i,t)=>{const u=i/n*.95,z=.98-u*.18+t*.0,drop=.1+u*.55;return [.05*Math.sin(u*9+t*2)*(.3+u),1.66-u*.32-drop*.35-t*.62,z-u*.52]};
  for(let i=0;i<n;i++){const a=at(i,y0),b=at(i+1,y0),d=at(i,y1),e=at(i+1,y1);p.push(...a,...d,...b,...b,...d,...e)}
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();k.add(g,c);
 };
 cloth(0,.4,0x8f2634);cloth(.4,.6,0xf3f0e8);cloth(.6,1,0x8f2634);
 return k.done();
}
/** A small open waiting shed of boards for the stops out of town. */
export function shed(){
 const k=kit().box(3.1,.14,1.75,concrete,[0,.02,0]);
 for(let i=0;i<15;i++)k.box(.185,1.95,.03,[0x7d8f78,0x748670,0x869880][i%3],[-1.33+i*.19,1.15,-.72],[0,0,0],.82);
 for(const s of [-1,1]){
  for(let i=0;i<6;i++)k.box(.03,1.95,.185,[0x748670,0x7d8f78][i%2],[s*1.38,1.15,-.6+i*.19],[0,0,0],.82);
  k.box(.09,2.25,.09,white,[s*1.38,1.2,.6]).box(.09,2.1,.09,white,[s*1.38,1.15,-.72]);
 }
 k.box(3.25,.06,2,0x6b4a40,[0,2.36,-.02],[-.09,0,0]).box(3.25,.12,.04,white,[0,2.42,.98]);
 for(const x of [-.9,.9])k.box(.08,.42,.3,0x5d5145,[x,.28,-.5]);
 for(let i=0;i<3;i++)k.box(2.5,.04,.12,plank,[0,.51,-.62+i*.13]);
 return k.done();
}
/** Three metres of a grazing fence: a round post and two rails. */
export function paddock(){
 const k=kit().add(round(.06,.07,1.3,6),0x82796a,[-1.5,.55,0]);
 for(const [y,t] of [[.55,.012],[1,-.01]])k.rod(.042,[-1.6,y,.06],[1.6,y+t,.06],0x91887a,5);
 return k.done();
}
/** A folding board in front of a shop: a chalked list between two pine frames. */
export function sandwichBoard(){
 const k=kit(),lean=.2;
 for(const s of [-1,1]){
  // One leaf, leaning on the other at the top.
  const at=(u,h,d=0)=>[u,h*Math.cos(lean),s*(.24-h*Math.sin(lean)+d)],turn=[-s*lean,0,0];
  k.as(BOARD);for(const u of [-.3,.3])k.box(.045,1.12,.026,0xa77f50,at(u,.56),turn);
  for(const h of [.16,1.09])k.box(.6,.05,.026,0xa77f50,at(0,h),turn);
  k.as(PLAIN).box(.56,.88,.012,0x23292a,at(0,.625),turn);
  if(phone)continue;
  const out=.0085;
  k.box(.34,.05,.003,0xd9c46a,at(0,.98,out),turn);
  for(const [i,w] of [.38,.30,.42,.26,.35].entries())k.box(w,.016,.003,0xd6d9d4,at((w-.44)/2+.005,.86-i*.095,out),turn).box(.05,.016,.003,i%2?0xe08f86:0xd6d9d4,at(.215,.86-i*.095,out),turn);
  for(const [u,h,q] of [[-.1,.32,.05],[.1,.33,.045]])k.add(new T.CircleGeometry(q,10).rotateX(-s*lean).rotateY(s>0?0:Math.PI),u<0?0xdd8f7c:0x8fbf8a,at(u,h,out+.002));
 }
 return k.as(ZINC).rod(.004,[-.28,.42,-.15],[-.28,.42,.15],0x8a9093,4).done();
}
/** A round concrete tub with what the town plants in it. */
export function flowerTub(){
 const n=phone?9:ultra?26:14,k=kit().as(CONCRETE).add(new T.CylinderGeometry(.42,.31,.46,n,1),0xa5a197,[0,.23,0],[0,0,0],.75).add(new T.TorusGeometry(.41,.035,phone?4:7,n).rotateX(Math.PI/2),0xb1ada2,[0,.455,0]).as(PLAIN).add(new T.CircleGeometry(.39,n).rotateX(-Math.PI/2),festive?0x6f655a:0x3a2e23,[0,.44,0]);
 if(!phone)for(let i=0;i<12;i++){const a=i/12*TAU;k.as(CONCRETE).box(.055,.3,.02,0x979388,[Math.sin(a)*.362,.23,Math.cos(a)*.362],[.235,a,0])}
 const spruce=festive,leaves=phone?14:ultra?120:46;k.as(PLAIN);
 for(let i=0;i<leaves;i++){
  const a=i*2.39996,t=(i+.5)/leaves,d=.4*Math.sqrt(t),x=Math.cos(a)*d,z=Math.sin(a)*d,h=.46+(.24-.16*t)*(.75+.5*(i*.618%1));
  if(spruce)k.box(.012,.26,.03,[0x31452f,0x3c5236,0x2b3d2c][i%3],[x*.8,h-.04,z*.8],[z*1.4,a,-x*1.4]);
  else{
   const w=.05+.03*(i*.37%1);k.add(new T.CircleGeometry(w,5).scale(.62,1,1).rotateX(-1.1+.5*(i*.71%1)),[0x4b6e31,0x5d8239,0x3f5e2b][i%3],[x,h,z],[0,a,0]);
   if(i%3===0)k.add(new T.CircleGeometry(.034+.012*(i*.53%1),6).rotateX(-Math.PI/2),[0xc7363f,0xe58a9a,0xd8323a,0xf0e6e0][(i/3)%4],[x*1.04,h+.045,z*1.04],[.35*Math.sin(a),0,-.35*Math.cos(a)]);
  }
 }
 return k.done();
}
