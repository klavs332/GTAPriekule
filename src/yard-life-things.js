// What people leave about in their yards, for the strongest computers: bicycles, wheeled bins, a letter box
// at the gate, wood under a tarpaulin, pots, a hose, a ladder, cans, toys and plastic chairs. As in
// yard-things.js: metres, the foot at y=0, the front faces +Z. What leans on a wall has the wall at z=0.
import * as T from 'three';
import {kit} from './instances.js';
import {dice} from './clear.js';
import {festive} from './season.js';
import {splitLog} from './yard-more.js';
import {CUT,FILM,LOG,PAINT,PLAIN,ZINC} from './street-surface.js';

const TAU=Math.PI*2,dark=(hex,k)=>new T.Color(hex).multiplyScalar(k),steel=0x9aa0a1,black=0x1e2021;
/** Rounded rectangles one over the other: [y, width, depth, corner radius, z]. Two at the same height make a sharp edge. */
function loft(rings,{n=3,cap=true,foot=false}={}){
 const p=[],index=[],m=4*(n+1);
 const ring=([y,w,d,r,z=0])=>{for(let c=0;c<4;c++)for(let i=0;i<=n;i++){
  const a=(c+i/n)*Math.PI/2,x=(c===0||c===3?1:-1)*(w/2-r),q=(c<2?1:-1)*(d/2-r);p.push(x+Math.cos(a)*r,y,z+q+Math.sin(a)*r)}};
 for(let j=1;j<rings.length;j++){
  const k=p.length/3;ring(rings[j-1]);ring(rings[j]); // rings of their own, so that the edges between stay sharp
  for(let i=0;i<m;i++){const o=(i+1)%m;index.push(k+i,k+m+i,k+m+o,k+i,k+m+o,k+o)}
 }
 for(const [on,q,flip] of [[cap,rings.at(-1),false],[foot,rings[0],true]])if(on){
  const k=p.length/3;ring(q);for(let i=1;i<m-1;i++)index.push(...flip?[k,k+i,k+i+1]:[k,k+i+1,k+i]);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(index);g.computeVertexNormals();return g;
}
const tube=(points,r,segments,sides=5)=>new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),segments,r,sides,false);
/** A bent handle between two points, `up` metres high in the middle. */
const handle=(k,[a,b,c],[d,e,f],up,color,r=.004)=>k.add(tube(Array.from({length:7},(_,i)=>{const t=i/6,h=Math.sin(t*Math.PI)*up;return [a+(d-a)*t,b+(e-b)*t+h,c+(f-c)*t]}),r,10,4),color);

