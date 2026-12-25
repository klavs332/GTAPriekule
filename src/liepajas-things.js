// What stands in the yards of the blocks of flats and nowhere else: waste containers and their fence, lamp posts,
// painted tyres, playground pipes, a domino table, cellar steps, a repair ramp. Foot at y=0, front towards +z, metres.
import * as T from 'three';
import {kit} from './instances.js';
import {dice} from './clear.js';
import {festive} from './season.js';

const steel=0x7d868a,dark=0x3a4043,concrete=0xaaa79d,plank=0x8a7a66,tube=(r,R,h,n=7)=>new T.CylinderGeometry(r,R,h,n);
const shade=(hex,k)=>new T.Color(hex).multiplyScalar(k);

/** 1100 litres on four wheels, the lid not quite shut. */
export function container(color,open=.0){
 const k=kit(),body=new T.BoxGeometry(1.34,1,1.02),p=body.attributes.position;
 for(let i=0;i<p.count;i++)if(p.getY(i)<0){p.setX(i,p.getX(i)*.86);p.setZ(i,p.getZ(i)*.8)}
 body.computeVertexNormals();k.add(body,color,[0,.7,0],[0,0,0],.72);
 k.box(1.42,.06,.09,shade(color,.8),[0,1.17,.51]).box(1.42,.06,.09,shade(color,.8),[0,1.17,-.51]);
 k.box(1.4,.09,1.06,shade(color,.92),[0,1.25+open*.45,-.03],[-open*.9,0,0]).box(1.2,.05,.7,color,[0,1.31+open*.45,-.05],[-open*.9,0,0]);
 for(const x of [-.5,.5])for(const z of [-.32,.32])k.add(tube(.1,.1,.06,7),0x1d1f20,[x,.1,z],[0,0,Math.PI/2]);
 for(const x of [-.73,.73])k.rod(.02,[x,1.02,-.25],[x,1.02,.25],dark,4);
 return k.box(.34,.22,.01,0xe9e6da,[.2,.82,.475],[-.1,0,0]).done();
}
/** The bell for glass. */
export function bell(){
 const k=kit(),n=10,rings=[[.62,0],[.66,.5],[.58,.95],[.36,1.32],[.1,1.45]];
 for(let i=1;i<rings.length;i++)k.add(new T.CylinderGeometry(rings[i][0],rings[i-1][0],rings[i][1]-rings[i-1][1],n,1,true),0x2f6d43,[0,(rings[i][1]+rings[i-1][1])/2,0],[0,0,0],i===1?.75:1);
 k.box(.34,.2,.06,0x16201a,[0,1.05,.53],[-.35,0,0]).box(.42,.34,.02,0xe4e8dc,[0,.6,.655],[.05,0,0]);
 return k.rod(.03,[-.12,1.5,0],[.12,1.5,0],steel,5).done();
}
/** Two metres of the fence round the containers: boards between steel posts, one of them missing. */
export function padFence(gap=-1){
 const k=kit(),r=dice(gap*7+61);
 for(const x of [-1,1])k.box(.07,1.85,.07,0x596063,[x,.85,0]);
 for(const y of [.35,1.45])k.box(2,.05,.04,0x596063,[0,y,-.03]);
 for(let i=0;i<13;i++)if(i!==gap)k.box(.135,1.62+r()*.04,.022,shade(plank,.82+.3*r()),[-.92+i*.153,.9,.02],[0,0,(r()-.5)*.02],.75);
 return k.done();
}
export const LAMP=6.9;
/** The tapered concrete post of the seventies with one bent arm. */
export function lampPost(){
 const k=kit().add(new T.CylinderGeometry(.075,.135,LAMP,7),concrete,[0,LAMP/2-.1,0],[0,0,0],.8);
 k.rod(.03,[0,LAMP-.25,0],[0,LAMP+.12,.5],steel,5).rod(.03,[0,LAMP+.12,.5],[0,LAMP+.2,1.2],steel,5);
 return k.box(.24,.13,.6,0x8d9593,[0,LAMP+.17,1.4],[-.1,0,0]).box(.19,.05,.46,0xe9e6d6,[0,LAMP+.09,1.41],[-.1,0,0]).box(.012,.42,.18,0x7b7f7c,[.115,.95,0]).done();
}
/** An old tyre dug in to the middle. */
export function tyre(color){
 return kit().add(new T.TorusGeometry(.29,.095,5,9,Math.PI),color,[0,.0,0],[0,0,0],.7).done();
}
/** Two metres of low bent pipe along a flower bed. */
export function lowRail(color=0xdad8cc){
 const k=kit();
 for(const x of [-.95,.95])k.rod(.022,[x,-.1,0],[x,.42,0],color,5);
 return k.rod(.024,[-1,.42,0],[1,.42,0],color,5).rod(.016,[-1,.2,0],[1,.2,0],color,4).done();
}
export function swing(){
 const k=kit(),c=0x3f6f8c;
 for(const x of [-1.5,1.5])for(const z of [-.75,.75])k.rod(.036,[x,-.1,z],[x*.93,2.25,0],c,6);
 for(const x of [-1.5,1.5])k.rod(.026,[x*.965,1.1,-.38],[x*.965,1.1,.38],c,5);
 k.rod(.036,[-1.5,2.25,0],[1.5,2.25,0],c,6);
 for(const [x,z] of [[-.68,.12],[.68,-.06]]){
  for(const s of [-.24,.24])k.rod(.011,[x+s,2.22,0],[x+s,.52,z],0x6d7376,3);
  k.box(.54,.04,.2,0xa4503f,[x,.5,z]);
 }
 return k.done();
}
/** The arched ladder that every Soviet yard had. */
export function climber(){
 const k=kit(),n=8,at=i=>{const a=Math.PI*(.06+.88*i/n);return [-Math.cos(a)*1.45,Math.sin(a)*1.75-.1]},c=[0xb74a3a,0xd2a93c,0x3f7a57,0x3b6f93];
 for(let i=0;i<n;i++)for(const z of [-.42,.42])k.rod(.027,[...at(i),z],[...at(i+1),z],0x5e8a6e,5);
 for(let i=0;i<=n;i++)k.rod(.021,[...at(i),-.42],[...at(i),.42],c[i%4],5);
 return k.done();
}
export function slide(){
 const k=kit(),c=0xb0493b;
 for(const x of [-.27,.27]){k.rod(.027,[x,-.1,-1.05],[x,2.35,-1],c,5).rod(.024,[x,-.1,-1.75],[x,1.55,-1.05],c,5).rod(.022,[x,2.3,-1],[x,1.75,-.35],c,5);k.box(.035,.16,2.9,0xd6b13f,[x*1.03,.98,.3],[.5,0,0])}
 for(let i=0;i<5;i++)k.rod(.017,[-.27,.25+i*.3,-1.62+i*.13],[.27,.25+i*.3,-1.62+i*.13],steel,4);
 return k.box(.52,.03,.5,0x8a6a4a,[0,1.55,-1.12]).box(.52,.02,2.9,0xb9bfc1,[0,.92,.3],[.5,0,0]).box(.52,.02,.42,0xb9bfc1,[0,.2,1.72]).done();
}
export function seesaw(){
 const k=kit();
 k.rod(.04,[0,-.1,-.28],[0,.55,0],0x3f7a57,5).rod(.04,[0,-.1,.28],[0,.55,0],0x3f7a57,5).box(2.8,.05,.2,0xbf8b3f,[0,.57,0],[0,0,.16]);
 for(const s of [-1,1])k.rod(.017,[s*1.05,.57+s*.17,-.02],[s*1.02,.86+s*.17,-.02],steel,4).rod(.017,[s*1.02,.86+s*.17,-.16],[s*1.02,.86+s*.17,.16],steel,4);
 return k.done();
}
/** Where the men play zolīte. */
export function table(){
 const k=kit();
 for(const x of [-.55,.55]){k.box(.09,.72,.5,0x6c5b49,[x,.32,0],[0,0,0],.75);for(const z of [-.75,.75])k.box(.09,.44,.2,0x6c5b49,[x,.18,z],[0,0,0],.75)}
 for(let i=0;i<4;i++)k.box(1.5,.04,.17,i%2?0x8a7359:0x7d6950,[0,.72,-.27+i*.18]);
 for(const z of [-.82,-.68,.68,.82])k.box(1.5,.04,.13,0x86705a,[0,.43,z]);
 return k.done();
}
/** Steps down to the cellar under a tin roof, the back leans on the wall of the house. */
export const CELLAR=[1.7,2.5];
export function cellar(){
 const [w,d]=CELLAR,k=kit();
 for(const x of [-1,1]){
  const g=new T.BufferGeometry(),X=x*(w/2-.08),q=[[X,-.3,-d/2],[X,-.3,d/2],[X,1.75,d/2],[X,2.05,-d/2]],v=[];
  for(const o of [-.08,.08])v.push(...[0,1,2,0,2,3].flatMap(i=>[q[i][0]+o,q[i][1],q[i][2]]));
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();k.add(g,0xbdb8aa,[0,0,0],[0,0,0],.7);
  k.box(.18,2.05,.14,0xb3aea0,[X,.72,d/2],[0,0,0],.7);
 }
 k.box(w+.3,.05,d+.35,0x6d5148,[0,1.98,.05],[.12,0,0]);
 k.box(w-.3,1.62,.05,0x55685c,[0,.72,d/2-.06],[0,0,0],.75).box(.05,1.62,.02,0x3c4a42,[.1,.72,d/2-.025]).box(.05,.14,.05,dark,[.26,.8,d/2-.02]);
 return k.box(w-.1,.12,.5,0x9b978b,[0,-.02,d/2+.2]).done();
}
/** Two concrete tracks to get under a car. */
export const RAMP=[2.1,6.4];
export function ramp(){
 const k=kit();
 for(const x of [-.8,.8]){
  const s=new T.Shape([[-3.2,-.2],[3.2,-.2],[3.2,.95],[-.6,.95],[-3.2,.02]].map(q=>new T.Vector2(...q))),g=new T.ExtrudeGeometry(s,{depth:.42,bevelEnabled:false});
  g.translate(0,0,-.21).rotateY(-Math.PI/2);k.add(g,0xa09c90,[x,0,0],[0,0,0],.7);
  k.box(.05,.09,3.7,0x5b4d42,[x-Math.sign(x)*-.2,1,1.3]);
 }
 return k.box(1.2,.12,.2,0x8f8b80,[0,.2,3]).done();
}
/** A bicycle that leans on something behind it. */
export function bicycle(color){
 const k=kit(),bar=(a,b,r=.015,c=color)=>k.rod(r,[a[0],a[1],-.02-a[1]*.12],[b[0],b[1],-.02-b[1]*.12],c,4);
 for(const x of [-.52,.52])k.add(new T.TorusGeometry(.32,.017,4,14),0x22272a,[x,.34,-.06],[-.12,0,0]);
 bar([-.52,.34],[-.18,.82]);bar([-.18,.8],[.36,.82]);bar([-.1,.32],[.36,.76]);bar([-.1,.32],[-.52,.34]);bar([.36,.86],[.52,.34]);bar([-.1,.3],[-.22,.9]);
 bar([.34,.86],[.36,.98],.013,steel);k.rod(.012,[.36,.99,-.36],[.36,.99,.12],dark,4).box(.24,.05,.12,0x201d1b,[-.22,.93,-.13]);
 return bar([-.72,.66],[-.32,.68],.012,steel).done();
}
/** A metre of kerb. */
export const kerb=()=>kit().box(.98,.34,.13,0xb0aca0,[0,-.055,0],[0,0,0],.8).done();
/** Flowers and leaves of a bed a metre long: marigolds, phlox, asters. */
export function flowers(seed){
 const r=dice(seed),pos=[],rgb=[],nor=[],c=new T.Color(),bloom=[[0xe08a1e,0xf0b52c],[0xc9558a,0xe7d6de],[0xb3322f,0xe9e4d2],[0x7a5aa6,0xd9a0c0]][seed%4];
 const quad=(x,y,z,w,h,a,color,lean=.3)=>{
  const u=Math.cos(a)*w/2,v=Math.sin(a)*w/2,p=-Math.sin(a)*lean*h,q=Math.cos(a)*lean*h,P=[[x-u,y,z-v],[x+u,y,z+v],[x+u+p,y+h,z+v+q],[x-u+p,y+h,z-v+q]];c.set(color);
  for(const i of [0,1,2,0,2,3]){pos.push(...P[i]);nor.push(0,.9,.43);const m=i<2?.62:1;rgb.push(c.r*m,c.g*m,c.b*m)}
 };
 for(let i=0;i<11;i++){
  const x=(r()-.5)*.95,z=(r()-.5)*.62,h=.16+r()*.3,a=r()*6;
  for(let j=0;j<2;j++)quad(x,-.02,z,.2,h,a+j*1.6,(festive?[0x7d7258,0x6e644c,0x877a5e]:[0x4b7032,0x5a803b,0x3f6230])[Math.floor(r()*3)],.25);
  if(!festive)for(let j=0;j<2;j++)quad(x+(r()-.5)*.12,h*.86,z+(r()-.5)*.12,.085,.075,r()*6,bloom[Math.floor(r()*2)],1.4);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 return g;
}
/** A row of store rooms for firewood and bicycles: silicate brick below, grey boards above, a door for each flat. */
export const STORES=[9,4];
export function stores(){
 const r=dice(19),[w,d]=STORES,k=kit(),H=2.25;
 k.box(w,H+.5,d-.1,0xc6c1b3,[0,H/2-.25,-.03],[0,0,0],.72);
 for(let i=0;i<9;i++)if(i%2){k.box(.86,1.85,.05,shade([0x6f5a45,0x5b6e63,0x7d6a55,0x4f5f6a][(i>>1)%4],.9+.2*r()),[-w/2+.5+i,.93,d/2],[0,0,0],.75).box(.07,.1,.05,dark,[-w/2+.2+i,.95,d/2+.04])}
  else k.box(.98,2.1,.03,shade(plank,.85+.25*r()),[-w/2+.5+i,1.1,d/2-.05],[0,0,0],.75);
 return k.box(w+.4,.07,d+.6,0x8b8d86,[0,H+.2,.02],[.09,0,0]).box(w+.4,.13,.05,0x6d5a48,[0,H+.05,d/2+.3]).done();
}
