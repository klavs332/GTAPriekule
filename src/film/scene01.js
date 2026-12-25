// Scene 01, "Pie veikala Gaisma": how Tomass gets the player to the start. A phone shows how the yellow Getz beat the Golf, then the
// crate of the player goes from the boot of the Getz into the Golf while he is still in the shop. The key in the Getz ends it.
// The places are in metres from the middle between the two boots at the kerb: x to the shop door, z along the street, y up from the asphalt.
import * as T from 'three';
import {castActor} from './actors.js';
import {bootLid,crate,phone} from './props.js';
import {clamp,drift,during,footwork,keyed,mix,puppet,rise,stride,turned} from './puppet.js';
import {mouths} from './voice.js';
import {makeCar} from '../cars.js';
import {enamel} from '../car.js';
import video from './voices/video.mp3';
import garam from './voices/garam.mp3';
import pizgi from './voices/pizgi.mp3';
import cits from './voices/cits.mp3';
import kaste from './voices/kaste.mp3';
import nolikt from './voices/nolikt.mp3';
import gredzens from './voices/gredzens.mp3';
import aizbrauc from './voices/aizbrauc.mp3';
import starteris from './voices/starteris.mp3';
import cirtiens from './voices/cirtiens.mp3';
import klikskis from './voices/klikskis.mp3';
import drebes from './voices/drebes.mp3';
import durvis from './voices/durvis.mp3';
import solis1 from './voices/solis1.mp3';
import solis2 from './voices/solis2.mp3';
import solis3 from './voices/solis3.mp3';
import solis4 from './voices/solis4.mp3';

export const id='pie-gaismas',length=19,title='Pie veikala Gaisma',clouds=4;
const PI=Math.PI,v=(x,y,z)=>new T.Vector3(x,y,z),PLACE=[-182.4,-799];
/** The cuts: the phone in his hand, out of the shop, the key. */
export const HAND=4.3,OUT=12.7,KEY=17.1;
// The video begins again and is stopped before the finish.
export const AGAIN=3.0,STOP=4.05,film=t=>t<AGAIN?t:Math.min(t,STOP)-AGAIN+1.12,HALT=film(STOP);

export const clips={video,garam,pizgi,cits,kaste,nolikt,gredzens,aizbrauc,starteris,cirtiens,klikskis,drebes,durvis,solis1,solis2,solis3,solis4};
export const where={tomass:0,gatis:-70,golf:-30,getz:30,dash:0};
const steps=(list,gain,at)=>list.map((t,i)=>({t:t-.06,clip:'solis'+(1+i%4),gain,at}));
/** When the soles of Tomass come down, left and right in turn. */
export const LANDS=[-2,-1,6.95,7.4,7.85,8.3,8.7,9.0,13.9,14.15,14.4,14.65,15.45,15.8];
export const cues=[{t:0,clip:'garam',gain:.8,at:'dash'},{t:STOP,clip:'klikskis',gain:.7,at:'dash'},
 {t:5.05,clip:'drebes',gain:.6,at:'tomass'},{t:5.75,clip:'kaste',gain:.8,at:'getz'},...steps(LANDS.slice(2,8),.5,'tomass'),{t:9.25,clip:'nolikt',gain:.8,at:'golf'},
 {t:OUT+.05,clip:'durvis',gain:.4,at:'gatis'},...steps([13.0,13.55,14.1,14.65],.45,'dash'),{t:13.0,clip:'kaste',gain:.35,at:'golf'},{t:14.72,clip:'gredzens',gain:.9,at:'golf'},{t:15.42,clip:'cirtiens',gain:.9,at:'golf'},{t:15.55,clip:'aizbrauc',gain:.8,at:'golf'},
 {t:KEY+.15,clip:'starteris',gain:.9,at:'dash'}].sort((a,b)=>a.t-b.t);
