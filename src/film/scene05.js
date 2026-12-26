// Hades Garage. The mechanic stands at the nose of the player's car.
// The two insert shots look into the engine bay from behind the radiator.
import * as T from 'three';
import {shops,spot} from '../places.js';
import {makeCar} from '../cars.js';
import {puppet,turned,rise,during,clamp,drift} from './puppet.js';
import {mechanic,baseballCap} from './mechanic.js';
import {svilpe} from './team/profiles.js';
import {blinkAt,breathing,expression} from './team/motion.js';
import {shade} from './props.js';
import click from './voices/klikskis.mp3';
import metal from './voices/nolikt.mp3';
import cloth from './voices/drebes.mp3';
import slam from './voices/cirtiens.mp3';
import ignition from './voices/starteris.mp3';

export const id='hades-garage',title='Svilpe · Hades Garage',length=7.5,shop=shops.find(s=>s.id==='turbo');
export const hour=16,speech=[],clips={click,metal,cloth,slam,ignition};
const v=(...p)=>new T.Vector3(...p),PI=Math.PI,OPEN=1.5,SHUT=4.75;
const strokes=[2,2.54,3.08,3.62];
export const cues=[{t:.35,clip:'cloth'},{t:1.39,clip:'metal',gain:.58},{t:1.92,clip:'click'},
 ...strokes.flatMap(t=>[.24,.3,.36].map((d,i)=>({t:t+d,clip:'click',gain:.63-i*.1}))),
 {t:4.15,clip:'cloth'},{t:SHUT,clip:'slam',gain:.85},{t:5.09,clip:'ignition',gain:.72}];

export function view(t){
 const base={roll:0,steady:0,bars:1,grade:1,away:true,open:.28};
 if(t<OPEN){
  const k=t/OPEN;
  return {...base,eye:[5.6-1.6*k,1.12+.55*k,7.8-.9*k],at:[-.8,1.16,.5],focus:7,fov:36-4*k,veil:1-rise(t,0,.18)};
 }
 if(t<3.25){
  const k=(t-OPEN)/1.75;
  return {...base,eye:[.35-.25*k,1.33,.99+.08*k],at:[-.04,.94,.59],focus:.68,fov:41-6*k,open:.35,roll:-.06+.06*k};
 }
 if(t<SHUT){
  const k=rise(t,3.25,4.59);
  return {...base,eye:[.18-.08*k,.96,1.07],at:[0,1.23+.28*k,.46],fov:54,focus:.86,open:.32,veil:rise(t,4.61,SHUT)};
 }
 if(t<6.625){
  const k=rise(t,SHUT,6.6);
  return {...base,eye:[.25-.17*k,1.56,1.34-.28*k],at:[-.086,1.66,.08],focus:1.25-.28*k,fov:25,open:.72,veil:1-rise(t,SHUT,4.94)};
 }
 const k=rise(t,6.625,length);
 return {...base,eye:[-5.8-.6*k,1.23,5.86+.64*k],at:[0,1.04,1.5],fov:37,focus:7,veil:rise(t,7.21,length)};
}

// The ratchet pivots about the bolt on the intake. The socket and the hand
// share this pivot, including the return stroke that makes the clicking sound.
function equipment(){
 const props=new T.Group(),bay=new T.Group(),tool=new T.Group(),head=new T.Group(),feet=shade(.86,.64);
 head.add(baseballCap());props.add(head,bay,tool,feet);
 const metal=(color,shine=.48)=>new T.MeshStandardMaterial({color,roughness:1-shine,metalness:shine,emissive:color,emissiveIntensity:.09});
 const steel=metal(0xc3c9cc,.72),alloy=metal(0x646870),rubber=metal(0x171a20,.1),red=metal(0xe14b22,.24);
 function add(parent,geo,m,x,y,z){
  const o=new T.Mesh(geo,m);o.castShadow=o.receiveShadow=o.userData.moves=true;o.position.set(x,y,z);parent.add(o);return o;
 }
 const bar=(root,m,x,y,z,w,h,d)=>add(root,new T.BoxGeometry(w,h,d),m,x,y,z);
 const round=(root,m,x,y,z,r,h,n=28)=>add(root,new T.CylinderGeometry(r,r,h,n),m,x,y,z);
 // Steel ratchet, socket extension, ribbed rubber grip and thumb switch.
 round(tool,steel,0,.043,0,.014,.086);round(tool,alloy,0,.015,0,.018,.03,12);
 round(tool,steel,0,.093,0,.029,.024);round(tool,rubber,0,.108,0,.019,.009);
 bar(tool,steel,-.011,.115,.005,.028,.006,.008).rotation.y=-.45;
 bar(tool,steel,-.092,.093,0,.16,.017,.024);
 round(tool,red,-.219,.093,0,.021,.146).rotation.z=PI/2;
 for(let i=0;i<12;i++)round(tool,rubber,-.165-i*.01,.093,0,.022,.008).rotation.z=PI/2;
 // Cast cover, air hose, collar and fasteners. Only the close shots need
 // this assembly, so the real car keeps its original bonnet and paint.
 bar(bay,rubber,0,.55,.72,1.64,.42,1.0);
 bar(bay,alloy,.02,.78,.62,.68,.135,.26);
 for(let i=0;i<9;i++)bar(bay,steel,.025,.85,.51+i*.025,.64,.018,.011);
 for(const x of [-.29,.04,.32])for(const z of [.54,.70]){
  round(bay,alloy,x,.864,z,.019,.012);round(bay,steel,x,.879,z,.012,.02,6);
 }
 round(bay,rubber,.21,.87,.606,.059,.046);round(bay,red,.21,.897,.606,.052,.022,14);
 bar(bay,rubber,.21,.913,.606,.07,.012,.016);
 const hose=new T.CatmullRomCurve3([v(-.62,.68,.36),v(-.44,.78,.53),v(-.38,.79,.78),v(-.22,.75,.86),v(.65,.72,.86)]);
 add(bay,new T.TubeGeometry(hose,48,.065,24),rubber,0,0,0);
 for(const x of [-.17,-.14,.085,.12])round(bay,steel,x,.75-.038*(x+.22),.86,.068,.017).rotation.z=1.53;
 bar(bay,rubber,0,.738,.344,1.5,.1,.07);
 return {props,head,bay,tool,feet};
}

