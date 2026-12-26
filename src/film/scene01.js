// Scene 01, "Pie veikala Gaisma": how Tomass gets the player to the start. A phone shows how the yellow Getz beat the Golf, then the
// crate of the player goes from the boot of the Getz into the Golf while he is still in the shop. The key in the Getz ends it.
// The places are in metres from the middle between the two boots at the kerb: x to the shop door, z along the street, y up from the asphalt.
import * as T from 'three';
import {castActor} from './actors.js';
import {BOOTS,bootLid,crate,phone,rimAt,rimHold} from './props.js';
import {clamp,drift,during,keyed,mix,puppet,rise,stride,turned} from './puppet.js';
import {acting,body,glances,hands} from './kit.js';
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
export const cuts=[HAND,OUT,KEY];
// The lid falls shut, he knocks on the roof twice, the Golf goes.
const SHUT=14.68,KNOCKS=[15.34,15.56],GOES=15.86;
// The video begins again and is stopped before the finish.
export const AGAIN=3.0,STOP=4.05,film=t=>t<AGAIN?t:Math.min(t,STOP)-AGAIN+1.12,HALT=film(STOP);

export const clips={video,garam,pizgi,cits,kaste,nolikt,gredzens,aizbrauc,starteris,cirtiens,klikskis,drebes,durvis,solis1,solis2,solis3,solis4};
export const where={tomass:0,gatis:-70,golf:-30,getz:30,dash:0};
const steps=(list,gain,at)=>list.map((t,i)=>({t:t-.06,clip:'solis'+(1+i%4),gain,at}));
/** When the soles of Tomass come down, left and right in turn. */
export const LANDS=[-2,-1,6.95,7.4,7.85,8.3,8.7,9.0,14.02,14.3,14.78,15.0,15.22,15.42,15.95,16.25,16.55];
export const cues=[{t:0,clip:'garam',gain:.8,at:'dash'},{t:STOP,clip:'klikskis',gain:.7,at:'dash'},
 {t:5.05,clip:'drebes',gain:.6,at:'tomass'},{t:5.75,clip:'kaste',gain:.8,at:'getz'},...steps(LANDS.slice(2,8),.5,'tomass'),{t:9.25,clip:'nolikt',gain:.8,at:'golf'},
 {t:OUT+.05,clip:'durvis',gain:.4,at:'gatis'},...steps([13.0,13.55,14.1,14.65],.45,'dash'),{t:13.72,clip:'kaste',gain:.35,at:'golf'},{t:SHUT-.02,clip:'cirtiens',gain:.9,at:'golf'},{t:KNOCKS[0]-.08,clip:'gredzens',gain:.9,at:'golf'},{t:15.7,clip:'aizbrauc',gain:.8,at:'golf'},
 {t:KEY+.15,clip:'starteris',gain:.9,at:'dash'}].sort((a,b)=>a.t-b.t);
export const speech=[
 {t:.15,end:3.0,who:'puika',text:'Gati, bļāviens, tas tak ir Getzs!',clip:'video',gain:1.2},
 {t:5.6,end:7.6,who:'gatis',text:'Tu ko, viņam alu pizģī?',clip:'pizgi'},
 {t:9.25,end:12.65,who:'tomass',text:'A tu zini citu veidu, kā viņu šovakar dabūt uz starta?',clip:'cits'}];
export const crowd=()=>0;
export const mouth=mouths(speech,{cits:[.75,'a.07 t.19 u.23 z.39 i.45 n.49 i.53 c.73 i.81 t.85 u.97 v1.07 e1.15 i1.23 d1.31 u1.35 _1.41 k1.67 ā1.69 v1.87 i1.89 ņ1.93 u1.97 š2.09 o2.17 v2.25 a2.27 k2.35 a2.37 r2.43 d2.53 a2.57 b2.63 ū2.69 t2.73 u2.83 z2.89 s3.03 t3.07 a3.15 r3.21 t3.31 a3.33 _3.45']});