export const speech=[
 {t:.15,end:3.0,who:'puika',text:'Gati, bļāviens, tas tak ir Getzs!',clip:'video',gain:1.2},
 {t:5.6,end:7.75,who:'gatis',text:'Tu ko, viņam alu pizģī?',clip:'pizgi'},
 {t:9.25,end:12.65,who:'tomass',text:'A tu zini citu veidu, kā viņu šovakar dabūt uz starta?',clip:'cits'}];
export const crowd=()=>0;
export const mouth=mouths(speech,{cits:[.75,'a.07 t.19 u.23 z.39 i.45 n.49 i.53 c.73 i.81 t.85 u.97 v1.07 e1.15 i1.23 d1.31 u1.35 _1.41 k1.67 ā1.69 v1.87 i1.89 ņ1.93 u1.97 š2.09 o2.17 v2.25 a2.27 k2.35 a2.37 r2.43 d2.53 a2.57 b2.63 ū2.69 t2.73 u2.83 z2.89 s3.03 t3.07 a3.15 r3.21 t3.31 a3.33 _3.45']});

// --- the cars: [x, z] of the middle and the way they look
const GETZ_REAR=1.93,GOLF_REAR=1.97,GAP=1.36;
const PARKED={getz:[0,-GAP-GETZ_REAR,0],golf:[0,GAP+GOLF_REAR,PI]};
const race=s=>{const u=s-HALT;return {getz:[-4.6,-2.2+21.5*u+.35*u*u,PI],golf:[-1.6,-3.25+20.6*u,PI]}}; // half a bonnet ahead where it is stopped
const leaving=t=>{const s=Math.max(0,t-15.75);return [-.55*Math.min(1,(1.3*s*s)/7)**2*3,PARKED.golf[1]+1.35*s*s,PI]};
const lidGetz=1.32,lidGolf=t=>1.32*(1-rise(t,15.18,15.44)**2);

