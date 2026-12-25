// Scene 03, "Grāvis": the Getz has come to rest on its roof. Upside down the player sees shoes at his broken window, then Gatis crouches
// with Tomass on the phone. The accident itself is played before it by crash-view.js. The places are in metres of an upright room round
// the wreck: -z where its nose points, x to the side of the driver's window, y up from the ground under it.
import * as T from 'three';
import {castActor} from './actors.js';
import {crumbs,lighter,phone} from './props.js';
import {clamp,drift,during,footwork,keyed,mix,puppet,rise,stride,turned} from './puppet.js';
import {mouths} from './voice.js';
import dzivs from '../voices/ditch1.mp3';
import prasiju from '../voices/ditch2.mp3';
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

export const id='gravis',length=16,title='Grāvis',sign={from:13.35,to:15.9,text:'PIESKATI SAVU MAŠĪNU'},clouds=4;
/** It is built with the first scene of the game and waits unseen. */
export const waits=true;
const PI=Math.PI,v=(x,y,z)=>new T.Vector3(x,y,z),BLACK=11.95;
export const clips={dzivs,prasiju,piebrauc,tvaiks,stikls,pagrieziens,skiltavas,drebes,elpa,solis1,solis2,solis3,solis4};
export const where={door:60,golf:40,gatis:55,tomass:50,lap:0,dash:0};
export const LANDS=[-2,-1,3.55,4.05,4.55,5.05,5.5,5.75];
const ticks=[];for(let t=.35;t<BLACK-.1;t+=.72)ticks.push({t,clip:'pagrieziens',gain:.28,at:'dash'});
export const cues=[{t:0,clip:'tvaiks',gain:.8,at:'dash'},{t:.1,clip:'stikls',gain:.6,at:'door'},{t:.42,clip:'skiltavas',gain:.7,at:'lap'},{t:.9,clip:'piebrauc',gain:1.1,at:'golf'},{t:2.0,clip:'elpa',gain:.7,at:'lap'},
 ...LANDS.slice(2).map((t,i)=>({t:t-.06,clip:'solis'+(1+i%4),gain:.75+.07*i,at:'door'})),{t:6.35,clip:'drebes',gain:.8,at:'door'},...ticks,{t:12.35,clip:'pagrieziens',gain:.9,at:'dash'},{t:13.0,clip:'pagrieziens',gain:.9,at:'dash'}].sort((a,b)=>a.t-b.t);
export const speech=[{t:7.75,end:8.6,who:'gatis',text:'Dzīvs.',clip:'dzivs'},{t:9.55,end:11.5,who:'tomass',text:'Es par mašīnu prasīju.',clip:'prasiju'}];
export const crowd=()=>0;
export const mouth=mouths(speech,{dzivs:[.8,'d.12 z.18 ī.28 v.40 s.50 _.64']});

