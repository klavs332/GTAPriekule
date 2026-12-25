// More of what stands in Latvian yards: a trampoline, a swing, beehives, a car trailer, an old small
// tractor, a heap of gravel, a kennel and a painted tyre with flowers. As in yard-things.js the origin
// is on the ground, in metres, and the front faces +Z.
import * as T from 'three';
import {kit} from './instances.js';
import {dice} from './clear.js';
import {festive,winter} from './season.js';
import {level,ultra} from './device.js';
import {BOARD,CONCRETE,CUT,LOG,PAINT,PLAIN,ZINC} from './street-surface.js';

const full=level==='full',TAU=Math.PI*2,around=(n,f)=>{for(let i=0;i<n;i++)f(i/n*TAU,i)};
const dark=(hex,k)=>new T.Color(hex).multiplyScalar(k);

/** A piece of split wood that shows its sawn end: round, halved or a wedge. `z` is the front, facing +Z. */
export function splitLog(k,x,y,z,size,r,color){
 const pick=r(),turn=r()*TAU,p=[],arc=(from,to,n)=>{for(let i=0;i<=n;i++){const a=from+(to-from)*i/n;p.push([Math.cos(a)*size,Math.sin(a)*size])}};
 if(pick<.3)arc(0,TAU*.92,11);
 else if(pick<.62){arc(0,Math.PI,7);for(const q of p){q[1]=(q[1]-size*.42)*1.18}}
 else{const w=1.25+r()*.4;arc(-w/2,w/2,4);p.push([-size*.55,0]);for(const q of p){q[0]=(q[0]-size*.28)*1.35;q[1]*=1.5}}
 const s=Math.sin(turn),c=Math.cos(turn),q=p.map(([a,b])=>[a*c-b*s,a*s+b*c]),n=q.length,cap=[],side=[],deep=.16;
 for(let i=1;i<n-1;i++)cap.push(...q[0],0,...q[i],0,...q[i+1],0);
 for(let i=0;i<n;i++){const [a,b]=q[i],[u,v]=q[(i+1)%n];side.push(a,b,0,a,b,-deep,u,v,-deep,a,b,0,u,v,-deep,u,v,0)}
 const shape=l=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(l,3));g.computeVertexNormals();return g};
 k.as(CUT).add(shape(cap),color,[x,y,z]).as(LOG).add(shape(side),dark(color,pick<.62?.5:.72),[x,y,z]).as();
}
export const TRAMPOLINE=3.1;
/** `far` leaves out the net, which would only flicker there. */
export function trampoline(far=false){
 const k=kit(),R=1.5,n=full&&!far?28:14;
 k.as(PLAIN).add(new T.CircleGeometry(R-.24,n).rotateX(-Math.PI/2),0x1b1d20,[0,.80,0]);
 k.add(new T.RingGeometry(R-.26,R+.03,n,1).rotateX(-Math.PI/2),0x2f5d8c,[0,.835,0]).add(new T.CylinderGeometry(R+.03,R+.03,.055,n,1,true),0x28517c,[0,.81,0]);
 k.as(ZINC);
 around(4,a=>{const c=Math.cos(a+.4),s=Math.sin(a+.4),t=.30,at=(b,r,y)=>[Math.cos(a+.4+b)*r,y,Math.sin(a+.4+b)*r];
  for(const b of [-t,t])k.rod(.021,at(b,R-.02,.79),at(b,R+.02,.03),0x8a9294,5);
  k.rod(.021,at(-t,R+.02,.02),at(t,R+.02,.02),0x8a9294,5);
 });
 // Padded poles with the net between them.
 const poles=6;
 around(poles,a=>{const p=[Math.cos(a)*(R+.06),0,Math.sin(a)*(R+.06)];k.as(PLAIN).rod(.034,[p[0],.7,p[2]],[p[0]*1.02,2.45,p[2]*1.02],0x38434c,6);k.add(new T.IcosahedronGeometry(.045,0),0x38434c,[p[0]*1.02,2.47,p[2]*1.02])});
 if(!far)around(poles*2,(a,i)=>{const b=(i+1)/poles/2*TAU,r=R*1.055;for(const y of full?[2.38,1.95,1.5,1.05]:[2.38])k.rod(y>2.3?.008:.0035,[Math.cos(a)*r,y,Math.sin(a)*r],[Math.cos(b)*r,y,Math.sin(b)*r],0x20262a,3)});
 if(ultra&&!far)around(72,a=>k.rod(.0026,[Math.cos(a)*(R+.03),.84,Math.sin(a)*(R+.03)],[Math.cos(a)*R*1.05,2.38,Math.sin(a)*R*1.05],0x20262a,3));
 return k.done();
}
export const SWING=[3,1.9];
export function swing(){
 const k=kit().as(LOG),wood=0x8d7354,[w,d]=SWING;
 for(const x of [-1,1])for(const z of [-1,1])k.rod(.05,[x*(w/2),-.25,z*d/2],[x*(w/2-.22),2.12,z*.05],wood,7);
 for(const x of [-1,1])k.rod(.035,[x*(w/2-.09),.75,-.62],[x*(w/2-.09),.75,.62],wood,6);
 k.rod(.056,[-w/2+.05,2.14,0],[w/2-.05,2.14,0],wood,8);
 for(const [x,lean,c] of [[-.55,.10,0xa23b30],[.55,-.05,0x7d5c3c]]){
  for(const s of [-.2,.2])k.as(PLAIN).rod(.008,[x+s,2.1,0],[x+s,.5,lean],0x6d6a58,4);
  k.as(BOARD).box(.48,.035,.2,c,[x,.48,lean],[-lean*.6,0,0]);
 }
 // Under each seat the grass is gone.
 for(const x of [-.55,.55])k.as(PLAIN).add(new T.CircleGeometry(.34,12).scale(1,1.4,1).rotateX(-Math.PI/2),winter?0xb9c0c4:0x7b6a51,[x,.012,0]);
 return k.done();
}
export const HIVES=[3,.7];
export function beehives(){
 const k=kit(),tones=[0xc9a544,0x5f86a0,0xd9d4c4,0x74905f];
 for(let i=0;i<4;i++){
  const x=-1.14+i*.76,c=tones[i],turn=[.04,-.05,.02,.07][i],h=i===2?.86:.62;
  k.as(BOARD);for(const a of [-.17,.17])k.box(.07,.26,.44,0x7b6a57,[x+a,.08,0],[0,turn,0]);
  k.as(BOARD).box(.5,h,.5,c,[x,.21+h/2,0],[0,turn,0],.8);
  if(full)for(let y=.42;y<h+.2;y+=.24)k.box(.52,.018,.52,dark(c,.62),[x,y,0],[0,turn,0]);
  k.as(ZINC).box(.58,.05,.6,0x9aa0a1,[x,.24+h,0],[0,turn,0]);
  k.as(PLAIN).box(.3,.022,.02,0x1c1712,[x,.26,.25],[0,turn,0]).as(BOARD).box(.36,.02,.12,dark(c,.8),[x,.225,.3],[.2,turn,0]);
  if(i%2)k.as(CONCRETE).box(.2,.09,.12,0x9b7a66,[x+.03,.31+h,.02],[0,.5,0]); // a brick against the wind
 }
 return k.done();
}
const wheel=(k,x,z,r,w,rim=0xc9c6bb)=>{
 const n=full?ultra?24:14:9,t=Math.sign(x)||1;
 k.as(PLAIN).add(new T.CylinderGeometry(r,r,w,n).rotateZ(Math.PI/2),0x1d1e1f,[x,r,z]).add(new T.CylinderGeometry(r*.94,r*.94,w+.012,n).rotateZ(Math.PI/2),0x26282a,[x,r,z]);
 k.as(PAINT).add(new T.CylinderGeometry(r*.56,r*.56,w+.03,n).rotateZ(Math.PI/2),rim,[x,r,z]).add(new T.CylinderGeometry(r*.2,r*.2,w+.06,8).rotateZ(Math.PI/2),dark(rim,.75),[x,r,z]);
 if(full)for(let i=0;i<4;i++){const a=i*TAU/4+.5;k.add(new T.CylinderGeometry(.012,.012,.02,6).rotateZ(Math.PI/2),0x55595a,[x+t*(w/2+.02),r+Math.sin(a)*r*.33,z+Math.cos(a)*r*.33])}
};
export const TRAILER=[1.6,3.3];
/** The small zinc trailer that every second household keeps. Its drawbar rests on a block of wood. */
export function trailer(){
 const k=kit().as(ZINC),c=0x9ba2a4;
 k.box(1.22,.04,2.02,c,[0,.52,-.35]);
 for(const s of [-1,1]){k.box(.03,.36,2.02,c,[s*.6,.70,-.35]);k.box(1.22,.36,.03,c,[0,.70,-.35+s*1.0]);k.box(.045,.05,2.06,0x868d90,[s*.605,.88,-.35]);if(full)for(const z of [-.95,-.35,.25])k.box(.018,.34,.05,0x868d90,[s*.625,.70,z])}
 for(const s of [-1,1])k.rod(.03,[s*.4,.48,.62],[0,.44,1.62],0x7f878a,6);
 k.box(.09,.09,.26,0x43494b,[0,.46,1.62]).rod(.022,[.12,.62,1.35],[.12,.12,1.35],0x757c7f,6).as(LOG).box(.22,.4,.22,0x8b7355,[0,.2,1.5]);
 for(const s of [-1,1]){wheel(k,s*.71,-.4,.27,.15,0xb7bbbb);k.as(PLAIN);const n=full?8:4;for(let i=0;i<n;i++){const a=Math.PI*(i+.5)/n;k.box(.2,.012,.33*Math.PI/n+.02,0x24282a,[s*.72,.27+Math.sin(a)*.335,-.4+Math.cos(a)*.335],[Math.PI/2-a,0,0])}}
 k.as(PLAIN).box(1.2,.16,.03,0x31373a,[0,.44,-1.38]);for(const s of [-1,1])k.box(.2,.09,.02,0x9c1b1f,[s*.45,.45,-1.4]).box(.07,.09,.022,0xd98a2b,[s*.31,.45,-1.4]);
 k.box(.5,.1,.008,0xe4e2d8,[0,.45,-1.4]);
 // A load of split wood, or snow by now.
 const r=dice(311);k.as(LOG);for(let i=0;i<(full?26:9);i++){const z=-1.2+r()*1.7,x=(r()-.5)*.85;k.rod(.05+r()*.02,[x-.13-r()*.05,.62+r()*.22,z],[x+.13,.62+r()*.24,z+(r()-.5)*.24],[0xb89868,0xa58252,0xc4a87c][i%3],5)}
 return k.done();
}
export const TRACTOR=[1.6,3.3];
/** A small tractor of the seventies: a round bonnet, a plain seat and a roof on four posts. */
export function tractor(){
 const k=kit().as(PAINT),red=0x9c3a2a,grey=0x5b6263,n=full?14:8;
 k.box(.42,.34,2.1,grey,[0,.66,.45]);
 // The bonnet narrows towards the grille.
 const hood=(z,w,h)=>Array.from({length:n},(_,i)=>{const a=i/(n-1)*Math.PI;return [Math.cos(a)*w,.86+Math.pow(Math.sin(a),.6)*h,z]});
 const g=new T.BufferGeometry(),p=[],R=[hood(.28,.29,.46),hood(1.0,.275,.43),hood(1.52,.25,.38)];
 for(let j=1;j<R.length;j++)for(let i=1;i<n;i++)p.push(...R[j-1][i-1],...R[j][i-1],...R[j][i],...R[j-1][i-1],...R[j][i],...R[j-1][i]);
 for(const [ring,z] of [[R[2],1.52],[R[0],.28]])for(let i=1;i<n;i++)p.push(0,.86,z,...ring[z>1?i-1:i],...ring[z>1?i:i-1]);
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();k.add(g,red);
 k.box(.4,.3,.02,0x24282a,[0,1.0,1.53]);for(let i=-3;i<=3;i++)k.box(.012,.28,.02,0x8d9293,[i*.055,1.0,1.545]);
 for(const s of [-1,1]){
  k.as(PLAIN).add(new T.CylinderGeometry(.085,.07,.09,n).rotateX(Math.PI/2),0x25292a,[s*.31,1.08,1.40]).add(new T.CylinderGeometry(.075,.075,.02,n).rotateX(Math.PI/2),0xd8dcd8,[s*.31,1.08,1.45]).as(PAINT);
  k.rod(.035,[0,.42,1.32],[s*.52,.36,1.32],grey,6);
  wheel(k,s*.55,1.32,.33,.15,0xc9b06a);wheel(k,s*.6,-.55,.62,.27,0xc9b06a);
  if(ultra)for(let i=0;i<22;i++){const a=i/22*TAU;k.as(PLAIN).box(.13,.035,.06,0x232526,[s*(.6+(i%2?.065:-.065)),.62+Math.sin(a)*.625,-.55+Math.cos(a)*.625],[Math.PI/2-a,0,0]).as(PAINT)}
  // Mudguards over the large wheels.
  const m=full?9:5;for(let i=0;i<m;i++){const a=.35+(Math.PI-.5)*(i+.5)/m;k.box(.33,.018,.73*(Math.PI-.5)/m+.02,red,[s*.6,.62+Math.sin(a)*.73,-.55+Math.cos(a)*.73],[Math.PI/2-a,0,0])}
 }
 k.box(1.0,.03,.6,0x4a4f50,[0,.62,-.1]).box(.44,.07,.4,0x2a2826,[0,1.0,-.62],[.06,0,0]).box(.44,.34,.06,0x2a2826,[0,1.2,-.84],[-.15,0,0]);
 k.rod(.018,[0,1.05,.28],[0,1.24,-.06],0x2b2f30,5).add(new T.TorusGeometry(.19,.014,5,full?18:10),0x1d1f20,[0,1.25,-.07],[1.1,0,0]);
 k.as(ZINC).rod(.028,[.22,1.25,1.05],[.22,1.92,1.05],0x5a4b40,8);
 k.as(PAINT);for(const x of [-.5,.5])for(const z of [-.98,.22])k.rod(.02,[x,.9,z],[x*.95,2.02,z],grey,5);
 k.box(1.12,.045,1.36,red,[0,2.05,-.38]).box(1.16,.02,1.4,dark(red,.8),[0,2.025,-.38]);
 k.box(.5,.05,.05,grey,[0,.45,-1.22]);for(const s of [-1,1])k.rod(.022,[s*.3,.52,-.9],[s*.3,.4,-1.4],grey,5);
 return k.done();
}
export const HEAP=2.4;
/** What is left of a lorry load of gravel, with a shovel in it. */
export function gravelHeap(){
 const k=kit(),r=dice(907),n=full?22:12,m=full?6:4,g=new T.BufferGeometry(),p=[],at=(j,i)=>{const t=j/m,a=i%n/n*TAU,s=1+.12*Math.sin(a*2+1)+.07*Math.sin(a*5),R=HEAP/2*t*s;return [Math.cos(a)*R,(.62*Math.pow(1-t,1.15)+.03*Math.sin(a*7+j*3))*(j<m?1:0)-.02*(j===m),Math.sin(a)*R]};
 for(let j=1;j<=m;j++)for(let i=0;i<n;i++)p.push(...at(j-1,i),...at(j,i+1),...at(j,i),...at(j-1,i),...at(j-1,i+1),...at(j,i+1));
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();k.as(CONCRETE).add(g,0xa2917a);
 for(let i=0;i<(ultra?46:full?16:0);i++){const a=r()*TAU,d=HEAP/2*(.3+.85*r()),q=.02+r()*.03,h=.62*Math.pow(Math.max(0,1-d/(HEAP/2)),1.15);k.add(new T.IcosahedronGeometry(q,0),dark([0x9c9184,0x8b8076,0xb0a28e][i%3],.8+.3*r()),[Math.cos(a)*d,h+q*.3,Math.sin(a)*d],[a,d*9,0])}
 k.as(LOG).rod(.017,[.12,.42,.2],[.42,1.28,.62],0xa58a64,6).as(PAINT).box(.2,.26,.012,0x4b4f50,[.07,.31,.13],[.45,.6,.2]);
 return k.done();
}
export const KENNEL=[.95,1.15];
export function kennel(){
 const k=kit().as(BOARD),[w,d]=KENNEL,wood=0x93785a;
 for(let i=0;i<6;i++){for(const s of [-1,1])k.box(.03,.68,d/6-.008,dark(wood,.9+.05*(i%3)),[s*w/2,.42,-d/2+d*(i+.5)/6],[0,0,0],.8);const x=-w/2+w*(i+.5)/6;k.box(w/6-.008,.68+.24*(1-Math.abs(x)/(w/2)),.03,dark(wood,.95+.04*(i%2)),[x,.42+.12*(1-Math.abs(x)/(w/2)),-d/2]);if(Math.abs(x)>.24)k.box(w/6-.008,.68+.2*(1-Math.abs(x)/(w/2)),.03,wood,[x,.42+.1*(1-Math.abs(x)/(w/2)),d/2])}
 k.box(.56,.26,.03,wood,[0,.86,d/2]).as(PLAIN).box(.5,.66,.02,0x15110d,[0,.41,d/2-.05]);
 for(const s of [-1,1])k.as(BOARD).box(.62,.028,d+.24,0x5a4a3d,[s*.27,.95,0],[0,0,-s*.46]);
 k.as(ZINC).box(.12,.02,d+.26,0x7d8486,[0,1.09,0]);
 k.add(new T.CylinderGeometry(.13,.1,.07,10,1,true),0x9aa1a2,[.62,.035,d/2+.35]).as(PLAIN).add(new T.CircleGeometry(.12,10).rotateX(-Math.PI/2),0x54626a,[.62,.055,d/2+.35]);
 return k.done();
}
export const TYRE=.75;
/** A lorry tyre, painted white and planted. */
export function flowerTyre(){
 const k=kit().as(PLAIN),r=dice(61);
 k.add(new T.TorusGeometry(.27,.105,full?8:5,full?22:12).rotateX(Math.PI/2),0xd9d8d0,[0,.09,0]).add(new T.CircleGeometry(.25,12).rotateX(-Math.PI/2),0x3f3327,[0,.13,0]);
 if(!festive)for(let i=0;i<(full?46:16);i++){
  const a=i*2.4,d=.25*Math.sqrt(r()),h=.24+r()*.2,x=Math.cos(a)*d,z=Math.sin(a)*d,q=.05+.03*r();
  k.box(q,.004,q*1.7,[0x4a6a2f,0x5b7d38,0x3f5c2a][i%3],[x*1.15,h*.75,z*1.15],[r()-.5,a,r()-.5]);
  if(i%2){const g=new T.CircleGeometry(q*.75,6).rotateX(-Math.PI/2);k.add(g,[0xc43c4a,0xe0a02e,0xe6dfd2,0xa65a92][i%4===1?0:(i>>2)%4],[x,h+.03,z],[(r()-.5)*.7,a,(r()-.5)*.7])}
 }
 return k.done();
}
