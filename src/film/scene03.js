// Scene 03, "Grāvis": the Getz has come to rest on its roof. Upside down the player sees shoes at his broken window, then Gatis crouches
// with Tomass on the phone, empties the player's own beer over him, so that the town takes him for a drunk, films it and leaves. The accident itself is played before it by crash-view.js. The places are in metres of an upright room round
// the wreck: -z where its nose points, x to the side of the driver's window, y up from the ground under it.
import * as T from 'three';
import {castActor} from './actors.js';
import {bottle,crumbs,drops,lighter,phone,shine,stream} from './props.js';
import {clamp,drift,during,keyed,mix,puppet,rise} from './puppet.js';
import {acting,body,glances,hands} from './kit.js';
import {mouths} from './voice.js';
import dzivs from '../voices/ditch1.mp3';
import prasiju from '../voices/ditch2.mp3';
import dirsa from './voices/dirsa.mp3';
import aplej from './voices/aplej.mp3';
import pilns from './voices/pilns.mp3';
import se from './voices/se.mp3';
import pasmaidi from './voices/pasmaidi.mp3';
import atros from './voices/atros.mp3';
import lej from './voices/lej.mp3';
import pile from './voices/pile.mp3';
import pudele from './voices/pudele.mp3';
import klikskis from './voices/klikskis.mp3';
import aizbrauc from './voices/aizbrauc.mp3';
import piebrauc from './voices/piebrauc.mp3';
import tvaiks from './voices/tvaiks.mp3';
import stikls from './voices/stikls.mp3';
import pagrieziens from './voices/pagrieziens.mp3';
import skiltavas from './voices/skiltavas.mp3';
import drebes from './voices/drebes.mp3';
import elpa from './voices/elpa.mp3';
import solis1 from './voices/solis1.mp3';
import solis2 from './voices/solis2.mp3';
import solis3 from './voices/solis3.mp3';
import solis4 from './voices/solis4.mp3';

export const id='gravis',length=40,title='Grāvis',sign={from:37.3,to:39.9,text:'PIESKATI SAVU MAŠĪNU'},clouds=4;
const PI=Math.PI,v=(x,y,z)=>new T.Vector3(x,y,z),Yup=v(0,1,0),BLACK=36.2,POUR=[19.95,22.85],TOSS=31.25,UP=32.0;
export const clips={dzivs,prasiju,dirsa,aplej,pilns,se,pasmaidi,atros,lej,pile,pudele,klikskis,aizbrauc,piebrauc,tvaiks,stikls,pagrieziens,skiltavas,drebes,elpa,solis1,solis2,solis3,solis4};
export const where={door:60,golf:40,gatis:55,tomass:50,lap:0,dash:0};
export const LANDS=[-2,-1,3.55,4.05,4.55,5.05,5.5,5.75,33.2,33.75,34.3,34.85,35.4];
const ticks=[];for(let t=.35;t<BLACK-.1;t+=.72)ticks.push({t,clip:'pagrieziens',gain:.28,at:'dash'});
export const cues=[{t:0,clip:'tvaiks',gain:.8,at:'dash'},{t:.1,clip:'stikls',gain:.6,at:'door'},{t:.42,clip:'skiltavas',gain:.7,at:'lap'},{t:.9,clip:'piebrauc',gain:1.1,at:'golf'},{t:2.0,clip:'elpa',gain:.7,at:'lap'},
 ...LANDS.slice(2).map((t,i)=>({t:t-.06,clip:'solis'+(1+i%4),gain:i<6?.75+.07*i:1.1-.14*(i-6),at:'door'})),{t:6.35,clip:'drebes',gain:.8,at:'door'},...ticks,
 {t:POUR[0]+.12,clip:'lej',gain:1.1,at:'lap'},{t:POUR[1]+.3,clip:'pile',gain:.9,at:'lap'},{t:28.0,clip:'pile',gain:.8,at:'lap'},{t:33,clip:'pile',gain:.8,at:'lap'},{t:23.55,clip:'klikskis',gain:.5,at:'door'},{t:TOSS+.34,clip:'pudele',gain:1.1,at:'lap'},
 {t:UP-.1,clip:'drebes',gain:.8,at:'door'},{t:35.7,clip:'aizbrauc',gain:.8,at:'golf'},{t:36.7,clip:'pagrieziens',gain:.9,at:'dash'}].sort((a,b)=>a.t-b.t);