// --- the cars: [x, z] of the middle and the way they look
const GETZ_REAR=1.93,GOLF_REAR=1.97,GAP=1.36;
const PARKED={getz:[0,-GAP-GETZ_REAR,0],golf:[0,GAP+GOLF_REAR,PI]};
const race=s=>{const u=s-HALT;return {getz:[-4.6,-2.2+21.5*u+.35*u*u,PI],golf:[-1.6,-3.25+20.6*u,PI]}}; // half a bonnet ahead where it is stopped
const leaving=t=>{const s=Math.max(0,t-GOES);return [-.55*Math.min(1,(1.3*s*s)/7)**2*3,PARKED.golf[1]+1.35*s*s,PI]};
const lidGetz=1.66,falling=keyed([[14.20,1.52],[14.46,.90,'go'],[SHUT,0]]),lidGolf=t=>t<14.20?1.52:t>=SHUT?0:falling(t)[0];

// --- Tomass. yaw 0 looks along the street to the Golf, half a turn to the Getz.
const spot=keyed([[0,0,-1.06],[5.95,0,-1.06],[6.6,0,-.96],[7.6,.20,-.30,'go'],[8.5,.10,.55,'go'],[9.0,0,.96],[9.4,0,1.05],[13.86,0,1.05],[14.38,.27,.64],[14.64,.32,.72,'go'],[15.30,1.02,1.53],[15.68,1.02,1.53],[16.45,1.42,.62]]);
const facing=keyed([[0,PI],[6.65,PI],[7.6,1.75,'go'],[8.75,0],[9.7,0],[10.4,.42],[12.68,.42],[12.7,0],[14.62,0],[14.95,.30,'go'],[15.34,-.22],[15.62,-.22],[16.4,1.2]]);
const path=t=>[...spot(t),...facing(t),.11,.05];const beats=stride(LANDS);
const pace=t=>{const a=spot(t-.08),b=spot(t+.08);return clamp(Math.hypot(a[0]-b[0],a[1]-b[1])/.16/1.4)};
const lean=keyed([[0,.80],[4.9,.84],[5.75,.86],[6.6,.02],[8.8,.02],[9.35,.82],[9.75,.80],[10.35,.05],[12.69,.05],[12.7,.10],[13.45,.10],[13.86,.84],[14.12,.0],[14.34,.12],[14.60,.68],[14.92,.06],[15.18,.12],[15.34,.30],[15.62,.30],[15.95,.04]]);
/** The crate: its middle, turned about y. The mended handle looks to its own +X. */
const box=keyed([[0,0,.75,-1.65,0],[5.7,0,.75,-1.65,0],[6.1,0,.95,-1.60,0,'go'],[6.6,0,1.04,-1.36,0]]);
const carried=t=>{ // in front of his belly
 const [x,z]=spot(t),[yaw]=facing(t);return [x+.40*Math.sin(yaw),1.04+.012*Math.cos(4*PI*beats(t))*pace(t),z+.40*Math.cos(yaw),yaw+PI];
};
const IN=[0,.765,1.63];
const crateAt=t=>{
 if(t<6.6)return box(t);
 const c=carried(t);if(t<8.75)return c;
 const k=rise(t,8.8,9.35),down=rise(t,9.0,9.4),show=t<OUT?0:rise(t,OUT-.6,13.05)*(1-rise(t,13.42,13.84)); // held up again behind the cut, so that the player sees his own crate
 return [mix(c[0],IN[0],k)+.06*show,mix(c[1]+.06*Math.sin(PI*k),IN[1],down)+.36*show,mix(c[2],IN[2],k)-.36*show,t<OUT?PI:.06];
};
const unit=a=>{const l=Math.hypot(...a);return a.map(q=>q/l)};
/** In the metres of his body: to his left, up, ahead. */
const local=t=>{const [x,z]=spot(t),[yaw]=facing(t),s=Math.sin(yaw),c=Math.cos(yaw);return {at:(l,u,a)=>[x+c*l+s*a,u,z-s*l+c*a],to:(l,u,a)=>unit([c*l+s*a,u,-s*l+c*a])}};
const hold=(t,q)=>{const {at,to}=local(t),[x,y,z]=crateAt(t);return {...rimHold(q,[x,y,z],to),pole:at(q*.62,.75,-.25)}};
const palmUp=t=>({on:'chest',at:[.16,-.19+.02*Math.sin(t*5.2),.32],pole:[.45,-.8,-.25],f:[.02,.12,.95],palm:[-.12,.95,.05],curl:[.1,[.08,.18,.10],[.14,.22,.14],[.20,.28,.16],[.28,.32,.2]],spread:.35,beats:1.6});
// Knuckles on the edge of the roof, over the rear door.
const ROOF=[.47,1.42,2.02];
const knock=t=>{let k=0;for(const b of KNOCKS)k=Math.max(k,1-Math.abs(t-b)/.10);return clamp(k)};
const over=t=>{const {at,to}=local(t),f=to(.10,-.42,.90),up=.085*(1-knock(t)**1.6);return {at:[ROOF[0]-f[0]*.10,ROOF[1]-f[1]*.10+.030+up,ROOF[2]-f[2]*.10],pole:at(-.85,1.30,.10),f,palm:to(.05,-.90,-.42),curl:[.7,.95,1,1,1],thumb:.7,shrug:.25,reach:.3}};
/** A place of the lid of the Golf, which looks the other way: `down` and `back` from its hinge. */
const onLid=(t,x,down,back)=>{const a=lidGolf(t),[h,b]=BOOTS.golf.hinge,c=Math.cos(a),s=Math.sin(a);return [x,h+.02-down*c+back*s,PARKED.golf[1]-b-down*s-back*c]};
// Down by the edge until it is as high as his chest, then the hand slides up its outside and pushes it into the lock.
const gripAt=t=>{const k=rise(t,14.34,14.53),e=onLid(t,.12,.765,.475),o=onLid(t,.12,.43,.462);return e.map((n,i)=>mix(n,o[i],k)-(i===2?.03*Math.sin(PI*k):0))};
const slam=t=>{const k=rise(t,14.32,14.56),f=unit([.03,mix(.62,.55,k),mix(.78,.83,k)]),palm=unit([.03,mix(-.60,-.83,k),mix(.80,.55,k)].map((n,i)=>n)),g=gripAt(t);
 return {at:g.map((n,i)=>n-f[i]*.10-palm[i]*.022),pole:local(t).at(-.62,.95,-.2),f,palm,curl:mix(.42,.10,k),reach:.3}};