// --- Tomass. yaw 0 looks along the street to the Golf, half a turn to the Getz.
const spot=keyed([[0,0,-.98],[6.6,0,-.96],[7.6,.20,-.30,'go'],[8.5,.10,.55,'go'],[9.0,0,.92],[13.8,0,.88],[14.3,.70,.95,'go'],[14.65,1.10,1.18],[15.3,1.10,1.10],[15.9,1.25,.55]]);
const facing=keyed([[0,PI],[6.65,PI],[7.6,1.75,'go'],[8.75,0],[13.8,0],[14.25,.35,'go'],[14.6,-.75],[15.1,-.75],[15.45,-.55],[15.95,1.2]]);
const stance=()=>[.12,.05],path=t=>[...spot(t),...facing(t),...stance()];
export const feet=footwork(path,LANDS);const beats=stride(LANDS);
const pace=t=>{const a=spot(t-.08),b=spot(t+.08);return clamp(Math.hypot(a[0]-b[0],a[1]-b[1])/.16/1.4)};
const lean=keyed([[0,.55],[4.9,.60],[5.75,.62],[6.6,.02],[8.8,.02],[9.35,.52],[9.75,.46],[10.4,.14],[12.6,.12],[12.8,.42],[13.2,.10],[13.6,.10],[13.95,.38],[14.25,.05],[14.6,.10],[15.12,.02],[15.42,.30],[15.8,.04]]);
/** The crate: its middle, turned about y. The mended handle looks to its own +X. */
const box=keyed([[0,0,.76,-1.72,0],[5.6,0,.76,-1.72,0],[6.0,0,.93,-1.68,0],[6.6,0,1.04,-1.17,0]]);
const carried=t=>{ // in front of his belly
 const [x,z]=spot(t),[yaw]=facing(t);return [x+.40*Math.sin(yaw),1.04+.012*Math.cos(4*PI*beats(t))*pace(t),z+.40*Math.cos(yaw),yaw+PI];
};
const IN=[0,.765,1.72];
const crateAt=t=>{
 if(t<6.6)return box(t);
 const c=carried(t);if(t<8.75)return c;
 const k=rise(t,8.8,9.35),down=rise(t,9.0,9.4),show=during(t,12.8,13.15,13.6,13.95); // lifted once more, so that the player sees his own crate
 return [mix(c[0],IN[0],k)+.06*show,mix(c[1]+.06*Math.sin(PI*k),IN[1],down)+.36*show,mix(c[2],IN[2],k)-.36*show,PI-PI*rise(t,12.75,13.1)*.98];
};
const unit=a=>{const l=Math.hypot(...a);return a.map(q=>q/l)};
const lerp=(a,b,k)=>{const l=(p,q)=>p.map((n,i)=>mix(n,q[i],k)),m=c=>Array.isArray(c)?c:[c,c,c,c,c];return {at:l(a.at,b.at),pole:l(a.pole,b.pole),f:unit(l(a.f,b.f)),palm:unit(l(a.palm,b.palm)),curl:l(m(a.curl),m(b.curl)),shrug:mix(a.shrug||0,b.shrug||0,k),reach:mix(a.reach||0,b.reach||0,k),hang:mix(a.hang||0,b.hang||0,k)}};
/** In the metres of his body: to his left, up, ahead. */
const local=t=>{const [x,z]=spot(t),[yaw]=facing(t),s=Math.sin(yaw),c=Math.cos(yaw);return {at:(l,u,a)=>[x+c*l+s*a,u,z-s*l+c*a],to:(l,u,a)=>unit([c*l+s*a,u,-s*l+c*a])}};
const hold=(t,q)=>{ // a hand under the rim of the short side
 const {at,to}=local(t),[x,y,z]=crateAt(t),m=local(t),[yaw]=facing(t),c=Math.cos(yaw),s=Math.sin(yaw);
 return {at:[x+c*q*.235-s*.03,y+.055,z-s*q*.235-c*.03],pole:at(q*.62,.75,-.25),f:to(-q*.18,-.35,.92),palm:to(-q,-.1,-.05),curl:[.35,.7,.75,.78,.8]};
};
const hang=(t,q)=>{const {at,to}=local(t),k=pace(t),a=-q*Math.cos(2*PI*beats(t))*k*.6;return {at:at(q*.25,.87+.04*Math.abs(a),.05+.22*a),pole:at(q*.42,1.05,-.6),f:to(-q*.08,-1,.12),palm:to(-q,-.1,-.1),curl:.36,hang:1}};
const palmUp=(t)=>{const {at,to}=local(t),n=.02*Math.sin(t*5.2);return {at:at(-.33,1.12+n,.30),pole:at(-.55,.75,-.2),f:to(-.35,.12,.9),palm:to(.15,.95,.1),curl:[.1,.16,.2,.26,.34]}};
const ROOF=[.60,1.47,2.02];
const knock=t=>{let k=0;for(const b of [14.80,15.02])k=Math.max(k,1-Math.abs(t-b)/.085);return clamp(k)};
const over=t=>({at:[ROOF[0]+.10,ROOF[1]+.13-.075*knock(t),ROOF[2]-.13],pole:[1.5,1.1,.9],f:unit([-.55,-.25,.75]),palm:unit([-.1,-.97,-.2]),curl:[.4,.62,.7,.72,.74],shrug:.25,reach:.2});
const lidEdge=t=>{const a=lidGolf(t),y0=1.42,z0=GAP+GOLF_REAR-1.50,r=.72,q=a+.42;return [.36,y0-r*Math.cos(q)+.02,z0-r*Math.sin(q)-.04]}; // the lower edge of the lid of the Golf, which looks the other way
const slam=t=>({at:lidEdge(Math.min(t,15.44)),pole:[1.4,1.2,.4],f:unit([-.75,.2,.5]),palm:unit([.05,-.5,.86]),curl:[.1,.2,.2,.22,.25],shrug:.3,reach:.35});
const under=t=>{const [x,y,z]=crateAt(t);return {at:[x+.02,y-.165,z-.20],pole:[.75,.7,.5],f:unit([.05,.1,.98]),palm:unit([0,1,-.1]),curl:.12}};
const leftHand=t=>{const h=lerp(hold(t,1),under(t),during(t,12.7,12.95,13.6,13.85)),s=hang(t,1);if(t<9.75)return h;if(t<12.7)return lerp(h,{...h},1);return lerp(h,s,rise(t,13.85,14.2))};
const rightHand=t=>{
 const h=hold(t,-1),s=hang(t,-1);if(t<9.85)return h;
 if(t<12.65)return lerp(h,palmUp(t),during(t,9.9,10.4,12.1,12.6));
 if(t<14.2)return lerp(h,s,rise(t,13.85,14.2));
 let n=lerp(s,over(t),rise(t,14.35,14.72));n=lerp(n,slam(t),rise(t,15.06,15.2));return lerp(n,s,rise(t,15.46,15.85));
};
const EYES=[2.05,1.66,.35],DOOR=[[7.6,1.72,.75],[5.3,1.70,.55]];
const out=t=>{const k=rise(t,OUT-.3,15.0),b=1-rise(t,14.7,15.1);return [mix(DOOR[0][0],DOOR[1][0],k),DOOR[0][1]+.022*b*Math.sin((t-OUT)*11.4),mix(DOOR[0][2],DOOR[1][2],k)]};
const LOOK={GATIS:EYES};
const watch=t=>{
 const list=[[0,[0,.8,-1.7]],[6.3,[.6,1.0,0]],[7.3,[0,1.0,1.7]],[9.35,LOOK.GATIS],[11.05,[0,.85,1.7]],[11.6,LOOK.GATIS],[12.8,[0,.8,1.7]],[13.05,out(t)],[14.5,ROOF],[14.78,out(t)],[15.12,[.3,1.6,1.0]],[15.5,out(t)]];
 let i=list.length-1;while(i&&t<list[i][0])i--;const b=v(...list[i][1]);return i?v(...list[i-1][1]).lerp(b,rise(t,list[i][0],list[i][0]+.35)):b;
};

