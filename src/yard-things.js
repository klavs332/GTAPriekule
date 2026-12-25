// The shapes that stand in the yards: small garages, sheds, a plastic tunnel, beds, currant bushes and
// household things. Origin on the ground, metres, the front (a door, the seat of a bench) faces +Z.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {kit} from './instances.js';
import {dice} from './clear.js';
import {festive} from './season.js';
import {ultra} from './device.js';
import {splitLog} from './yard-more.js';
import {BOARD,BRICK,CONCRETE,CUT,FILM,LOG,PAINT,PLAIN,ZINC,grained,surfaceOf,tileOf} from './street-surface.js';

const dark=(hex,k)=>new T.Color(hex).multiplyScalar(k);
/** Quads by their corners, for skins that need a tone of their own in every board or course. */
function skin(k=null){
 const pos=[],rgb=[],nor=[],grain=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),tint=new T.Color();
 let stuff=null,nth=0;
 const s={
  /** What the next quads are made of. Without it their colour decides. */
  as(kind=null){stuff=kind;return s},
  /** `place` [u,v,U,V] in metres joins neighbouring quads into one pattern, for example of bricks. */
  quad(A,B,C,D,color,normal=null,foot=1,place=null){
   if(grained){
    const kind=stuff??surfaceOf(color),[w,l]=tileOf(kind),f=++nth*.618%1,g=nth*.7549%1;
    const [u,v,U,V]=place?[place[0]/w,place[1]/l,place[2]/w,place[3]/l]:kind===CUT?[.12,.12,.88,.88]:[f,g,f+Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2])/w,g+Math.hypot(D[0]-A[0],D[1]-A[1],D[2]-A[2])/l];
    grain.push(u,v,kind,U,v,kind,U,V,kind,u,v,kind,U,V,kind,u,V,kind);
   }
   a.fromArray(A);b.fromArray(B).sub(a);c.fromArray(C).sub(a);const n=normal||b.cross(c).normalize().toArray();
   tint.set(color);
   for(const [i,p] of [A,B,C,A,C,D].entries()){pos.push(...p);nor.push(...n);const m=i===0||i===1||i===3?foot:1;rgb.push(tint.r*m,tint.g*m,tint.b*m)}
   return s;
  },
  /** A wall from [x,z] to [x,z], outside on the right hand, divided into upright boards or into courses. */
  wall([x,z],[u,v],y,top,tone,size,upright,rand,spread=.16){
   const at=(t,h)=>[x+(u-x)*t,h,z+(v-z)*t],L=Math.hypot(u-x,v-z),was=stuff,off=Math.round((x+z)*4)/4;stuff??=upright?BOARD:BRICK;
   const n=Math.max(1,Math.round((upright?L:top-y)/size));
   for(let i=0;i<n;i++){
    const c=dark(tone,1-spread/2+spread*rand()),p=i/n,q=(i+1)/n;
    if(upright)s.quad(at(p,y),at(q,y),at(q,top),at(p,top),c,null,.72);
    else s.quad(at(0,y+(top-y)*p),at(1,y+(top-y)*p),at(1,y+(top-y)*q),at(0,y+(top-y)*q),i<2?dark(tone,.62+.12*i):grained?tone:c,null,1,[off,y+(top-y)*p,off+L,y+(top-y)*q]);
   }
   stuff=was;return s;
  },
  /** Corrugated sheet over the points a-b (eaves) and d-c (ridge). */
  waves(A,B,C,D,color,step=.177){
   const L=Math.hypot(B[0]-A[0],B[2]-A[2]),n=Math.max(2,Math.round(L/step)),mix=(p,q,t,lift)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t+lift,p[2]+(q[2]-p[2])*t];
   for(let i=0;i<n;i++)for(const [f,g,up,to] of [[0,.5,0,.045],[.5,1,.045,0]])
    s.quad(mix(A,B,(i+f)/n,up),mix(A,B,(i+g)/n,to),mix(D,C,(i+g)/n,to),mix(D,C,(i+f)/n,up),dark(color,up?1.04:.9));
   return s;
  },
  done(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));if(grained)g.setAttribute('grain',new T.Float32BufferAttribute(grain,3));
   return k?mergeGeometries([k.done(),g]):g;
  }
 };
 return s;
}
const around=(w,d)=>[[-w/2,d/2],[w/2,d/2],[w/2,-d/2],[-w/2,-d/2]];
function doors(k,w,h,z,color,metal){
 for(const s of [-1,1]){
  k.box(w/2-.02,h,.05,color,[s*w/4,h/2+.05,z+.02],[0,0,0],.72);
  if(metal){k.box(w/2-.2,.05,.03,dark(color,.8),[s*w/4,h*.36,z+.055]);k.box(w/2-.2,.05,.03,dark(color,.8),[s*w/4,h*.72,z+.055])}
  else{k.box(w/2-.1,.11,.03,dark(color,.72),[s*w/4,h*.2,z+.055]);k.box(w/2-.1,.11,.03,dark(color,.72),[s*w/4,h*.84,z+.055])}
  for(const y of [.3,h-.25])k.box(.3,.045,.04,0x25282a,[s*(w/2-.17),y,z+.06]);
 }
 k.box(.05,.13,.05,0x2b2d2e,[.07,1.05,z+.07]);
}
// White silicate brick, a bitumen roof that falls to the back, steel doors.
export const GARAGE=[3.5,5.7];
export function brickGarage(){
 const r=dice(41),[w,d]=GARAGE,k=kit(),s=skin(k),p=around(w,d),H=2.52;
 for(let i=0;i<4;i++)s.wall(p[i],p[(i+1)%4],-.6,H,0xc9c5b8,.17,false,r,.11);
 k.box(w+.34,.13,d+.5,0x35373a,[0,H+.1,0],[-.035,0,0]);k.box(w+.38,.05,.04,0x8b8d8c,[0,H+.2,d/2+.25]);
 k.box(2.72,2.12,.05,0x6e6a60,[0,1.06,d/2+.005]);doors(k,2.56,2,d/2+.025,0x4d6253,true);
 k.box(2.9,.17,.05,0x9b978c,[0,2.2,d/2+.01]);k.box(3.1,.1,.9,0x8d8a82,[0,-.03,d/2+.42]);
 k.box(.04,.34,.55,0x30383c,[w/2+.005,1.72,-.7]);
 return s.done();
}
// Planks that have gone grey, under wavy asbestos slate.
export function plankGarage(){
 const r=dice(73),[w,d]=GARAGE,k=kit(),s=skin(k),p=around(w,d),H=2.15,top=3.05,e=.22;
 for(let i=0;i<4;i++)s.wall(p[i],p[(i+1)%4],-.55,H,0x9a8b76,.16,true,r,.3);
 for(const z of [d/2,-d/2])s.quad([-w/2,H,z],[w/2,H,z],[.02,top,z],[-.02,top,z],0x7a6d5d);
 for(const q of [-1,1])s.waves([q*(w/2+e),H-.13,-d/2-e],[q*(w/2+e),H-.13,d/2+e],[0,top+.04,d/2+e],[0,top+.04,-d/2-e],0x94958f);
 k.box(.26,.05,d+2*e,0x7d7e79,[0,top+.08,0]);
 doors(k,2.56,1.98,d/2+.01,0x6b5138,false);
 return s.done();
}
// Posts and a roof, open to the front.
export const CARPORT=[3.3,5.4];
export function carport(){
 const [w,d]=CARPORT,k=kit(),s=skin(k),q=w/2-.08,H=2.25;
 for(const x of [-q,q])for(const z of [-d/2+.1,0,d/2-.1])k.box(.12,H+.3,.12,0x7c6248,[x,H/2-.15,z],[0,0,0],.7);
 for(const x of [-q,q])k.box(.08,.16,d,0x745b43,[x,H+.02,0]);
 for(const z of [-d/2+.1,0,d/2-.1])k.box(w,.13,.07,0x6d563f,[0,H+.1,z]);
 s.waves([-w/2-.2,H+.14,-d/2-.25],[-w/2-.2,H+.14,d/2+.25],[w/2+.2,H+.3,d/2+.25],[w/2+.2,H+.3,-d/2-.25],0x6f4c42);
 return s.done();
}
export const SHED=[2.6,2.1];
export function shed(){
 const r=dice(97),[w,d]=SHED,k=kit(),s=skin(k),p=around(w,d);
 for(let i=0;i<4;i++)s.wall(p[i],p[(i+1)%4],-.45,i===2?1.85:2.0,0x84674d,.14,true,r,.26);
 s.quad([-w/2,2,d/2],[w/2,2,d/2],[w/2,2.2,d/2],[-w/2,2.2,d/2],0x6d563f);
 for(const x of [-w/2,w/2])s.quad([x,1.84,-d/2],[x,2,d/2],[x,2.2,d/2],[x,1.86,-d/2],0x6d563f);
 k.box(w+.3,.06,d+.45,0x4a4b4a,[0,2.09,0],[.163,0,0]);
 k.box(.8,1.75,.04,0x5d6d5a,[-.55,.9,d/2+.02],[0,0,0],.75);k.box(.04,.1,.05,0x222222,[-.25,.95,d/2+.05]);
 k.box(.62,.5,.04,0xd6d2c4,[.65,1.35,d/2+.015]);k.box(.5,.38,.05,0x28343a,[.65,1.35,d/2+.02]);
 return s.done();
}
// Film over steel hoops, a little green behind it.
export const TUNNEL=[2.8,5.2];
export function tunnel(){
 const [w,d]=TUNNEL,k=kit(),s=skin(k).as(FILM),n=ultra?16:8,q=n/8,R=w/2,H=2.05,film=0xc3cbc4;
 const at=(i,z,m=1)=>{const a=Math.PI*i/n;return [-Math.cos(a)*R*m,Math.pow(Math.sin(a),.8)*H*m,z]};
 const tone=i=>!festive&&(i<q||i>=n-q)?0x9fae90:i<2*q||i>=n-2*q?0xb4c0ac:film;
 for(let j=0;j<4;j++)for(let i=0;i<n;i++){
  const a=-d/2+d*j/4,b=a+d/4,m=Math.PI*(i+.5)/n;
  s.quad(at(i,a),at(i+1,a),at(i+1,b),at(i,b),dark(tone(i),j%2?.96:1),[-Math.cos(m),Math.sin(m),0]);
 }
 for(const z of [-d/2,d/2])for(let i=0;i<n;i++){const [x,y]=at(i,z),[u,v]=at(i+1,z);s.quad([x,0,z],[u,0,z],[u,v,z],[x,y,z],0xb7c1b3,[0,0,Math.sign(z)])}
 for(let j=0;j<=4;j++)for(let i=0;i<n;i++)k.rod(.022,at(i,-d/2+d*j/4,1.012),at(i+1,-d/2+d*j/4,1.012),0x8f9692,3);
 k.box(.05,.25,d,0x6b5a46,[-R,-.02,0]);k.box(.05,.25,d,0x6b5a46,[R,-.02,0]);
 k.box(.9,1.75,.03,0xa3aea4,[0,.88,d/2+.02]);for(const x of [-.45,.45])k.box(.05,1.78,.05,0x75634c,[x,.89,d/2+.03]);k.box(.95,.05,.05,0x75634c,[0,1.77,d/2+.03]);
 return s.done();
}
const leaf=(s,x,y,z,r,yaw,tilt,color)=>{
 const c=Math.cos(yaw)*r,b=Math.sin(yaw)*r,h=Math.sin(tilt)*r,g=Math.cos(tilt)*r,p=Math.cos(yaw+1.57)*g,q=Math.sin(yaw+1.57)*g;
 s.quad([x-c*.5,y,z-b*.5],[x+c*.5,y,z+b*.5],[x+c*.4+p,y+h,z+b*.4+q],[x-c*.4+p,y+h,z-b*.4+q],color,[p*.6/r,.8,q*.6/r],.7);
};
// Two ridges of soil. `full` are potatoes, otherwise young rows of beet, onions and lettuce.
export const BED=[1.3,4.4];
export function bed(full){
 const r=dice(full?11:23),[w,d]=BED,s=skin().as(PLAIN),soil=0x4e4538,line=[[-.65,-.1],[-.48,.1],[-.3,.15],[-.1,.06],[.1,.06],[.3,.15],[.48,.1],[.65,-.1]];
 for(let i=1;i<line.length;i++)for(let j=0;j<4;j++){
  const [x,y]=line[i-1],[u,v]=line[i],a=-d/2+d*j/4,b=a+d/4;
  s.quad([x,y,b],[u,v,b],[u,v,a],[x,y,a],dark(soil,.86+.3*r()));
 }
 for(const q of [-1,1])s.quad([-.65,-.1,q*d/2],[.65,-.1,q*d/2],[.42,.13,q*d/2],[-.42,.13,q*d/2],dark(soil,.8));
 if(!festive)for(const x of [-.33,.33])for(let z=-d/2+.2;z<d/2-.1;z+=full?.3:.22){
  if(!full&&r()<.12)continue;
  const kind=full?0:x<0?1:2,n=full?9:kind===1?5:6;
  for(let i=0;i<n;i++){
   const a=i*2.4+r(),q=full?.1*r():.02,col=full?[0x41602c,0x4d6e33,0x587a3b][i%3]:kind===1?[0x5c8434,0x7b3a44][i%2]:[0x86a94c,0x749a40][i%2];
   leaf(s,x+Math.cos(a)*q+(r()-.5)*.05,.13+(full?r()*.22:0),z+Math.sin(a)*q,full?.24:kind===1?.17:.15,a,full?.5+r()*.5:kind===1?1.1:.6,dark(col,.85+.3*r()));
  }
 }
 return s.done();
}
// Currants and gooseberries. In winter only the canes are left.
export function currant(far){
 const r=dice(59),k=kit().as(PLAIN),s=skin(k).as(PLAIN);
 for(let i=0;i<(festive&&!far?16:5);i++){const a=i*2.4,q=.35+.3*r();k.rod(.012,[Math.cos(a)*.08,-.05,Math.sin(a)*.08],[Math.cos(a)*q,.65+.35*r(),Math.sin(a)*q],0x5d4a3a,3)}
 if(!festive){
  const core=new T.IcosahedronGeometry(.44,1);core.scale(1,.9,1);k.add(core,0x35502a,[0,.48,0],[0,0,0],.45);
  for(let i=0;i<(far?46:150);i++){
   const y=1-1.75*(i+.5)/(far?46:150),a=i*2.39996,q=Math.sqrt(1-y*y),m=.5+.1*r(),x=Math.cos(a)*q,z=Math.sin(a)*q,w=far?.2:.12;
   const t=[-Math.sin(a),0,Math.cos(a)],up=[-x*y,q*1.1,-z*y],c=[x*m,.5+y*.48,z*m],lift=.3+r()*.5;
   const at=(p,o)=>[0,1,2].map(j=>c[j]+t[j]*p*w+up[j]*o*w*(1-lift*.4)+[x,y,z][j]*o*w*lift);
   s.quad(at(-.5,-.5),at(.5,-.5),at(.42,.6),at(-.42,.6),dark([0x4f7434,0x5d8340,0x6c8f49,0x446a30][i%4],(.62+.34*(y+1)/2)*(.9+.2*r())),[x*.8,Math.max(.25,y),z*.8]);
   if(!far&&i%9===4){const b=at(0,.1).map((v,j)=>v+[x,y,z][j]*.05);s.quad(b,[b[0]+t[0]*.045,b[1],b[2]+t[2]*.045],[b[0]+t[0]*.045,b[1]-.09,b[2]+t[2]*.045],[b[0],b[1]-.09,b[2]],0x8f2230,[x,.3,z])}
  }
 }
 return s.done();
}
export const LINE=5;
export function clothesline(){
 const k=kit(),s=skin(k).as(PLAIN),r=dice(5),post=0x7d8a86;
 for(const q of [-1,1]){k.rod(.035,[q*LINE/2,-.3,0],[q*LINE/2,1.98,0],post);k.rod(.024,[q*LINE/2,1.95,-.55],[q*LINE/2,1.95,.55],post,5)}
 const sag=x=>1.95-.13*(1-(x/LINE*2)**2);
 for(const z of [-.5,0,.5])for(let i=0;i<6;i++)k.rod(.005,[-LINE/2+LINE*i/6,sag(-LINE/2+LINE*i/6),z],[-LINE/2+LINE*(i+1)/6,sag(-LINE/2+LINE*(i+1)/6),z],0xb9bcb8,3);
 const cloth=(x,z,w,h,color)=>{for(let i=0;i<4;i++){const a=x+w*i/4,b=a+w/4,f=.05*(i%2),g=.05-f,l=h*(.97+.06*r());s.quad([a,sag(a)-l,z+f*1.7],[b,sag(b)-l,z+g*1.7],[b,sag(b)+.01,z],[a,sag(a)+.01,z],dark(color,i%2?.93:1))}};
 cloth(-2.2,.5,1.5,1.12,0xd8d6cd);cloth(-.45,.5,.55,.62,0x5f7f9c);cloth(.3,.5,.5,.6,0xa95d55);cloth(1.05,.5,1.1,.95,0xc9bc93);
 cloth(-1.7,0,.45,.8,0x47546b);cloth(-1.1,0,.5,.55,0xc8c4ba);cloth(.7,-.5,.85,.5,0x8fa68c);
 return s.done();
}
export function bench(){
 const k=kit(),wood=0x8b6f52;
 for(const x of [-.65,.65]){k.box(.07,.46,.34,0x5c4a39,[x,.18,0]);k.box(.07,.5,.05,0x5c4a39,[x,.66,-.2],[-.16,0,0])}
 for(const z of [-.12,.02,.15])k.box(1.65,.035,.12,wood,[0,.43,z]);
 for(const y of [.62,.79])k.box(1.65,.1,.03,wood,[0,y,-.18-(y-.45)*.16],[-.16,0,0]);
 return k.done();
}
export function barrel(){
 const k=kit(),add=(r,R,h,y,c)=>k.add(new T.CylinderGeometry(r,R,h,14,1,true),c,[0,y,0],[0,0,0],.8);
 add(.29,.27,.88,.42,0xe8e8e8);for(const y of [.27,.58])add(.305,.305,.035,y,0xc8c8c8);add(.3,.3,.03,.86,0xb5b5b5);
 k.add(new T.CircleGeometry(.28,14),0x28343a,[0,.79,0],[-Math.PI/2,0,0]);
 return k.done();
}
export function wheelbarrow(){
 const k=kit(),s=skin(k),pan=0x5a6f5e,a=[[-.2,.32,-.22],[.2,.32,-.22],[.2,.3,.3],[-.2,.3,.3]],b=[[-.32,.62,-.36],[.32,.62,-.36],[.3,.6,.56],[-.3,.6,.56]];
 s.quad(...a,dark(pan,.7));for(let i=0;i<4;i++)s.quad(a[i],a[(i+1)%4],b[(i+1)%4],b[i],pan);
 for(const x of [-1,1]){k.rod(.018,[x*.27,.62,-.95],[x*.17,.3,.1],0x4b4f50,5);k.rod(.018,[x*.17,.3,.1],[x*.05,.18,.62],0x4b4f50,5);k.rod(.018,[x*.2,.34,-.2],[x*.24,0,-.3],0x4b4f50,5)}
 k.add(new T.CylinderGeometry(.18,.18,.07,12),0x1f2021,[0,.18,.64],[0,0,Math.PI/2]);
 return s.done();
}
export function sandbox(){
 const k=kit(),c=[0x9c5c48,0x5f7f8c,0xb59a55,0x6d875a];
 for(let i=0;i<4;i++){const a=i*Math.PI/2;k.box(1.8,.34,.07,c[i],[Math.sin(a)*.87,.06,Math.cos(a)*.87],[0,a,0],.8);k.box(1.72,.035,.2,dark(c[i],1.1),[Math.sin(a)*.84,.235,Math.cos(a)*.84],[0,a,0])}
 k.box(1.7,.1,1.7,0xc7b184,[0,.09,0]);
 const heap=new T.ConeGeometry(.38,.2,9);k.add(heap,0xcfba8e,[.2,.2,-.15]);
 k.add(new T.CylinderGeometry(.1,.075,.16,9),0xb5423a,[-.4,.22,.3]);
 return k.done();
}
export function compost(){
 const k=kit(),r=dice(31);
 for(const x of [-.5,.5])for(const z of [-.5,.5])k.box(.07,1.1,.07,0x5f4d3b,[x,.45,z]);
 for(let i=0;i<4;i++)for(let j=0;j<5;j++){const a=i*Math.PI/2;k.box(1.02,.11,.025,dark(0x7d6952,.85+.3*r()),[Math.sin(a)*.5,.12+j*.19,Math.cos(a)*.5],[0,a,0])}
 k.box(.93,.75,.93,0x40352a,[0,.33,0]);k.add(new T.ConeGeometry(.6,.25,7),festive?0x4b3e30:0x56603a,[0,.8,0]);
 return k.done();
}
// Split birch and alder against a wall, sheets of old slate on top.
export const WOOD=2.3;
export function firewood(){
 const k=kit(),s=skin(k),r=dice(17),n=15,h=6,step=WOOD/n;
 k.box(WOOD-.04,1.02,.33,0x4a3d31,[0,.5,-.03]);
 for(let j=0;j<h;j++)for(let i=0;i<n;i++){
  const x=-WOOD/2+step*(i+.5+(j%2?.25:-.1)),y=.08+j*.168,q=.066+.016*r(),z=.15+.05*r(),c=dark([0xc6a676,0xb89363,0xd2b88c,0xa9764a][Math.floor(r()*4)],.85+.25*r()),a=r();
  if(ultra){splitLog(k,x,y,z+.03*r(),q*1.24,r,c);continue}
  const p=[0,1,2,3,4,5].map(m=>[x+Math.cos(a+m*1.0472)*q,y+Math.sin(a+m*1.0472)*q,z]);
  s.quad(p[0],p[1],p[2],p[3],c,[0,.2,1]);s.quad(p[3],p[4],p[5],p[0],c,[0,.2,1]);
 }
 for(const x of [-1,1])k.box(.07,1.15,.4,0x6a5643,[x*(WOOD/2+.01),.5,0]);
 s.waves([-WOOD/2-.12,1.06,.3],[WOOD/2+.12,1.06,.3],[WOOD/2+.12,1.15,-.22],[-WOOD/2-.12,1.15,-.22],0x8e8f89);
 return s.done();
}
// The frame for beating carpets that stands behind every block of flats.
export function carpetFrame(){
 const k=kit(),c=0x5d7a63;
 for(const x of [-1.1,1.1])k.rod(.04,[x,-.3,0],[x,1.62,0],c,8);
 k.rod(.036,[-1.16,1.6,0],[1.16,1.6,0],c,8);k.rod(.03,[-1.1,1,0],[1.1,1,0],c,6);
 k.box(.9,.01,.03,0x7d3b36,[.35,1.645,0]);for(const z of [-.05,.05])k.box(.9,.72,.02,0x7d3b36,[.35,1.29,z]);k.box(.72,.52,.026,0xb08a57,[.35,1.29,.05]);k.box(.5,.32,.032,0x7d3b36,[.35,1.29,.05]);
 return k.done();
}