// --- Gatis comes to the driver's window
const spot=keyed([[3.0,3.6,1.5],[4.05,2.75,.95,'go'],[5.05,1.92,.38,'go'],[5.75,1.62,.16]]),facing=keyed([[3,-1.05-PI/2+PI/2],[5.6,-1.35],[6.3,-1.50]]);
const path=t=>[...spot(t),...facing(t),.13,t>5.2?.20:.0];
export const feet=footwork(path,LANDS);const beats=stride(LANDS);
const low=t=>rise(t,6.2,7.15);
const pace=t=>{const a=spot(t-.08),b=spot(t+.08);return clamp(Math.hypot(a[0]-b[0],a[1]-b[1])/.16/1.6)};
const unit=a=>{const l=Math.hypot(...a);return a.map(q=>q/l)};
const lerp=(a,b,k)=>{const l=(p,q)=>p.map((n,i)=>mix(n,q[i],k)),m=c=>Array.isArray(c)?c:[c,c,c,c,c];return {at:l(a.at,b.at),pole:l(a.pole,b.pole),f:unit(l(a.f,b.f)),palm:unit(l(a.palm,b.palm)),curl:l(m(a.curl),m(b.curl)),shrug:0,reach:0,hang:mix(a.hang||0,b.hang||0,k)}};
/** The player hangs in his belt: his eyes in the room, and where he looks. */
const HEAD=[.33,.36,.16];
const looks=keyed([[0,.10,.55,-1.2],[.6,.10,.20,-.75],[1.7,.12,.18,-.75],[2.4,.35,.30,-1.0],[3.4,1.45,.20,.32],[4.4,1.45,.14,.30],[6.0,1.45,.16,.16],[7.1,1.30,.62,.07],[9.3,1.30,.60,.08],[16,1.30,.60,.08]]);
export function view(t){
 const [x,y,z]=looks(t),daze=1-rise(t,.5,3.5),veil=Math.max(1-rise(t,0,.18),rise(t,BLACK-.06,BLACK));
 // The world stands on its head for him, until he has turned to the window.
 return {left:0,down:0,roll:PI-2.86*rise(t,3.6,7.0)+.035*drift(t*.9,2)+.10*daze*drift(t*2,3),x:0,y:0,z:0,fov:mix(68,46,rise(t,5.9,7.3)),focus:mix(1.3,1.02,rise(t,6.2,7.1)),open:.45+.5*daze,steady:0,grade:1,bars:1,veil,
  eye:[HEAD[0]+.05*rise(t,3,7),HEAD[1]+.006*Math.sin(t*2.1),HEAD[2]],at:[x+.02*daze*drift(t*3,5),y+.02*daze*drift(t*2.7,6),z]};
}
export const pedal=()=>0;
export async function build(host){
 const actor=await castActor('gatis'),rig=puppet(actor),set=new T.Group();set.name='Aina · '+title;set.matrixAutoUpdate=false;
 actor.group.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.userData.moves=true;if(/skin|hair|beard|brow/.test(o.name))o.receiveShadow=false}});
 const fire=lighter(),mobile=phone(''),glass=crumbs(70),inv=new T.Matrix4(),p=v(0,0,0),turn=new T.Matrix4();let over=false;
 set.add(actor.group,fire.group,mobile,glass.mesh);
 const stage={set,rig,actor,fire,mobile,glass,star:[actor.group],
  fix(matrix){
   const e=matrix.elements,x=e[12],z=e[14],nose=Math.atan2(e[8],e[10]);
   set.matrix.copy(turn.makeRotationY(nose)).setPosition(x,host.floor(x,z),z);set.matrixWorldNeedsUpdate=true;set.updateMatrixWorld(true);inv.copy(set.matrixWorld).invert();
  },
  floor(x,z){p.set(x,0,z).applyMatrix4(set.matrixWorld);p.y=host.floor(p.x,p.z);return p.applyMatrix4(inv).y},
  leave(){stage.dispose()},dispose(){if(!over)actor.dispose?.();over=true;set.removeFromParent()}
 };
 return stage;
}
const m4=new T.Matrix4(),q4=new T.Quaternion(),s3=v(1,1,1),p3=v(0,0,0);
export function pose(t,stage){
 const {rig,actor,fire,mobile,glass}=stage,here=t>2.8&&t<BLACK+.1;actor.group.visible=here;
 // Crumbs of glass and the lighter come down on the lining of the roof.
 glass.at.forEach(({x,z,late,turn,size},i)=>{const born=late*2.4,u=Math.max(0,t-born),y=Math.max(.075,.62-4.9*u*u);p3.set(.25+x*.55,u?y:-2,-.55+z*.30);q4.setFromEuler(new T.Euler(turn+u*9*(y>.076),turn*2,u*7*(y>.076)));m4.compose(p3,q4,s3.setScalar(size));glass.mesh.setMatrixAt(i,m4)});glass.mesh.instanceMatrix.needsUpdate=true;
 {const u=clamp((t-.12)/.33),b=clamp((t-.45)/.26);fire.group.position.set(mix(.30,.13,u)-.05*b,mix(.80,.09,u*u)+.13*b*(1-b),mix(-.10,-.52,u)-.07*b);fire.group.rotation.set(-PI/2+(1-u)*7+b*(1-b)*5,(1-u)*3,.6+(1-u)*4)}
 mobile.visible=here;if(!here)return;
 const [x,z]=spot(t),[yaw]=facing(t),k=low(t),walk=pace(t),beat=2*PI*beats(t),sy=Math.sin(yaw),cy=Math.cos(yaw),ground=stage.floor(x,z),breath=Math.sin(t*1.9)*.010;
 const at=(l,u,a)=>[x+cy*l+sy*a,ground+u,z-sy*l+cy*a],to=(l,u,a)=>unit([cy*l+sy*a,u,-sy*l+cy*a]);
 const hang=q=>{const a=-q*Math.cos(beat)*walk*.7;return {at:at(q*.27,.86,.05+.24*a),pole:at(q*.45,1.0,-.6),f:to(-q*.1,-1,.12),palm:to(-q,-.1,-.12),curl:.4,hang:1}};
 const eyes=v(...HEAD),screen=v(...at(.20,.52,.66)),down=during(t,8.75,9.2,11.0,11.6),look=t<6.2?v(...at(0,.5,1.6)):eyes.clone().lerp(screen,down).lerp(v(...at(-.6,.5,1.3)),during(t,8.3,8.5,8.75,9.1));
 const eye=v(...at(0,mix(1.6,.86,k),.30*k)),d=look.clone().sub(eye);let a=Math.atan2(d.x,d.z)-yaw;a-=Math.round(a/(2*PI))*2*PI;a=clamp(a,-1,1);
 // The phone lies in his left hand, the other arm rests on the knee.
 const give=rise(t,6.75,7.45),L=lerp(hang(1),{at:at(.20,.50+breath*.5,.52+.05*give),pole:at(.62,.25,.05),f:to(-.42,.10,.9),palm:to(-.1,.96,-.25),curl:[.35,.42,.46,.5,.55]},rise(t,6.2,7.0)),R=lerp(hang(-1),{at:at(-.30,.47,.40),pole:at(-.65,.55,-.1),f:to(.30,-.62,.72),palm:to(.12,-.76,-.62),curl:[.2,.26,.3,.34,.4]},rise(t,6.3,7.1));
 rig.pose({chest:turned(yaw+a*.12-.08*walk*Math.cos(beat),mix(.08,.52,k)+breath,.05*k),hips:turned(yaw+.1*walk*Math.cos(beat),mix(.03,.20,k),0),head:turned(yaw+a*.85,clamp(-Math.atan2(d.y,Math.hypot(d.x,d.z)),-.5,.75)*.85,.16*during(t,7.2,7.7,8.4,8.9)),
  at:v(x-sy*.16*k+cy*.02*walk*Math.cos(beat),ground+mix(rig.hipHeight-.02-.02*walk*Math.cos(beat*2-.5),.37,k),z-cy*.16*k),held:0,feet:[feet(1,t),feet(-1,t)].map((f,i)=>i&&k?{...f,roll:.55*k}:f),floor:stage.floor,knees:mix(.12,.5,k),left:L,right:R});
 const [ex,ey]=rig.towards(look);actor.look(clamp(ex,-.6,.6),clamp(ey,-.4,.4));
 const w=mouth('gatis',t);actor.face({...w,jaw:Math.min(.42,w.jaw||0),press:.35*during(t,8.7,9.0,11.5,11.9),browInner:.25*during(t,7,7.3,8.6,9),browDown:.22,squint:.22,sneer:.15*during(t,8.7,9.1,12,12.5),blink:Math.max(0,...[6.9,8.75,10.4,11.3].map(b=>1-Math.abs(t-b)/.085))});
 mobile.position.copy(rig.grip('Left',.095,.034));mobile.quaternion.copy(rig.turn('Left')).multiply(q4.setFromEuler(new T.Euler(-PI/2,0,PI/2)));
}