export const BIKE=[1.78,.62];
/** A town bicycle that has leaned on the wall for some time. `low` is the frame one steps through, with a basket. */
export function bicycle(low=false,far=false){
 const k=kit(),paint=low?0x6e2f33:0x2f4a44,LEAN=.13,Z=.40;
 // All parts are given upright and leaned back together.
 const at=([x,y,z=0])=>[x,y*Math.cos(LEAN)+z*Math.sin(LEAN),Z-y*Math.sin(LEAN)+z*Math.cos(LEAN)];
 const bar=(a,b,r=.014,c=paint,n=5)=>k.rod(r,at(a),at(b),c,far?3:n);
 const bent=(p,r,c,s=12)=>k.add(tube(p.map(at),r,far?5:s,far?3:6),c);
 const H=[-.53,.345],F=[.545,.345],B=[-.07,.285],seat=[-.235,.80],head=[.355,.87],neck=[.395,.715];
 for(const [x,y] of [H,F]){
  k.as(PLAIN).add(new T.TorusGeometry(.330,.017,far?3:6,far?14:28),black,at([x,y]),[-LEAN,0,0]);
  if(far)continue;
  k.as(ZINC).add(new T.TorusGeometry(.309,.009,4,28),steel,at([x,y]),[-LEAN,0,0]).rod(.024,at([x,y,-.05]),at([x,y,.05]),steel,6).as(PLAIN);
  for(let i=0;i<14;i++){const a=i/14*TAU,s=i%2?.02:-.02;k.rod(.0016,at([x+Math.cos(a+.4)*.02,y+Math.sin(a+.4)*.02,s]),at([x+Math.cos(a)*.305,y+Math.sin(a)*.305,0]),0xa9adad,3)}
  // Mudguards.
  const from=x<0?.15:.35,to=x<0?3.3:2.75;k.as(PAINT);
  for(let i=0;i<9;i++){const a=from+(to-from)*(i+.5)/9;k.box(.366*(to-from)/9+.004,.004,.046,paint,at([x+Math.cos(a)*.364,y+Math.sin(a)*.364]),[-LEAN,0,a-Math.PI/2])}
 }
 k.as(PAINT);
 bar(neck,head,.018);bar(seat,B,.0155);
 if(low){bent([neck,[.22,.52],[.06,.36],B],.0165,paint);bent([[.375,.79],[.18,.60],[.0,.50],[-.15,.52]],.013,paint)}
 else{bar([.36,.835],[-.225,.785],.0145);bar(neck,B,.0165)}
 for(const s of [-.045,.045]){bar([-.2,.75,s*.5],[...H,s*1.2],.008,paint,4);bar([...B,s*.8],[...H,s*1.2],.009,paint,4);bent([[...neck,s*.9],[.44,.55,s*1.1],[...F,s*1.1]],.010,paint,6)}
 k.as(ZINC);bar(seat,[-.262,.91],.012,steel);bar(head,[.335,1.0],.012,steel);
 // The bar comes back towards the rider.
 for(const s of [-1,1]){bent([[.335,1.0,0],[.35,1.015,s*.10],[.31,1.02,s*.22],[.19,1.0,s*.265]],.0105,steel,8);k.as(PLAIN);bar([.215,1.003,s*.262],[.10,.985,s*.27],.016,black,6);k.as(ZINC)}
 k.as(PLAIN).add(loft([[0,.10,.13,.04],[.03,.24,.18,.06],[.055,.20,.14,.06]],{n:far?1:3}),low?0x3b2a20:0x201d1c,at([-.275,.90]),[-LEAN,0,.05]);
 k.add(loft([[0,.12,.05,.02],[.03,.12,.045,.02]],{n:1}),low?0x3b2a20:0x201d1c,at([-.12,.915]),[-LEAN,0,-.05]);
 // The carrier over the rear wheel.
 k.as(ZINC);for(const s of [-.055,.055]){bar([-.26,.735,s],[-.80,.735,s],.005,steel,4);bar([-.70,.735,s],[...H,s*1.1],.004,steel,4)}
 if(!far){
  for(const x of [-.36,-.50,-.64,-.78])bar([x,.735,-.055],[x,.735,.055],.004,steel,4);
  // Chain guard, crank and pedals.
  k.as(PAINT).add(loft([[-.012,.52,.10,.05],[.012,.52,.10,.05]],{n:3,foot:true}),dark(paint,.8),at([-.27,.312,.062]),[Math.PI/2-LEAN,0,-.02]);
  k.as(ZINC);for(const s of [-1,1]){bar([...B,s*.07],[B[0]+s*.05,B[1]-s*.16,s*.10],.009,steel,4);k.as(PLAIN).box(.09,.022,.075,black,at([B[0]+s*.05,B[1]-s*.16,s*.145]),[-LEAN,0,0]).as(ZINC)}
  bar([...B,-.07],[...B,.07],.018,steel,8);
  k.as(PLAIN).add(new T.CylinderGeometry(.036,.028,.06,10).rotateZ(-Math.PI/2),black,at([.44,.90]),[-LEAN,0,0]).add(new T.CylinderGeometry(.031,.031,.008,10).rotateZ(-Math.PI/2),0xd5d8d2,at([.473,.90]),[-LEAN,0,0]).box(.012,.055,.04,0x8c1f1c,at([-.87,.60]),[-LEAN,0,0]);
  bar([-.10,.30,.08],[-.24,.03,.17],.007,steel,4); // the stand
 }
 if(low){
  k.as(PLAIN);const wicker=0x8a6f4c,rings=far?2:5;
  k.add(loft([[.70,.20,.26,.05],[.92,.27,.34,.06]].map(([y,...q])=>[y-.80,...q]),{n:2,cap:false,foot:true}),dark(wicker,.8),at([.555,.83]),[-LEAN,0,0]);
  for(let i=0;i<rings;i++){const t=i/(rings-1);k.add(loft([[-.008,.206+.07*t,.266+.08*t,.055],[.008,.21+.07*t,.27+.08*t,.055]],{n:2,cap:false}),dark(wicker,.9+.2*(i%2)),at([.555,.735+.215*t]),[-LEAN,0,0])}
 }
 return k.done();
}