/** The pictures: a camera of its own in all of them but the last. */
export function view(t){
 const base={left:0,down:0,roll:0,x:0,y:0,z:0,focus:4,open:.2,steady:0,grade:1,bars:1,away:true};
 if(t<HAND){
  const s=film(t),{getz}=race(s),shake=.35;
  return {...base,grade:.55,open:0,eye:[3.4+.03*drift(t*3,1),1.35+.03*drift(t*4,2),5.6],at:[-3.0,.85+.25*shake*drift(t*3.3,3),Math.min(getz[1]+.9,7)],roll:.05*drift(t*2.2,4),fov:34,phone:{clock:'0:0'+Math.floor(s),still:t>=STOP,part:clamp(s/4)}};
 }
 if(t<OUT){ // over the phone of Gatis into the yard
  const h=.006*drift(t*1.3,5),k=rise(t,HAND+.75,HAND+1.35),to=rise(t,6.7,8.7),near=rise(t,9.2,9.9),[x,z]=spot(t);
  const at=v(mix(-.1,.0,to),mix(1.12,1.02,to)+.36*near,mix(-1.15,z+.45,to)).lerp(v(x+.02,1.53,z+.02),near*.75);
  return {...base,eye:[EYES[0]+.01*drift(t,6),EYES[1]+h,EYES[2]],at:[at.x,at.y+.004*drift(t*1.9,7),at.z],roll:.006*drift(t,8),fov:mix(mix(46,52,k),33,near),focus:mix(.36,mix(2.3,1.95,near),k),open:mix(.7,.45,k)};
 }
 if(t<KEY){
  const e=out(t),look=rise(t,15.7,16.8),near=during(t,12.95,13.15,13.65,13.95);
  return {...base,eye:e,at:[mix(.35,.2,look)+.01*drift(t,9),mix(1.12,1.0,look)+.16*near,mix(1.25,2.8,look)],roll:.007*drift(t*1.2,3),fov:mix(17,30,rise(t,13.7,14.5))+8*look-6*near,focus:e[0],open:.3};
 }
 const q=rise(t,KEY,KEY+.5);
 return {...base,away:false,left:.98,down:.30,x:.455,y:-.305,z:-.38,roll:.02*drift(t*2,3)+.012*(t>KEY+.5?Math.sin(t*70)*Math.exp(-(t-KEY-.5)*2.4):0),grade:.7,fov:34-3*q,focus:.33,open:.8};
}
export const pedal=()=>0;