const under=t=>{const [x,y,z]=crateAt(t);return {at:[x+.02,y-.165,z-.20],pole:[.75,.7,.5],f:unit([.05,.1,.98]),palm:unit([0,1,-.1]),curl:.12}};
const both=(t,side)=>hold(t,side==='Left'?1:-1);
/** [begins, arrives, pose] */
const arms=beat=>hands({left:[[-1,0,both],[9.88,10.35,palmUp],[11.42,11.75,'plaukstas uz augšu'],[12.15,12.65,'brīvi'],[12.69,12.7,under],[13.40,13.62,both],[13.80,14.25,'brīvi'],[16.0,16.6,'rokas kabatās']],
 right:[[-1,0,both],[9.82,10.35,'brīvi'],[11.42,11.75,'plaukstas uz augšu'],[12.15,12.65,'brīvi'],[12.69,12.7,both],[13.78,14.20,slam],[14.72,14.98,'brīvi'],[14.98,15.29,over],[15.64,16.15,'brīvi']]},{},{seed:4,beat});
const EYES=[2.05,1.66,.35],DOOR=[[7.6,1.72,.75],[5.3,1.70,.55]];
const out=t=>{const k=rise(t,OUT-.3,15.0),b=1-rise(t,14.7,15.1);return [mix(DOOR[0][0],DOOR[1][0],k),DOOR[0][1]+.022*b*Math.sin((t-OUT)*11.4),mix(DOOR[0][2],DOOR[1][2],k)]};
const LOOK={GATIS:EYES};
const mien=acting({who:'tomass',mouth,seed:4,jaw:.45,blinks:[5.2,7.4,9.2,10.9,12.5,13.6,15.3,16.6],
 feelings:[[0,'viltība',.5],[6.4,'miers'],[9.2,'viltība',.9],[10.1,'šaubas',.45],[11.35,'viltība',1],[12.7,'lepnums'],[13.3,'smaids',.75],[14.1,'miers'],[15.5,'viltība',.95]]});