export const speech=[{t:7.75,end:8.6,who:'gatis',text:'Dzīvs.',clip:'dzivs'},{t:9.55,end:11.5,who:'tomass',text:'Es par mašīnu prasīju.',clip:'prasiju'},
 {t:11.95,end:13.65,who:'gatis',text:'Mašīna dirsā.',clip:'dirsa'},{t:14.0,end:16.05,who:'tomass',text:'Labi. Aplej viņu ar alu.',clip:'aplej'},{t:16.1,end:18.3,who:'tomass',text:'Lai visi domā, ka pilns brauca.',clip:'pilns'},
 {t:18.75,end:21.55,who:'gatis',text:'Še, čempion. Tavs alus.',clip:'se'},{t:23.8,end:28.1,who:'gatis',text:'Pasmaidi! Visa Priekule skatīsies.',clip:'pasmaidi'},{t:28.35,end:31.2,who:'tomass',text:'Ātros nesauc. Lai pats rāpjas ārā.',clip:'atros'}];
export const crowd=()=>0;
export const mouth=mouths(speech,{dzivs:[.8,'d.08 z.14 ī.26 v.44 s.52 _.68'],dirsa:[.75,'m.08 a.16 š.36 ī.52 n.68 a.72 d.94 i1.04 r1.14 s1.36 ā1.42 _1.64'],
 se:[.8,'š.08 e.18 _.42 č.72 e.76 m.92 p1.04 i1.10 o1.26 n1.32 _1.48 t1.84 a1.90 v2.02 s2.16 a2.28 l2.40 u2.48 s2.58 _2.74'],
 pasmaidi:[.8,'_.06 a.12 _.24 a.34 _.48 a.58 _.72 p.96 a1.00 s1.12 m1.30 a1.34 i1.48 d1.66 i1.68 _1.80 v2.40 i2.44 s2.58 a2.64 p2.86 r2.88 i3.00 e3.06 k3.16 u3.22 l3.28 e3.32 s3.50 k3.56 a3.64 t3.74 ī3.82 s3.94 i4.02 e4.10 s4.24 _4.28']});

// --- Gatis comes to the driver's window
const spot=keyed([[3.0,3.6,1.5],[4.05,2.75,.95,'go'],[5.05,1.92,.38,'go'],[5.75,1.62,.16],[33.0,1.62,.16],[33.75,1.95,.55,'go'],[34.85,3.0,1.35,'go'],[35.6,3.75,1.85]]),facing=keyed([[3,-1.05-PI/2+PI/2],[5.6,-1.35],[6.3,-1.50],[32.75,-1.50],[33.9,.85],[40,.95]]);
const path=t=>[...spot(t),...facing(t),.13,t>5.2&&t<33.1?.20:.0];
const low=t=>rise(t,6.2,7.15)*(1-rise(t,UP,UP+.95));
const pour=t=>during(t,19.35,20.05,23.0,23.55),show=t=>during(t,23.2,24.0,28.4,29.2);
const holding=t=>Math.max(during(t,18.45,19.25,23.3,24.2),during(t,30.75,31.15,31.5,31.9));
const unit=a=>{const l=Math.hypot(...a);return a.map(q=>q/l)};
/** The player hangs in his belt: his eyes in the room, and where he looks. */
const HEAD=[.33,.36,.16];
/** Where Gatis stands, in his own metres: to his left, up from the ground, ahead. */
const own=(t,ground=0)=>{const [x,z]=spot(t),[yaw]=facing(t),sy=Math.sin(yaw),cy=Math.cos(yaw);return {at:(l,u,a)=>[x+cy*l+sy*a,ground+u,z-sy*l+cy*a],to:(l,u,a)=>unit([cy*l+sy*a,u,-sy*l+cy*a])}};
const PLAYER=v(...HEAD),beside=(l,u,a)=>(t,ctx)=>own(t,ctx?.ground).at(l,u,a),SCREEN=beside(.20,.52,.66),BEER=beside(-.30,.55,.55),WRECK=beside(.7,.75,1.2);
const watch=glances([[0,beside(0,.5,1.6)],[5.4,PLAYER],[8.42,beside(-.6,.5,1.3)],[8.85,SCREEN],[10.35,PLAYER],[10.85,SCREEN],[11.55,WRECK],[12.75,PLAYER],[13.15,SCREEN],[15.42,BEER],[17.1,PLAYER],[19.2,BEER],[19.85,PLAYER],[21.7,BEER],[22.3,PLAYER],
 [23.35,SCREEN],[24.0,PLAYER],[25.45,beside(.17,.62,.70)],[26.3,PLAYER],[28.3,SCREEN],[29.6,PLAYER],[30.05,SCREEN],[30.85,PLAYER],[31.7,beside(0,.4,1.0)],[32.5,beside(.2,1.5,4)]],{seed:3});