export async function build({vehicle,services,floor}){
 const {kind,look}=vehicle(),actor=await mechanic(),rig=puppet(actor),car=makeCar(kind,{remote:true,...look});
 const tools=equipment(),set=new T.Group(),nose=2.85,[x,z]=spot(shop,0,nose),y=floor(x,z);
 const ground=(u,d)=>floor(...spot(shop,u,nose-d))-y;
 set.name='Aina · '+title;set.position.set(x,y,z);set.rotation.y=-shop.dir;
 car.group.position.set(0,ground(0,nose)+.025,nose);
 car.group.rotation.x=Math.atan2(ground(0,nose-1.3)-ground(0,nose+1.3),2.6);
 set.add(car.group,actor.group,tools.props);
 let disposed=false;
 const stage={...tools,set,actor,rig,car,services,floor:ground,star:[actor.group,tools.head],
  fix(){set.updateMatrixWorld(true)},leave(){stage.dispose()},
  dispose(){
   if(disposed)return;disposed=true;set.removeFromParent();actor.dispose();car.dispose();
   const materials=new Set();
   tools.props.traverse(o=>{o.geometry?.dispose();if(o.material)materials.add(o.material)});
   for(const m of materials)m.dispose();
  }};
 return stage;
}

export function pose(t,stage){
 const {actor,rig,car,head,bay,tool,feet,floor}=stage;
 stage.services.hide(shop);
 const working=t>=OPEN&&t<SHUT;
 car.group.visible=!working;bay.visible=working;
 const bend=during(t,.86,1.97,4.06,4.93),down=during(t,1.48,1.94,4.09,4.45);
 const pull=strokes.reduce((a,s)=>a+during(t,s,s+.23,s+.26,s+.48),0);
 const nod=during(t,5.6,5.82,5.87,6.18),show=during(t,5.1,5.58,6.25,6.83);
 const breath=breathing(t,svilpe.index),pitch=.69*bend+.06*pull+.12*nod+.014*drift(t)-.009*breath;
 const glance=rise(t,4.79,5.35),yaw=.22*(1-bend)*(1-glance);
 const angle=-.36+pull*.78;
 const socket=v(.04,.881,.54),grip=v(-.217,.093,0).applyAxisAngle(v(0,1,0),angle).add(socket);
 const handle=v(-.29+.062*show,1.02+.50*show,.26+.1*show).lerp(grip,down);
 tool.rotation.set(0,angle*down,1.47*show,'YXZ');
 // Fingers follow the handle on each stroke and turn with it as he lifts it.
 const f=v(0,-.16,1).normalize().applyQuaternion(tool.quaternion);
 const palm=v(0,-1,-.16).normalize().applyQuaternion(tool.quaternion);
 const wrist=handle.clone().addScaledVector(f,-.08).addScaledVector(palm,-.031);
 // Tighten the grip on the power stroke. The little finger relaxes first.
 const squeeze=.053*pull;
 const right={at:wrist.toArray(),pole:[-.59,.98,0],f:f.toArray(),palm:palm.toArray(),
  curl:[.87,.79+squeeze,.84+squeeze,.87+squeeze,.81+squeeze-.06*show],reach:.32};
 const brace=v(.274,.93,.12).lerp(v(.319,.83,.29),bend);
 const rest=.25-.17*bend+.022*breath;
 const left={at:brace.toArray(),pole:[.59,1.03,-.18],f:[-.25,-1+bend*.84,.25+.75*bend],palm:[-1+bend,-.1-bend*.9,-.15],
  curl:[rest+.12,rest,rest+.04,rest+.08,rest+.13],reach:.19};
 const shoes=[1,-1].map(s=>({x:s*.205,z:s*.08,yaw:s*.21,lift:0}));
 rig.pose({chest:turned(yaw,.84*bend+.032*pull-.008*breath),hips:turned(0,.31*bend),head:turned(yaw,pitch,-.07+.06*bend),
  at:v(.012*Math.sin(3*t),rig.hipHeight-.035-.15*bend,-.16*bend),feet:shoes,knees:.32,floor,left,right});
 tool.position.copy(rig.grip('Right',.08,.031)).sub(v(-.217,.093,0).applyQuaternion(tool.quaternion)).lerp(socket,down);
 head.position.copy(rig.eyes());head.quaternion.copy(rig.skull());
 // His eyes return to the driver before the head turns. Keep the driver's
 // position through the cut to the wide shot, so he never tracks the crane.
 const driver=v(...view(clamp(t,SHUT,6.6)).eye);
 const target=driver.lerp(socket,during(t,.69,1.36,4.44,5.08));
 const [lookX,lookY]=rig.towards(target);
 actor.look(clamp(lookX,-.35,.35)+.012*drift(t,4),clamp(lookY,-.21,.18)+.014,target.distanceTo(head.position));
 const blink=Math.max(blinkAt(t,.84),blinkAt(t,4.78),blinkAt(t,5.8));
 const face=expression(svilpe.face,t,during(t,5.22,5.75,6.32,6.84),blink);
 actor.face({...face,squint:face.squint+.11*bend,browDown:.13+.29*bend-.11*show,browUp:face.browUp+.16*show});
 feet.position.y=.024;
}