const watch=glances([[0,[0,.8,-1.7]],[4.95,[-1.6,1.3,-6]],[5.45,[0,.8,-1.7]],[6.3,[.6,1.0,0]],[7.3,[0,1.0,1.7]],[9.35,LOOK.GATIS],[11.05,[0,.85,1.7],{head:.4}],[11.42,LOOK.GATIS],[12.7,[0,1.05,1.6]],[13.0,out],[13.5,[0,.8,1.75]],[13.95,[.1,1.75,1.4]],[14.4,[.1,1.0,1.6]],[14.78,out],[15.12,ROOF],[15.62,[1.9,1.3,3.6]],[15.98,out],[16.55,t=>[leaving(t)[0],1.1,leaving(t)[1]]],[16.9,out]],{seed:4});
const tomass=body({path,lands:LANDS,seed:4,lean:t=>[lean(t)[0],0,0],tilt:t=>[0,0,.05*during(t,9.4,9.9,12.2,12.7)]}),handsOf=arms(mien.beat);
export const feet=tomass.feet;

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
  const e=out(t),look=rise(t,15.85,16.9),near=during(t,12.95,13.15,13.65,13.95);
  return {...base,eye:e,at:[mix(.35,.2,look)+.01*drift(t,9),mix(1.12,1.0,look)+.16*near,mix(1.25,2.8,look)],roll:.007*drift(t*1.2,3),fov:mix(17,30,rise(t,13.7,14.5))+8*look-6*near,focus:e[0],open:.3};
 }
 const q=rise(t,KEY,KEY+.5);
 return {...base,away:false,left:.95,down:.23,x:.381,y:-.307,z:-.531,roll:.02*drift(t*2,3)+.012*(t>KEY+.5?Math.sin(t*70)*Math.exp(-(t-KEY-.5)*2.4):0),grade:.7,fov:37-3*q,focus:.35,open:.8};
}
export const pedal=()=>0;