const mien=acting({who:'gatis',mouth:(who,t)=>mouth(who,t),seed:3,jaw:.44,blinks:[6.9,8.45,8.9,10.4,11.6,13.15,15.4,17.6,19.2,21.75,23.5,26.2,28.35,30.6,31.7],
 feelings:[[0,'miers'],[6.6,'šaubas',.55],[8.0,'garlaicība',.8],[9.7,'miers'],[11.5,'riebums',.75],[13.3,'miers'],[15.2,'pārsteigums',.55],[16.3,'smaids',.6],[17.1,'viltība',1],[18.6,'smaids',1],[19.3,'viltība',1],[20.5,'smejas',.6],[23.1,'smaids',.9],[24.7,'smejas',.62],[26.4,'smaids',.95],[28.3,'miers'],[29.7,'viltība',.8],[31.2,'lepnums',.7]],
 own:t=>({sneer:.16*during(t,19,19.4,23,23.6),squint:.10})});
/** The bottle in his fist: on the knee, and lifted to the player, the wrist rolled inwards to pour. */
const knee=(t,side,o)=>({at:o.own.at(-.30,.50,.42),pole:o.own.at(-.72,.35,0),f:o.own.to(.12,.05,1),palm:o.own.to(1,-.05,-.12),curl:[.45,.62,.64,.66,.7],beats:.7}),RAISED={curl:[.45,.62,.64,.66,.7]};
const raised=(t,side,o)=>{const p=pour(t),over=2.0*p;return {...RAISED,at:o.own.at(-.20-.12*p+.006*drift(t*2,4),.60-.04*p+.006*drift(t*1.7,5),.66+.16*p),pole:o.own.at(-.75,.45,.15),f:o.own.to(.12,-.05,1),palm:o.own.to(Math.cos(over),-Math.sin(over),-.12)}};
/** The phone lies in his left hand, or is held up to film. */
const phoneLow=(t,side,o)=>({at:o.own.at(.20+.004*drift(t*.9,6),.50+.006*o.breath+.005*drift(t*1.1,7),.57),pole:o.own.at(.62,.25,.05),f:o.own.to(-.42,.10,.9),palm:o.own.to(-.1,.96,-.25),curl:[.30,[.30,.62,.45],[.34,.62,.45],[.40,.62,.45],[.50,.60,.45]],thumb:.15});
const phoneUp=(t,side,o)=>({at:o.own.at(.17+.007*drift(t*1.6,8),.50+.007*drift(t*1.9,9),.62),pole:o.own.at(.70,.35,.1),f:o.own.to(-.25,.75,.55),palm:o.own.to(-.2,.55,-.8),curl:[.30,[.30,.62,.45],[.34,.62,.45],[.40,.62,.45],[.50,.60,.45]],thumb:.15});
const arms=hands({left:[[6.2,7.0,phoneLow],[23.2,24.0,phoneUp],[28.4,29.2,phoneLow],[UP,UP+.6,'brīvi']],right:[[6.3,7.1,knee],[18.45,19.25,raised],[23.3,24.2,knee],[30.75,31.15,raised],[31.5,31.9,knee],[UP,UP+.6,'brīvi']]},{},{seed:3,beat:mien.beat});
const gatis=body({path,lands:LANDS,seed:3,energy:.9,low:t=>.64*low(t),fold:t=>mix(.36,.385,low(t)),tilt:t=>[0,1.3*mien.nod(t),.16*during(t,7.2,7.7,8.4,8.9)-.10*during(t,18.7,19.1,21.4,22)+.09*during(t,24,24.4,27.6,28.2)],
 lean:t=>[mix(.03,.52,low(t))+.16*holding(t)*low(t),0,.05*low(t)]});