export const BIN=[.6,.78];
/** 240 litres on two wheels, white: the colour comes with every single one. */
export function wheelieBin(){
 const k=kit().as(PLAIN),body=0xf4f4f4;
 k.add(loft([[.05,.40,.40,.05,.05],[.10,.45,.48,.05,.03],[.93,.555,.655,.06,0]],{cap:false,foot:true}),body);
 k.add(loft([[.93,.555,.655,.06],[.93,.60,.70,.06],[1.0,.60,.70,.06],[1.0,.57,.67,.06]],{cap:false}),dark(body,.92));
 // The lid is a little domed, wider than the bin and has a lip to lift it by.
 k.add(loft([[1.0,.60,.72,.06,.015],[1.03,.60,.72,.06,.015],[1.075,.52,.60,.08,-.01],[1.088,.38,.40,.08,-.02]],{n:4}),body);
 k.add(loft([[1.004,.34,.07,.03,.385],[1.026,.34,.07,.03,.385]],{n:2,foot:true}),dark(body,.9));
 for(const x of [-.13,.13])k.box(.015,.60,.012,dark(body,.86),[x,.56,.292],[.105,0,0]);
 k.box(.20,.13,.004,dark(body,.72),[0,.74,.312],[.105,0,0]);
 k.rod(.014,[-.24,.985,-.40],[.24,.985,-.40],dark(body,.8),6);for(const x of [-.2,0,.2])k.box(.03,.05,.09,dark(body,.85),[x,.975,-.365]);
 for(const s of [-1,1])k.add(new T.CylinderGeometry(.10,.10,.05,16).rotateZ(Math.PI/2),0x3a3b3c,[s*.245,.10,-.27]).add(new T.CylinderGeometry(.055,.055,.056,10).rotateZ(Math.PI/2),0x6b6d6e,[s*.245,.10,-.27]);
 return k.rod(.011,[-.24,.10,-.27],[.24,.10,-.27],0x55585a,5).done();
}

/** The sheet steel letter box of a house, on a post of its own beside the gate. No name, no number. */
export function gateBox(){
 const k=kit().as(PAINT),c=0xf2f2f0;
 k.as(ZINC).rod(.021,[0,-.2,-.03],[0,1.02,-.03],0x858b8c,6).as(PAINT);
 k.add(loft([[0,.30,.125,.014],[.33,.30,.125,.014]],{n:2,foot:true}),c,[0,.90,.03]);
 // The lid falls to the front and stands over the sides.
 k.box(.325,.010,.185,dark(c,.86),[0,1.248,.045],[.24,0,0]).box(.325,.030,.008,dark(c,.8),[0,1.215,.136]);
 k.box(.27,.20,.004,dark(c,.93),[0,1.025,.0935]).as(PLAIN).box(.21,.018,.004,0x17191a,[0,1.168,.0935]);
 k.as(ZINC).add(new T.CylinderGeometry(.009,.009,.008,8).rotateX(Math.PI/2),steel,[.105,1.05,.097]);
 return k.done();
}