/** The phone of Gatis with the picture on which the video stands still. */
function grip(shot){
 const g=phone('',{lying:false});g.children[1].material=new T.MeshBasicMaterial({map:shot,color:0xffffff});return g;
}
/** Somebody seen through his own eyes: only what his arms do shows. `clothes` tints what he wears. */
function self(actor,clothes){
 actor.group.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=o.castShadow=false;o.userData.moves=true;if(/hair|lash|mouth|glass|lens|frame/.test(o.name))o.visible=false;if(/skin/.test(o.name))o.receiveShadow=false;if(clothes&&/clothes/.test(o.name)){o.material=o.material.clone();o.material.color.setRGB(...clothes)}});
 for(const e of actor.bones.Head.children)if(e.userData.turn)e.visible=false;
 const rig=puppet(actor),rest={pole:[0,0,0],f:[0,-1,0],palm:[0,0,1],curl:.3};
 /** His eyes are at `eye` and look along `yaw`, the right hand is given with its elbow. */
 return {actor,rig,pose(eye,yaw,right){
  const sy=Math.sin(yaw),cy=Math.cos(yaw),x=eye.x-sy*.10,z=eye.z-cy*.10,low=eye.y-1.66,up=turned(yaw),near=(l,u,a)=>[x+cy*l+sy*a,low+u,z-sy*l+cy*a];
  rig.pose({chest:up,hips:up,head:up,at:v(x,low+.95,z),held:1,eyes:{x,y:eye.y+.03,z},feet:[1,-1].map(q=>({x:x+cy*.1*q,z:z-sy*.1*q,yaw,lift:0,roll:0})),floor:()=>low,left:{...rest,at:near(.25,.85,0),pole:near(.4,1.0,-.4)},right:{...right,pole:near(...right.elbow)}});
 }};
}
/** The lock on the steering column of the Getz (column() of cabin-parts.js) and the way out of it, in the metres of the car. */
const LOCK=v(-.275,.763+.055,-.226-.265),OUTWARDS=v(Math.SQRT1_2,0,Math.SQRT1_2),BOW=LOCK.clone().addScaledVector(OUTWARDS,.030);
/** Takes the key out of the dashboard it is moulded to, so that it can be turned, and hangs a yellow tag on its ring. give() puts it back. */
function ignition(){
 const group=new T.Group(),turn=new T.Group(),m=new T.Matrix4(),q=v(0,0,0),undo=[],steel=enamel(0x9a9c9e,160,0xffffff);turn.position.copy(LOCK);group.add(turn);
 const tag=new T.Group(),leaf=new T.Mesh(new T.BoxGeometry(.0032,.036,.019),enamel(0xe0a30c,90,0xc9b68a)),link=new T.Mesh(new T.TorusGeometry(.0052,.0008,6,16),steel);leaf.position.y=-.026;link.position.y=-.004;tag.add(leaf,link);tag.traverse(o=>{o.castShadow=o.userData.moves=true});group.add(tag);
 const ring=v(.030,-.012-.012,.034);
 return {group,turn(angle,swing){turn.quaternion.setFromAxisAngle(OUTWARDS,-angle);tag.position.copy(ring).applyQuaternion(turn.quaternion).add(LOCK);tag.rotation.set(swing,.8,0)},
  take(auto){
   if(undo.length||!auto?.chassis?.traverse)return;auto.group.updateWorldMatrix(true,true);const home=new T.Matrix4().copy(auto.group.matrixWorld).invert(),all=[];auto.chassis.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!Array.isArray(o.material))all.push(o)});
   for(const o of all){
    const g=o.geometry,p=g.attributes.position,was=g.index,n=was?was.count:p.count,at=k=>was?was.getX(k):k,stay=[],go=[],key=new Uint8Array(p.count);let some=false;m.multiplyMatrices(home,o.matrixWorld);
    for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i).applyMatrix4(m).sub(LOCK);const s=q.dot(OUTWARDS);if(s>.0015&&s<.08&&q.lengthSq()-s*s<.0013)some=key[i]=1}
    if(!some)continue;
    for(let i=0;i<n;i+=3){const t=[at(i),at(i+1),at(i+2)];(t.every(k=>key[k])?go:stay).push(...t)}
    if(!go.length)continue;
    g.setIndex(stay);undo.push(()=>g.setIndex(was));
    const part=new T.BufferGeometry();for(const [k,a] of Object.entries(g.attributes))part.setAttribute(k,a);part.setIndex(go);
    const mesh=new T.Mesh(part,o.material);mesh.matrixAutoUpdate=false;mesh.matrix.makeTranslation(-LOCK.x,-LOCK.y,-LOCK.z).multiply(m);mesh.frustumCulled=false;mesh.receiveShadow=mesh.userData.moves=true;turn.add(mesh);
   }
  },
  give(){while(undo.length)undo.pop()()}};
}
export async function build(host){
 const [actor,his,mine]=await Promise.all(['tomass','gatis','eduards'].map(castActor)),rig=puppet(actor),gatis=self(his),me=self(mine,[.42,.40,.46]),set=new T.Group(),inside=new T.Group();set.name='Aina · '+title;set.matrixAutoUpdate=inside.matrixAutoUpdate=false;
 actor.group.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.userData.moves=true;if(/skin|hair|beard|brow/.test(o.name))o.receiveShadow=false}});
 const cars={getz:makeCar('getz',{remote:true}),golf:makeCar('golf',{remote:true,color:'#8d9498',plate:'GATIS'})};
 for(const c of Object.values(cars)){c.group.rotation.order='YXZ';set.add(c.group)}
 const lids={getz:bootLid(cars.getz,BOOTS.getz),golf:bootLid(cars.golf,BOOTS.golf)};
 const box=crate(),shot=new T.WebGLRenderTarget(405,720,{samples:4}),hand=grip(shot.texture),key=ignition(),inv=new T.Matrix4(),p=v(0,0,0);
 set.add(actor.group,his.group,box,hand,inside);inside.add(key.group,mine.group);
 const place=(c,[x,z,yaw],tilt=0)=>{const g=cars[c].group;g.position.set(x,stage.floor(x,z)+.02,z);g.rotation.set(tilt,yaw,0)};
 let taken=false,over=false;
 const stage={set,rig,actor,gatis,me,cars,lids,box,hand,key,inside,star:[actor.group],place,
  fix(matrix){
   const y=host.floor(...PLACE);set.matrix.makeTranslation(PLACE[0],y,PLACE[1]);set.matrixWorldNeedsUpdate=true;set.updateMatrixWorld(true);inv.copy(set.matrixWorld).invert();
   inside.matrix.multiplyMatrices(inv,matrix);inside.matrixWorldNeedsUpdate=true;
   key.take(host.seat?.());
  },
  /** Shortly before it is shown, when the street of the video has long been in the picture. */
  snap(t){if(!taken&&host.renderer&&set.parent&&t>=1.5){taken=true;still()}},
  floor(x,z){return host.floor(x+PLACE[0],z+PLACE[1])-set.matrix.elements[13]},
  hide(on){const now=host.golf()?.group;if(now&&now.visible===on)now.visible=!on},
  leave(){stage.hide(false);stage.dispose()},
  dispose(){if(over)return;over=true;key.give();for(const a of [actor,his,mine])a.dispose?.();for(const c of Object.values(cars))c.dispose?.();set.removeFromParent();shot.dispose()}
 };
 /** The moment at which the video is stopped, for the screen of his phone. */
 function still(){
  const {renderer:r,scene}=host,cam=new T.PerspectiveCamera(34,9/16,.1,900),was=r.getRenderTarget(),parent=set.parent;
  scene.add(set);pose(STOP,stage);const w=view(STOP);cam.position.set(...w.eye).applyMatrix4(set.matrixWorld);cam.lookAt(v(...w.at).applyMatrix4(set.matrixWorld));cam.updateMatrixWorld(true);
  r.setRenderTarget(shot);r.render(scene,cam);r.setRenderTarget(was);if(!parent)set.removeFromParent();stage.hide(false);
 }
 return stage;
}
/** How far the key is turned: past the start, and back when the engine runs. */
const turning=t=>.95*rise(t,KEY+.18,KEY+.40)-.35*rise(t,KEY+.95,KEY+1.1);
const SEAT=v(-.33,1.03,-.17);
/** Thumb and forefinger of the player on the bow of the key. The hand turns with it, the wrist goes round. */
function turnKey(me,t,a){
 const q=new T.Quaternion().setFromAxisAngle(OUTWARDS,-.65-.7*a),f=v(-.55,.28,-.78).normalize(),palm=v(-.62,-.70,.48).applyQuaternion(q),at=BOW.clone().addScaledVector(f,-.11);
 const hand={elbow:[-.42,.98,.12],f:f.toArray(),palm:palm.toArray(),curl:[[.10,.35,.25],[.55,.75,.45],[.68,.85,.55],[.75,.92,.6],[.8,.95,.6]],thumb:.45};
 for(let n=0;n<2;n++){ // the wrist goes where the tips meet the key
  me.pose(SEAT,PI,{...hand,at:at.toArray()});const tip=k=>{const p=me.rig.joint('RightHand'+k+'3');return p.clone().addScaledVector(p.clone().sub(me.rig.joint('RightHand'+k+'2')),.55)};
  if(!n)at.add(BOW).sub(tip('Thumb').add(tip('Index')).multiplyScalar(.5));
 }
}
export function pose(t,stage){
 stage.snap?.(t);const {rig,actor,gatis,me,cars,lids,box,hand,key,place}=stage,shop=t>=HAND;
 stage.hide(t<KEY);
 if(shop){place('getz',PARKED.getz);place('golf',leaving(t),-.018*during(t,GOES+.05,GOES+.35,16.7,17.1));lids.getz.open(lidGetz);lids.golf.open(lidGolf(t))}
 else{const r=race(film(t));place('getz',r.getz,.004*Math.sin(t*31));place('golf',r.golf,.004*Math.sin(t*27));lids.getz.open(0);lids.golf.open(0)}
 for(const c of Object.values(cars)){c.group.visible=t<KEY;const way=shop?(c===cars.golf?1.35*Math.max(0,t-GOES)**2:0):21*film(t);for(const w of c.wheels||[])w.rolling.rotation.x=-way/.307}
 key.group.visible=me.actor.group.visible=t>=KEY;
 if(t>=KEY){
  const a=turning(t);key.turn(a,.10*Math.sin(t*9)*Math.exp(-(t-KEY)*1.2)+.5*a);turnKey(me,t,a);
 }
 const seen=t>=HAND&&t<HAND+1.7;hand.visible=gatis.actor.group.visible=seen;
 if(seen){ // held into the picture, then it sinks
  const k=rise(t,HAND+.75,HAND+1.55),w=view(t),e=v(...w.eye),f=v(...w.at).sub(e).normalize(),r=f.clone().cross(v(0,1,0)).normalize(),u=r.clone().cross(f);
  hand.position.copy(e).addScaledVector(f,.36).addScaledVector(r,.035+.004*drift(t*2,1)).addScaledVector(u,-.012-.42*k);
  hand.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(r,u,f.clone().negate())).multiply(new T.Quaternion().setFromEuler(new T.Euler(-.12-.9*k,-.10,.06)));
  const off=rise(t,HAND+.35,HAND+.65),of=(x,y,z)=>v(x,y,z).applyQuaternion(hand.quaternion),wrist=of(.101,-.108,-.034).add(hand.position);
  gatis.pose(e,Math.atan2(f.x,f.z),{at:wrist.toArray(),elbow:[-.34,.90,.16],f:of(-.80,.60,.0).toArray(),palm:of(.12,.06,1).toArray(),curl:[[.10,mix(.35,.15,off),mix(.3,.1,off)],[.12,.62,.50],[.14,.66,.52],[.18,.70,.55],[.25,.74,.58]],thumb:mix(.75,.35,off)});
 }
 const on=shop&&t<KEY;actor.group.visible=box.visible=on;if(!on)return;
 const [cx,cy,cz,turn]=crateAt(t),gone=t>GOES?leaving(t):PARKED.golf;box.position.set(cx+gone[0]*(t>GOES),cy,cz+(t>GOES?gone[1]-PARKED.golf[1]:0));box.rotation.set(0,turn,0);
 const g=watch(t);
 rig.pose({...tomass(t,{gaze:g,nod:1.5*mien.nod(t)}),...handsOf(t),floor:stage.floor});
 actor.look(...g.look(rig));actor.face(mien(t,{gaze:g}));
}
/** What his hands really hold, for film_test.mjs. */
const rim=(side,from,to)=>({who:'tomass',side,from,to,at:t=>rimAt(side==='Left'?1:-1,crateAt(t),local(t).to)});
export const touches=[rim('Left',4.35,6.55),rim('Right',4.35,6.55),rim('Left',6.6,9.8),rim('Right',6.6,9.8),rim('Right',12.75,13.76),
 {who:'tomass',side:'Right',from:14.22,to:14.70,at:t=>v(...gripAt(t))},...KNOCKS.map(k=>({who:'tomass',side:'Right',from:k,to:k,at:()=>v(...ROOF)})),
 {who:'gatis',side:'Right',from:HAND+.05,to:HAND+1.6,at:(t,stage)=>v(-.03,-.02,0).applyQuaternion(stage.hand.quaternion).add(stage.hand.position)},
 {who:'eduards',side:'Right',from:KEY,to:length-.05,at:(t,stage)=>BOW.clone().applyMatrix4(stage.inside.matrix),far:.045}];