export const feet=gatis.feet;
const looks=keyed([[0,.10,.55,-1.2],[.6,.10,.20,-.75],[1.7,.12,.18,-.75],[2.4,.35,.30,-1.0],[3.4,1.45,.20,.32],[4.4,1.45,.14,.30],[6.0,1.45,.16,.16],[7.1,1.30,.62,.07],[9.3,1.30,.60,.08],[18.6,1.30,.60,.08],[19.8,1.30,.62,.13],[22.8,1.30,.60,.13],[24.2,1.30,.62,.12],[31.15,1.30,.60,.08],[31.8,.52,.06,-.36],[32.7,.50,.06,-.38],[33.6,1.40,.30,.16],[34.6,1.45,.24,.40],[40,1.45,.20,.46]]);
export function view(t){
 const flinch=during(t,20.2,20.4,22.9,23.5),[x,y,z]=looks(t),daze=1-rise(t,.5,3.5),veil=Math.max(1-rise(t,0,.18),rise(t,BLACK-.06,BLACK));
 // The world stands on its head for him, until he has turned to the window.
 return {left:0,down:0,roll:PI-2.86*rise(t,3.6,7.0)+.035*drift(t*.9,2)+.10*daze*drift(t*2,3)+flinch*(.05*drift(t*5,9)+.05),x:0,y:0,z:0,fov:mix(68,46,rise(t,5.9,7.3)),focus:mix(1.3,1.02,rise(t,6.2,7.1)),open:.45+.5*daze,steady:0,grade:1,bars:1,veil,
  eye:[HEAD[0]+.05*rise(t,3,7),HEAD[1]+.006*Math.sin(t*2.1),HEAD[2]],at:[x+.02*daze*drift(t*3,5),y+.02*daze*drift(t*2.7,6)+.035*flinch*drift(t*4.6,4),z+.05*flinch*drift(t*4.1,7)]};
}
export const pedal=()=>0;
export async function build(host){
 const actor=await castActor('gatis'),rig=puppet(actor),set=new T.Group();set.name='Aina · '+title;set.matrixAutoUpdate=false;
 actor.group.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.userData.moves=true;if(/skin|hair|beard|brow/.test(o.name))o.receiveShadow=false}});
 const fire=lighter(),mobile=phone(''),beer=bottle(),flow=stream(),wet=drops(16),lamp=shine(.16),glass=crumbs(70),inv=new T.Matrix4(),p=v(0,0,0),turn=new T.Matrix4();let over=false;
 beer.cap.visible=false;set.add(actor.group,fire.group,mobile,glass.mesh,beer.group,flow.mesh,wet.mesh,lamp);
 const stage={set,rig,actor,fire,mobile,glass,beer,flow,wet,lamp,star:[actor.group],
  fix(matrix){
   const e=matrix.elements,x=e[12],z=e[14],nose=Math.atan2(e[8],e[10]);
   set.matrix.copy(turn.makeRotationY(nose)).setPosition(x,host.floor(x,z),z);set.matrixWorldNeedsUpdate=true;set.updateMatrixWorld(true);inv.copy(set.matrixWorld).invert();
  },
  floor(x,z){p.set(x,0,z).applyMatrix4(set.matrixWorld);p.y=host.floor(p.x,p.z);return p.applyMatrix4(inv).y},
  leave(){stage.dispose()},dispose(){if(!over)actor.dispose?.();over=true;set.removeFromParent()}
 };
 return stage;
}
const m4=new T.Matrix4(),q4=new T.Quaternion(),q5=new T.Quaternion(),s3=v(1,1,1),p3=v(0,0,0);
export function pose(t,stage){
 const {rig,actor,fire,mobile,glass,beer,flow,wet,lamp}=stage,here=t>2.8&&t<BLACK+.1;actor.group.visible=here;
 // Crumbs of glass and the lighter come down on the lining of the roof.
 glass.at.forEach(({x,z,late,turn,size},i)=>{const born=late*2.4,u=Math.max(0,t-born),y=Math.max(.075,.62-4.9*u*u);p3.set(.25+x*.55,u?y:-2,-.55+z*.30);q4.setFromEuler(new T.Euler(turn+u*9*(y>.076),turn*2,u*7*(y>.076)));m4.compose(p3,q4,s3.setScalar(size));glass.mesh.setMatrixAt(i,m4)});glass.mesh.instanceMatrix.needsUpdate=true;
 {const u=clamp((t-.12)/.33),b=clamp((t-.45)/.26);fire.group.position.set(mix(.30,.13,u)-.05*b,mix(.80,.09,u*u)+.13*b*(1-b),mix(-.10,-.52,u)-.07*b);fire.group.rotation.set(-PI/2+(1-u)*7+b*(1-b)*5,(1-u)*3,.6+(1-u)*4)}
 mobile.visible=beer.group.visible=here;lamp.visible=here&&show(t)>.9;flow.mesh.visible=wet.mesh.visible=false;if(!here)return;
 const [x,z]=spot(t),[yaw]=facing(t),k=low(t),ground=stage.floor(x,z),me=own(t,ground),{to}=me,p=pour(t),film=show(t),g=watch(t,{ground}),eyes=PLAYER;
 // Crouched, his head is far from where a standing man has it.
 const face=v(...me.at(0,mix(1.6,.86,k),(.30+.10*p)*k)),man=gatis(t,{gaze:{head:(e,yaw)=>g.head(face,yaw),chest:(e,yaw)=>g.chest(face,yaw)}});
 const at={x:man.at.x-Math.sin(yaw)*.05*k,z:man.at.z-Math.cos(yaw)*.05*k};
 rig.pose({...man,at,own:me,...arms(t),feet:man.feet.map((f,i)=>i&&k?{...f,roll:.55*k}:f),floor:stage.floor,knees:mix(man.knees,.5,k)});
 actor.look(...g.look(rig,.6));actor.face(mien(t,{gaze:g}));
 const over=2.0*p,cr=Math.cos(over),sr=Math.sin(over);
 mobile.position.copy(rig.grip('Left',.098,.030,.014));mobile.quaternion.copy(rig.inPalm('Left')).multiply(q4.setFromEuler(new T.Euler(0,0,.30)));
 if(film){ // held upright, the lens and its little lamp at the player
  mobile.quaternion.slerp(q4.setFromRotationMatrix(m4.lookAt(mobile.position,eyes,Yup)).multiply(q5.setFromAxisAngle(p3.set(0,0,1),-PI/2)),film);mobile.position.y+=.045*film;mobile.updateMatrix();
  lamp.position.set(-.048,.022,-.012).applyMatrix4(mobile.matrix);lamp.quaternion.setFromRotationMatrix(m4.lookAt(eyes,lamp.position,Yup));
 }
 { // --- the player's beer
  const hand=rig.turn('Right'),tip=v(...to(sr*.86,cr,.42*sr)).normalize();
  beer.group.position.copy(rig.grip('Right',.085,.040)).addScaledVector(tip,-mix(.078,-.022,rise(t,18.45,19.1)));beer.group.quaternion.setFromUnitVectors(Yup,tip);
  if(t>TOSS){ // thrown in to him, empty: evidence
   const u=clamp((t-TOSS)/.34),b=clamp((t-TOSS-.34)/.3);beer.group.position.lerp(p3.set(.36-.08*b,.052+.05*b*(1-b)*4,-.34-.05*b),u);beer.group.position.y+=.10*u*(1-u);
   beer.group.quaternion.slerp(q4.setFromEuler(new T.Euler(PI/2,0,1.9+.4*b)),Math.min(1,u*1.3));
  }
  beer.group.updateMatrix();const mouthOf=v(0,.121,0).applyMatrix4(beer.group.matrix);
  flow.mesh.visible=t>POUR[0]&&t<POUR[1]+.35;if(flow.mesh.visible)flow.run(mouthOf,v(-1.25,-.10,.16),t,POUR);
  // What has hit his face runs down it.
  wet.mesh.visible=t>POUR[0]+.25&&t<33;if(wet.mesh.visible){const c=view(t);wet.run(v(...c.eye),v(...c.at),t-POUR[0]-.25,c.roll)}
 }
}