export const STACK=[2.7,.95];
/** Two rows of split wood back to back between stakes, with a tarpaulin that bricks hold down. */
export function tarpStack(far=false){
 const k=kit(),r=dice(431),L=2.4,n=14,h=6,step=L/n,tone=()=>dark([0xc2a374,0xb39064,0xcdb489,0xa07048][Math.floor(r()*4)],.72+.25*r());
 for(const z of [-.24,.24])k.as(LOG).rod(.04,[-L/2-.05,.03,z],[L/2+.05,.03,z],0x6a5a48,5);
 k.as(LOG).box(L-.06,.98,.5,0x3c3128,[0,.56,0]);
 for(const s of [1,-1])for(let j=0;j<h;j++)for(let i=0;i<n;i++){
  const x=-L/2+step*(i+.5+(j%2?.2:-.15)),y=.15+j*.165,q=.074+.016*r(),c=tone();
  if(far||s<0){ // the back and what is far away are plain ends
   const a=r()*3,m=far&&s<0?4:far?6:7;k.as(CUT).add(new T.CircleGeometry(q*1.12,m).scale(1,.8+.2*r(),1).rotateZ(a),c,[x,y,s*(.265+.03*r())],[0,s<0?Math.PI:0,0]);
  }else splitLog(k,x,y,.30+.05*r(),q*1.16,r,c);
 }
 for(const x of [-1,1])for(const z of [-.2,.2])k.as(LOG).rod(.028,[x*(L/2+.05),-.2,z],[x*(L/2+.07),1.26,z*1.1],0x75624c,5);
 // The sheet hangs over both sides in loose folds, longer at one end.
 const cloth=new T.PlaneGeometry(1,1,far?8:26,far?6:12),p=cloth.attributes.position;
 for(let i=0;i<p.count;i++){
  const u=p.getX(i),v=p.getY(i)*2,a=Math.abs(v),x=u*(L+.34),top=Math.min(1,a/.56),down=Math.max(0,a-.56)/.44,fold=Math.sin(u*31)*.5+Math.sin(u*53+v)*.35+Math.sin(u*13+1)*.4;
  p.setXYZ(i,x+down*.02*fold,1.13+.05*Math.cos(u*9)+.045*(1-top*top)-.02*Math.abs(Math.sin(u*22))-down*(.30+.11*Math.sin(u*4.1+(v>0?0:2))),Math.sign(v)*(top*.36+down*(.035+.028*fold)));
 }
 cloth.computeVertexNormals();k.as(FILM).add(cloth,0x5b6d5f);
 for(const [x,z,a] of [[-.95,.12,.3],[-.1,-.1,1.2],[.8,.08,-.2]])k.as(PLAIN).add(loft([[0,.25,.12,.008],[.065,.25,.12,.008]],{n:1}),0x8d5a47,[x,1.165,z],[0,a,0]);
 return k.done();
}

export const POTS=[.9,.62];
/** Three pots by the steps: geraniums, marigolds and something green. In winter dry stalks. */
export function flowerPots(){
 const k=kit().as(PLAIN),r=dice(77),clay=0x9c5f45;
 for(const [x,z,s,kind,c] of [[-.24,-.06,1,0,clay],[.16,-.10,1.2,1,dark(clay,.82)],[.0,.17,.72,2,0x77756d]]){
  const R=.125*s,h=.21*s;
  k.add(new T.CylinderGeometry(R,R*.72,h,14,1,true),c,[x,h/2,z],[0,0,0],.75).add(new T.CylinderGeometry(R*1.09,R*1.06,.035*s,14,1,true),c,[x,h,z]);
  k.add(new T.RingGeometry(R*.95,R*1.09,14).rotateX(-Math.PI/2),c,[x,h+.017*s,z]).add(new T.CircleGeometry(R*.98,10).rotateX(-Math.PI/2),0x3a2f27,[x,h-.004,z]);
  if(festive){for(let i=0;i<7;i++){const a=i*2.4;k.rod(.003,[x+Math.cos(a)*.03,h-.02,z+Math.sin(a)*.03],[x+Math.cos(a)*.09*s,h+.10+.12*r(),z+Math.sin(a)*.09*s],0x74664e,3)}continue}
  for(let i=0;i<44;i++){
   const a=i*2.4,q=R*1.35*Math.sqrt((i+.5)/44),y=h+.03+(.17*s+.05)*(1-(q/R/1.5)**2)*(.5+.6*r()),w=(.036+.022*r())*s,leaf=new T.CircleGeometry(w,5).rotateX(-Math.PI/2).scale(1,1,kind===2?1.7:1);
   k.add(leaf,dark([0x4c6a34,0x5a7a3e,0x3f5a2c][i%3],.75+.4*r()),[x+Math.cos(a)*q,y,z+Math.sin(a)*q],[Math.sin(a)*q*4+(r()-.5)*.6,a,-Math.cos(a)*q*4+(r()-.5)*.6]);
   if(kind<2&&i%4===1)for(let j=0;j<3;j++)k.add(new T.IcosahedronGeometry(.017*s,0),dark(kind?0xd08a22:0xb02f38,.85+.3*r()),[x+Math.cos(a)*q*.95+(r()-.5)*.045,y+.05*s+(r()-.5)*.02,z+Math.sin(a)*q*.95+(r()-.5)*.045]);
  }
 }
 return k.done();
}