/** The hand of Gatis round his phone. The thumb is black with oil. */
function grip(shot){
 const g=new T.Group(),skin=enamel(0xa9765a,30,0x2a2018),oil=enamel(0x3a2a20,50,0x3a332c),p=phone('',{lying:false});g.add(p);
 const screen=p.children[1];screen.material=new T.MeshBasicMaterial({map:shot,color:0xffffff});
 const add=(o,m,x,y,z,rx=0,ry=0,rz=0)=>{const q=new T.Mesh(o,m);q.position.set(x,y,z);q.rotation.set(rx,ry,rz);q.castShadow=q.receiveShadow=q.userData.moves=true;g.add(q);return q};
 for(let i=0;i<4;i++)add(new T.CapsuleGeometry(.0088,.030,5,10),skin,-.040,.030-.022*i,-.004,0,.5,PI/2);
 add(new T.SphereGeometry(.040,18,12),skin,.020,-.060,-.030).scale.set(1.15,1.2,.6);
 const arm=add(new T.CylinderGeometry(.044,.030,.30,18),skin,.050,-.225,-.045,.12,0,.20);
 const thumb=new T.Group();thumb.position.set(.046,-.045,.004);g.add(thumb);
 const bone=(m,r,l,x,y,z,rz)=>{const q=new T.Mesh(new T.CapsuleGeometry(r,l,6,12),m);q.position.set(x,y,z);q.rotation.z=rz;q.castShadow=q.userData.moves=true;thumb.add(q);return q};
 bone(skin,.0112,.036,-.006,.018,.006,.35);bone(oil,.0106,.022,-.022,.048,.010,.62);
 const nail=bone(enamel(0x5a4638,80,0x554a40),.0066,.007,-.0265,.0545,.0165,.62);nail.scale.z=.45;
 return {group:g,thumb,arm};
}
/** The key in its lock beside the wheel, and the fingers on it. */
function ignition(){
 const g=new T.Group(),turn=new T.Group(),steel=enamel(0x9a9c9e,160,0xffffff),black=enamel(0x121315,60,0x4a4a4a),skin=enamel(0xa87a60,30,0x2a2018);
 const add=(to,o,m,x,y,z,rx=0,ry=0,rz=0)=>{const q=new T.Mesh(o,m);q.position.set(x,y,z);q.rotation.set(rx,ry,rz);q.castShadow=q.receiveShadow=q.userData.moves=true;to.add(q);return q};
 add(g,new T.CylinderGeometry(.021,.023,.026,28).rotateX(PI/2),black,0,0,-.012);add(g,new T.TorusGeometry(.0150,.0022,8,28),steel,0,0,.002);
 add(turn,new T.BoxGeometry(.0022,.0085,.024),steel,0,0,.012);add(turn,new T.CapsuleGeometry(.0125,.012,6,14).scale(.42,1,1),black,0,0,.036);
 const ring=add(turn,new T.TorusGeometry(.011,.0011,6,24),steel,0,-.022,.043,0,PI/2);const tag=add(turn,new T.BoxGeometry(.0035,.040,.021),enamel(0xe0a30c,90,0xc9b68a),0,-.052,.043);
 // Thumb and forefinger, the others behind them.
 for(const [x,y,z,rx,rz,l] of [[.0125,.004,.052,1.05,.10,.034],[-.0125,.000,.054,1.10,-.10,.030],[-.022,-.012,.066,1.2,-.2,.030],[-.030,-.026,.074,1.25,-.25,.026]])add(turn,new T.CapsuleGeometry(.0086,l,6,12),skin,x,y,z,rx,0,rz);
 add(turn,new T.SphereGeometry(.036,16,12),skin,-.004,-.030,.105).scale.set(1.1,.85,1.2);add(turn,new T.CylinderGeometry(.027,.034,.22,16).rotateX(PI/2),enamel(0x2b3a4c,8,0x101010),-.002,-.052,.235,.20);
 g.add(turn);return {group:g,turn,ring,tag};
}
export async function build(host){
 const actor=await castActor('tomass'),rig=puppet(actor),set=new T.Group(),inside=new T.Group();set.name='Aina · '+title;set.matrixAutoUpdate=inside.matrixAutoUpdate=false;
 actor.group.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.userData.moves=true;if(/skin|hair|beard|brow/.test(o.name))o.receiveShadow=false}});
 const cars={getz:makeCar('getz',{remote:true}),golf:makeCar('golf',{remote:true,color:'#8d9498',plate:'GATIS'})};
 for(const c of Object.values(cars)){c.group.rotation.order='YXZ';set.add(c.group)}
 const lids={getz:bootLid(cars.getz,{line:[[.62,1.90],[.95,1.88],[1.1,1.66],[1.42,1.48]]}),golf:bootLid(cars.golf,{line:[[.66,1.93],[1.0,1.88],[1.12,1.80],[1.44,1.50]]})};
 const box=crate(),shot=new T.WebGLRenderTarget(405,720,{samples:4}),hand=grip(shot.texture),key=ignition(),inv=new T.Matrix4(),p=v(0,0,0);
 set.add(actor.group,box,hand.group,inside);inside.add(key.group);
 const place=(c,[x,z,yaw],tilt=0)=>{const g=cars[c].group;g.position.set(x,stage.floor(x,z)+.02,z);g.rotation.set(tilt,yaw,0)};
 let taken=false,over=false;
 const stage={set,rig,actor,cars,lids,box,hand,key,star:[actor.group],place,
  fix(matrix){
   const y=host.floor(...PLACE);set.matrix.makeTranslation(PLACE[0],y,PLACE[1]);set.matrixWorldNeedsUpdate=true;set.updateMatrixWorld(true);inv.copy(set.matrixWorld).invert();
   inside.matrix.multiplyMatrices(inv,matrix);inside.matrixWorldNeedsUpdate=true;
   if(!taken&&host.renderer){taken=true;still()}
  },
  floor(x,z){return host.floor(x+PLACE[0],z+PLACE[1])-set.matrix.elements[13]},
  hide(on){const now=host.golf()?.group;if(now&&now.visible===on)now.visible=!on},
  leave(){stage.hide(false);stage.dispose()},
  dispose(){if(over)return;over=true;actor.dispose?.();for(const c of Object.values(cars))c.dispose?.();set.removeFromParent();shot.dispose()}
 };
 /** The moment at which the video is stopped, for the screen of his phone. */
 function still(){
  const {renderer:r,scene}=host,cam=new T.PerspectiveCamera(34,9/16,.1,900),was=r.getRenderTarget(),parent=set.parent;
  scene.add(set);pose(STOP,stage);const w=view(STOP);cam.position.set(...w.eye).applyMatrix4(set.matrixWorld);cam.lookAt(v(...w.at).applyMatrix4(set.matrixWorld));cam.updateMatrixWorld(true);
  r.setRenderTarget(shot);r.render(scene,cam);r.setRenderTarget(was);if(!parent)set.removeFromParent();stage.hide(false);
 }
 return stage;
}
export function pose(t,stage){
 const {rig,actor,cars,lids,box,hand,key,place}=stage,shop=t>=HAND;
 stage.hide(t<KEY);
 if(shop){place('getz',PARKED.getz);place('golf',leaving(t),-.018*during(t,15.8,16.1,16.6,17));lids.getz.open(lidGetz);lids.golf.open(lidGolf(t))}
 else{const r=race(film(t));place('getz',r.getz,.004*Math.sin(t*31));place('golf',r.golf,.004*Math.sin(t*27));lids.getz.open(0);lids.golf.open(0)}
 for(const c of Object.values(cars)){c.group.visible=t<KEY;const way=shop?(c===cars.golf?1.35*Math.max(0,t-15.75)**2:0):21*film(t);for(const w of c.wheels||[])w.rolling.rotation.x=-way/.307}
 key.group.visible=t>=KEY;key.group.position.set(-.165,.800,-.300);key.group.rotation.set(-.30,.10,0);key.turn.rotation.z=-.95*rise(t,KEY+.18,KEY+.40)+.35*rise(t,KEY+.95,KEY+1.1);
 const seen=t>=HAND&&t<HAND+1.7;hand.group.visible=seen;
 if(seen){ // held into the picture, then it sinks
  const k=rise(t,HAND+.75,HAND+1.55),w=view(t),e=v(...w.eye),f=v(...w.at).sub(e).normalize(),r=f.clone().cross(v(0,1,0)).normalize(),u=r.clone().cross(f);
  hand.group.position.copy(e).addScaledVector(f,.36).addScaledVector(r,.035+.004*drift(t*2,1)).addScaledVector(u,-.012-.42*k);
  hand.group.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(r,u,f.clone().negate())).multiply(new T.Quaternion().setFromEuler(new T.Euler(-.12-.9*k,-.10,.06)));
  hand.thumb.rotation.z=-.55*rise(t,HAND+.35,HAND+.65);hand.thumb.rotation.x=.35*rise(t,HAND+.35,HAND+.65);
 }
 const on=shop&&t<KEY;actor.group.visible=box.visible=on;if(!on)return;
 const [cx,cy,cz,turn]=crateAt(t),gone=t>15.45?leaving(t):PARKED.golf;box.position.set(cx+gone[0]*(t>15.45),cy,cz+(t>15.45?gone[1]-PARKED.golf[1]:0));box.rotation.set(0,turn,0);
 const [x,z]=spot(t),[yaw]=facing(t),[fwd]=lean(t),walk=pace(t),beat=2*PI*beats(t),breath=Math.sin(t*1.7)*.01,look=watch(t),sy=Math.sin(yaw),cy2=Math.cos(yaw);
 const d=look.clone().sub(v(x+sy*fwd*.5,1.58-.2*fwd,z+cy2*fwd*.5));let a=Math.atan2(d.x,d.z)-yaw;a-=Math.round(a/(2*PI))*2*PI;a=clamp(a,-1.2,1.2);
 const chest=turned(yaw+a*.22,fwd+breath,0),hips=turned(yaw+.10*walk*Math.cos(beat),fwd*.45,0),head=turned(yaw+a*.92,clamp(-Math.atan2(d.y,Math.hypot(d.x,d.z)),-.45,.6)*.85+.03*Math.sin(t*6.8)*during(t,9.4,9.8,12,12.5),.05*during(t,9.4,9.9,12.2,12.7));
 rig.pose({chest,hips,head,at:v(x-sy*fwd*.22+cy2*.02*walk*Math.cos(beat),rig.hipHeight-.015-.03*fwd-.02*walk*Math.cos(beat*2-.5),z-cy2*fwd*.22),held:0,feet:[feet(1,t),feet(-1,t)],floor:stage.floor,left:leftHand(t),right:rightHand(t)});
 const [ex,ey]=rig.towards(look);actor.look(clamp(ex,-.55,.55),clamp(ey,-.35,.35));
 const m=mouth('tomass',t),sly=during(t,9.4,10,12.4,12.9)+during(t,13.6,14,17,17.5);
 actor.face({...m,jaw:Math.min(.45,m.jaw||0),smile:(m.round?0:.0)+.35*sly,squint:.28,sneer:.12*sly,browUp:.35*during(t,9.4,9.7,10.6,11.2),press:.15*(1-sly),blink:Math.max(0,...[5.2,7.4,9.2,10.9,12.5,13.6,15.3,16.6].map(b=>1-Math.abs(t-b)/.085))});
}