export const HOSE=[.9,.5];
/** A garden hose in loops over a bracket at the garden tap, its end on the ground. */
export function hose(){
 const k=kit().as(PLAIN),r=dice(29),p=[[-.16,.78,.05],[-.19,.70,.07]];
 for(let i=4;i<=5*12;i++){const a=Math.PI/2+i/12*TAU,q=i/12,R=.20+.018*Math.sin(q*2.7);p.push([Math.cos(a)*R*.86+.012*Math.sin(q*3),.62+Math.sin(a)*(R+.05)-.05*(1-Math.sin(a))*(.3+q%.7),.035+.022*q+.008*Math.sin(a*2)])}
 p.push([.21,.30,.17],[.26,.08,.20],[.22,.014,.30],[.02,.014,.38],[-.2,.014,.33],[-.33,.014,.22]);
 k.add(tube(p,.0095,150,5),0x5d7446);
 k.as(ZINC).rod(.011,[-.16,.0,.02],[-.16,.83,.02],0x7f8687,6).rod(.010,[-.16,.80,.02],[-.16,.80,.09],0x8a7440,6).box(.05,.008,.014,0x8a7440,[-.16,.832,.06]);
 k.box(.10,.13,.012,0x5a6162,[0,.80,.006]).rod(.014,[0,.835,0],[0,.835,.17],0x5a6162,6).box(.05,.05,.008,0x5a6162,[0,.85,.17]);
 return k.done();
}

export const LADDER=[.52,.85];
/** A grey home-made ladder. Its head rests at the wall 2.45 m up. */
export function ladder(){
 const k=kit().as(LOG),wood=0x85745e,at=(s,t)=>[s*(.235-.045*t),2.45*t,.05+.72*(1-t)];
 for(const s of [-1,1])k.rod(.026,at(s,0),at(s,1),wood,6);
 for(let i=0;i<9;i++){const t=.09+i*.104,a=at(-1.12,t),b=at(1.12,t);k.rod(.016,a,[b[0],b[1]+.006*(i%3-1),b[2]],dark(wood,.9+.08*(i%3)),5)}
 return k.done();
}

export const CANS=[1.05,.55];
/** A zinc watering can and two buckets. */
export function wateringCan(){
 const k=kit().as(ZINC),z=0x959c9d;
 const pail=(x,q,r,h,c,mat)=>{k.as(mat).add(new T.CylinderGeometry(r,r*.74,h,16,1,true),c,[x,h/2,q],[0,0,0],.8).add(new T.CircleGeometry(r*.8,14).rotateX(-Math.PI/2),dark(c,.5),[x,h*.35,q]).add(new T.TorusGeometry(r,.005,4,18).rotateX(Math.PI/2),c,[x,h,q])};
 k.add(new T.CylinderGeometry(.105,.115,.24,16,1,true),z,[-.32,.12,0],[0,0,0],.85).add(new T.CylinderGeometry(.045,.105,.05,16,1,true),z,[-.32,.265,0]).add(new T.CircleGeometry(.105,14).rotateX(-Math.PI/2),0x2b3336,[-.32,.215,0]);
 k.rod(.013,[-.42,.07,.02],[-.62,.31,.05],z,7).add(new T.CylinderGeometry(.045,.014,.06,12).rotateZ(.72),z,[-.645,.337,.053]);
 k.add(tube([[-.32,.27,0],[-.28,.39,0],[-.18,.36,0],[-.17,.20,0],[-.21,.10,0]],.008,14,5),z);
 pail(.06,.05,.14,.25,0x9da4a4,ZINC);handle(k,[-.08,.24,.05],[.20,.24,.05],-.13,0x7b8182);
 pail(.40,-.05,.145,.26,0x4d5f6b,PLAIN);k.as(ZINC);handle(k,[.255,.25,-.05],[.545,.25,-.05],.15,0x8a9091);
 return k.done();
}

export const TOYS=[1.9,1.4];
/** A ball, a tipper and a tricycle where the children left them. */
export function toys(){
 const k=kit().as(PLAIN),r=.105;
 for(let i=0;i<6;i++)k.add(new T.SphereGeometry(r,3,9,i/6*TAU,TAU/6),i%2?0xb9b5a6:0x94473c,[.62,r,.42],[.5,.3,.7]);
 {const x=-.55,z=.36,c=0xb08c34;
  k.add(loft([[.10,.24,.17,.02],[.20,.27,.19,.02]],{n:2,cap:false,foot:true}),c,[x-.06,0,z]).add(loft([[.115,.20,.14,.01],[.116,.20,.14,.01]],{n:1}),0x6d5a3c,[x-.06,.02,z]);
  k.add(loft([[.07,.12,.16,.02],[.17,.12,.16,.02],[.22,.08,.14,.02,0]],{n:2}),0x9a4035,[x+.15,0,z]).box(.40,.03,.10,0x33383a,[x,.075,z]);
  for(const a of [-.12,-.01,.15])for(const s of [-1,1])k.add(new T.CylinderGeometry(.042,.042,.035,10).rotateX(Math.PI/2),black,[x+a,.042,z+s*.085])}
 {const red=0x8f3b33,x=.02,z=-.28,wheel=(a,b,c,w)=>k.as(PLAIN).add(new T.TorusGeometry(c-.012,.013,5,16),black,[x+a,c,z+b]).add(new T.CylinderGeometry(c*.55,c*.55,w,10).rotateX(Math.PI/2),0xb9b6aa,[x+a,c,z+b]).as(PAINT);
  wheel(.27,0,.135,.02);wheel(-.24,.17,.09,.024);wheel(-.24,-.17,.09,.024);
  k.rod(.011,[x-.24,.09,z-.17],[x-.24,.09,z+.17],steel,5).rod(.016,[x-.24,.10,z],[x+.17,.32,z],red,6).rod(.013,[x+.27,.135,z+.035],[x+.17,.38,z],red,5).rod(.013,[x+.27,.135,z-.035],[x+.17,.38,z],red,5).rod(.011,[x+.17,.36,z],[x+.13,.49,z],steel,5);
  k.rod(.010,[x+.13,.49,z-.16],[x+.13,.49,z+.16],steel,5).as(PLAIN);for(const s of [-1,1])k.rod(.015,[x+.125,.49,z+s*.12],[x+.115,.49,z+s*.19],black,6).box(.07,.016,.05,black,[x+.27+s*.04,.135-s*.05,z+s*.08]);
  k.add(loft([[.27,.12,.12,.04],[.295,.20,.18,.06],[.305,.17,.15,.05]],{n:3,foot:true}),0x3a3d40,[x-.13,0,z]).box(.02,.10,.16,0x3a3d40,[x-.225,.34,z],[0,0,.2])}
 return k.done();
}

export const TEA=[2.3,1.5];
/** A round plastic table with two chairs. */
export function gardenSet(){
 const k=kit().as(PLAIN),c=0xc9c8bf;
 k.add(new T.CylinderGeometry(.44,.43,.022,28),c,[0,.715,0]).add(new T.CylinderGeometry(.425,.41,.03,28,1,true),dark(c,.85),[0,.69,0]);
 for(let i=0;i<4;i++){const a=i*TAU/4+.7,s=Math.sin(a),q=Math.cos(a);k.rod(.022,[q*.24,.70,s*.24],[q*.34,.0,s*.34],c,5)}
 for(const [x,z,turn] of [[-.80,.10,1.45],[.78,-.14,-1.25]]){
  const C=Math.cos(turn),S=Math.sin(turn),at=([a,y,b])=>[x+a*C+b*S,y,z-a*S+b*C];
  const rod=(r,a,b)=>k.rod(r,at(a),at(b),c,5),slab=(w,h,d,p,tilt=0)=>k.add(new T.BoxGeometry(w,h,d).rotateX(tilt),c,at(p),[0,turn,0]);
  k.add(loft([[.405,.44,.42,.06],[.43,.47,.45,.07]],{n:3,foot:true}),c,at([0,0,0]),[0,turn,0]);
  for(const s of [-1,1]){
   rod(.019,[s*.20,.41,.19],[s*.235,0,.24]);rod(.019,[s*.20,.41,-.18],[s*.23,0,-.27]);
   rod(.016,[s*.235,.42,.19],[s*.255,.63,.16]);rod(.016,[s*.22,.42,-.19],[s*.215,.84,-.30]);slab(.05,.018,.42,[s*.25,.635,-.03]);
  }
  for(let i=-2;i<=2;i++)slab(.052,.38,.012,[i*.078,.62,-.245],-.26);
  slab(.45,.065,.018,[0,.825,-.298],-.26);
 }
 return k.done();
}
