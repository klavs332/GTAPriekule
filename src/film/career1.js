// The acted scenes between the ditch and the first free drive with Gatis: what Vija saves, the list, the dashcam of Velta, the first visit
// to Gatis and the video of Eduards. How such a scene is written is told in stage.js.
import {staged,clamp,mix,rise,during,keyed,drift,T} from './stage.js';
import {board,chalkStick,keys,stool,table,money,picture,own,screen,frameOf,phoneWith} from './props-career.js';
import {crate,lighter,phone,bottle,shade} from './props.js';
import {enamel} from '../car.js';
import {shops} from '../places.js';
import {drop} from '../story.js';
import {getz} from '../ditch.js';
const V=(x,y,z)=>new T.Vector3(x,y,z),shop=id=>{const {x,z,dir}=shops.find(p=>p.id===id);return {x,z,dir}},spin=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
export const LOTS={garages:shop('garazas'),turbo:shop('turbo'),gatis:shop('gatis'),kings:shop('degviela')};

/** The old bonnet of the list, leaning on two tyres against the post between the doors. */
export function listOn(stage,x=.0,z=-3.86){
 const b=board(),wheel=enamel(0x15171a,12,0x222222);b.group.position.set(x,1.12,z);b.group.rotation.x=-.10;b.group.updateMatrix();
 for(const s of [-1,1])for(const h of [0,1]){const o=new T.Mesh(new T.TorusGeometry(.235,.088,12,30).rotateX(Math.PI/2),wheel);o.position.set(x+s*.40,.09+h*.19+.09,z+.10);o.rotation.z=.02*s;stage.set.add(own(o))}
 const box=new T.Mesh(new T.BoxGeometry(1.1,.05,.42),enamel(0x6d5636,10,0x111111));box.position.set(x,.50,z+.08);stage.set.add(own(box),b.group);const s=shade(1.7,1.0,.55);s.position.set(x,.03,z+.15);stage.set.add(s);
 b.group.position.y=1.02;b.group.updateMatrix();return b;
}

let B5,stick5,bit5;
const ring5=(t,a,b,q=0)=>{const k=clamp((t-a)/(b-a)),w=-2.2+6.5*k;return [.402+(q*.006)+(.144+q*.013)*Math.cos(w),.368+(.054+q*.01)*Math.sin(w)]};
const mark5=t=>{const [u,w]=t<6.2?ring5(t,3.7,4.75):ring5(t,7.35,8.1,1),p=B5?B5.point(u,w,.02):V(0,1.2,-3.9);return p.toArray()};
const septita=staged({
 id:'septita-vieta',length:14.4,title:'Septītā vieta',lift:.32,place:LOTS.garages,clouds:3,
 veil:[[-1,0,0,.35],[14.0,14.38,99,100]],
 lines:[[4.95,'arvids','Viņš tev jau atteica, ja?','s05a'],[8.25,'arvids','Tiec līdz trešajai vietai. Tad viņam jāstājas blakus vai jāatdod atslēgas.','s05b']],
 cues:[[.55,'drebes',.8],[1.15,'drebes',.8],[2.75,'roka',.7],[3.75,'nolikt',.25],[4.3,'nolikt',.2],[7.4,'nolikt',.25],[8.08,'klikskis',1]],
 shots:[
  {t:0,eye:[-1.55,1.25,-2.15],at:[.22,1.05,-3.7],fov:40,to:{eye:[-1.15,1.22,-2.35]}},
  {t:2.35,eye:[-.35,1.64,-1.78],at:'arvids',fov:36,hand:1.4,open:.7},
  {t:3.62,eye:[-.42,1.46,-3.22],at:[-.10,1.10,-3.9],fov:50,hand:1.3,to:{fov:46}},
  {t:4.9,eye:[-.30,1.60,-2.25],at:'arvids',fov:27,hand:1.2,open:.8,to:{fov:24}},
  {t:7.28,eye:[-.44,1.42,-3.28],at:[-.10,1.08,-3.9],fov:48,hand:1.8},
  {t:8.3,eye:[-.30,1.60,-2.25],at:'arvids',fov:25,hand:1.2,open:.8,to:{fov:22}},
  {t:12.15,eye:[-.35,1.30,-2.75],at:[-.10,1.09,-3.9],fov:34,to:{eye:[-.22,1.18,-3.05]}}],
 cast:{arvids:{high:[[0,-.34],[1.75,-.34],[2.3,0],[15,0]],walk:[[0,.80,-3.36,-2.35],[1.9,.80,-3.36,-2.35],[2.6,.72,-3.12,-.95],[15,.72,-3.12,-.95]],
  hands:{right:[[0,'wipe',t=>B5?B5.point(.45+.13*Math.sin(t*9.5)*during(t,.3,.5,1.8,2),.913,.0).toArray():[0,.9,-3.8],.4],[2.05,'hang'],[2.45,'give',[.12,1.22,-2.62],.4],[3.3,'pocket',null,.5]],left:[[0,'hang'],[5.1,'chin',null,.6],[7.0,'pocket'],[9.8,'point',()=>B5?B5.point(.40,.40,.04).toArray():[0,1,-3.9],.5],[12.1,'hang']]},
  gaze:[[0,()=>[.0,.75,-3.9]],[2.3,'lens'],[3.5,()=>[-.1,1.1,-3.9]],[4.85,'lens'],[7.1,()=>[-.1,1.1,-3.9]],[8.3,'lens'],[9.9,()=>[-.1,1.1,-3.9]],[10.7,'lens']],
  lean:[[0,.42,0],[1.8,.42,0],[2.6,.05,0],[4.9,.05,.02],[6.5,.09,.05],[15,.08,.03]],
  face:[[0,{browDown:.3}],[2.4,{smile:.35,squint:.4}],[5,{smile:.5,browUp:.5,squint:.35}],[8.2,{browDown:.35,squint:.45}],[11,{smile:.35,squint:.5}]]}},
 me:{show:[[2.35,4.9],[7.28,8.3]],right:[[0,'hang'],[2.5,'give',[.06,1.17,-2.55],.45],[3.35,'hang'],[3.6,'write',mark5,.01]]},
 props(stage){B5=listOn(stage);stick5=chalkStick();bit5=chalkStick();bit5.scale.y=.45;stage.set.add(stick5,bit5)},
 act(t,stage){
  B5.show(rise(t,.45,1.85),clamp((t-3.7)/1.05)+clamp((t-7.35)/.72)*.93);
  const lie=spin(0,0,1.35);bit5.visible=t>8.06;
  if(t<2.95)stage.hold('arvids','Right',stick5,.10,.03,lie);
  else if(t<8.4){stage.hold('me','Right',stick5,.09,.03,lie);if(t>3.6){const m=V(...mark5(t));stick5.position.copy(m).add(V(.012,-.018,.024));stick5.rotation.set(.8,0,-.6)}}
  else stick5.visible=false;
  const f=t-8.06;if(f>0){const p=B5.point(...ring5(8.06,7.35,8.1,1),.03);bit5.position.set(p.x+.1*f,Math.max(.56,p.y-4.9*f*f),p.z+.12*Math.min(f,.4));bit5.rotation.set(f*9,0,f*14);if(f>.4)bit5.rotation.set(0,0,1.57)}
 }
});

// ---------------------------------------------------------------------------------------------------------
// Atlikums, the morning after: the lighter in the grass, then the keys of the bus.
let L4,K4;const PALM=[-1.02,1.72,4.72];
const rits=staged({
 id:'atlikums',length:10.3,title:'Atlikums',place:getz,clouds:7,lift:.12,
 veil:[[-1,0,0,.6],[9.75,10.25,99,100]],
 lines:[[2.75,'vija','Klausies, braucēju man šorīt vajag. Buss pie apļa. Kravu ved uz Gaismu. Tikai šoreiz pa ceļu, labi?','van1']],
 cues:[[.2,'pile',.6],[1.35,'drebes',.6],[1.75,'skiltavas',.35],[4.75,'nolikt',.5],[4.8,'klikskis',.35]],
 shots:[
  {t:0,eye:[-1.25,1.05,3.1],at:[.25,.72,1.75],fov:38,to:{eye:[-.95,1.0,2.95],at:[.35,.95,1.9]}},
  {t:1.55,eye:[-.72,1.55,2.85],at:[.05,1.18,2.2],fov:30,hand:1.3,to:{at:[.24,1.85,2.1]},ease:'in'},
  {t:2.65,eye:[-1.45,2.24,4.75],at:'vija',fov:34,hand:1.2,open:.7},
  {t:4.45,eye:[-1.42,2.20,4.76],at:[-.92,1.70,4.70],fov:40,hand:1.2},
  {t:5.75,eye:[-1.45,2.24,4.75],at:'vija',fov:28,hand:1.2,open:.8,to:{fov:25}},
  {t:8.25,eye:[-1.6,2.25,5.3],at:[-9,1.4,4.8],fov:42,to:{eye:[-1.9,2.22,5.3]}}],
 cast:{vija:{walk:[[0,.48,1.95,-.75],[2.1,.48,1.95,-.75],[2.65,-.45,4.72,-1.57,'cut'],[12,-.45,4.72,-1.57]],high:[[0,-.62],[1.35,-.62],[2.3,-.05],[2.65,0,'cut'],[12,0]],lean:[[0,.62,0],[1.35,.62,0],[2.3,.08,0],[2.65,.06,.02,'cut'],[12,.05,-.02]],
  hands:{right:[[0,'reach',[.12,.60,2.32],.4],[1.45,'phone',null,.5],[2.65,'give',PALM],[4.4,'reach',PALM,.3],[5.6,'talk',null,.5],[8.0,'point',[-9,1.6,4.8],.4],[9.2,'hang']],left:[[0,'hang'],[2.65,'hips']]},
  gaze:[[0,[.1,.6,2.3]],[1.6,[-.05,1.2,2.4]],[2.65,'lens'],[4.5,PALM],[5.3,'lens'],[7.4,()=>[-9,1.6,4.8]],[8.2,'lens'],[9.4,()=>[-9,1.6,4.8]]],
  face:[[0,{browDown:.3}],[2.65,{squint:.3,press:.2}],[7.2,{browUp:.45,smile:.15}],[8.3,{browUp:.5,smile:.4}]]}},
 cars:{t5:{kind:'t5',path:[[0,-9.5,5.2,1.57]]}},
 me:{show:[[4.45,5.75]],right:[[0,'give',PALM]]},
 props(stage){L4=lighter().group;L4.scale.setScalar(1.15);K4=keys();stage.set.add(L4,K4)},
 act(t,stage){
  if(t<1.4){L4.position.set(.12,stage.floor(.12,2.32)+.035,2.32);L4.rotation.set(.3,.8,1.35);L4.visible=true}
  else if(t<4.78)stage.hold('vija','Right',L4,.095,.03,spin(0,0,1.4));
  else{L4.visible=t<5.75;stage.hold('me','Right',L4,.085,.022,spin(1.45,.4,.3));L4.visible=t<5.75}
  if(t<2.65)K4.visible=false;else if(t<4.78)stage.hold('vija','Right',K4,.10,.045);else{stage.hold('me','Right',K4,.06,.035,spin(1.5,0,.9));K4.visible=t<5.75}
 }
});

// The delivery is done: the video, the phone goes off, and the car with the paper on it comes out of the dark. Which one he takes, he chooses after it.
let P4,D4,keysA,doorB,adB,shedB;const X4=6.35,Z4=1.35,GOLF=[-.1,-7.6];
const samaksa=staged({
 id:'atlikums-golfs',length:21.4,title:'Alga par kravu',place:{x:drop.x-1,z:drop.z-2,dir:0},clouds:2,lift:.10,
 veil:[[-1,0,0,.35],[9.42,9.56,9.62,9.72],[21.0,21.38,99,100]],
 lines:[[1.15,'vija','Redzēji, ko par tevi salikuši? Pilns esot bijis.','pay1'],[5.75,'vija','Es tev to alu pārdevu. Tu pat pie pudeles netiki.','pay2'],[12.9,'vija','Par piegādi. Vienam laikam šodien brīvs.','mine1']],
 cues:[[.45,'nolikt',.9],[.47,'klikskis',.5],[5.3,'klikskis',.8],[9.7,'durvis',.6],[9.95,'kaste',.35],[10.5,'kaste',.35],[11.7,'drebes',.6],[16.4,'roka',.6],[17.5,'starteris',.9],[19.2,'starteris',1]],
 shots:[
  {t:0,eye:[4.95,1.62,.75],at:[X4-.1,1.0,Z4],fov:40,hand:1.2},
  {t:1.05,eye:[5.0,1.60,1.05],at:'vija',fov:34,open:.7},
  {t:2.35,eye:[5.55,1.42,1.30],at:[X4-.30,1.34,Z4+.08],fov:27,hand:1.3,to:{fov:24}},
  {t:5.15,eye:[5.0,1.60,1.05],at:'vija',fov:30,open:.8,to:{fov:27}},
  {t:9.55,eye:[GOLF[0]+1.35,1.05,GOLF[1]-2.75],at:[GOLF[0]-.1,1.0,GOLF[1]+1.4],fov:52,to:{eye:[GOLF[0]+1.25,1.12,GOLF[1]-2.6]}},
  {t:11.45,eye:[GOLF[0]-.75,1.38,GOLF[1]+4.2],at:[GOLF[0],1.05,GOLF[1]+1.8],fov:34,hand:1.2},
  {t:12.9,eye:[GOLF[0]-1.35,1.62,GOLF[1]+4.6],at:'vija',fov:32,open:.7,to:{fov:28}},
  {t:16.3,eye:[GOLF[0]-.30,1.62,GOLF[1]+4.05],at:[GOLF[0]+.02,1.16,GOLF[1]+3.68],fov:46,hand:1.2},
  {t:17.35,eye:[GOLF[0]-.95,.70,GOLF[1]+5.6],at:[GOLF[0]+.02,.78,GOLF[1]+1.6],fov:34,hand:1.3,to:{fov:31}}],
 cast:{vija:{walk:[[0,X4+.42,Z4+.05,-1.57],[9.5,X4+.42,Z4+.05,-1.57],[9.56,GOLF[0]+1.3,GOLF[1]+4.4,3.14,'cut'],[10.4,GOLF[0]+1.25,GOLF[1]+3.9,3.14],[11.4,GOLF[0]+.95,GOLF[1]+3.35,3.4],[12.4,GOLF[0]+.62,GOLF[1]+3.2,-.75],[17.2,GOLF[0]+.62,GOLF[1]+3.2,-.75],[17.35,GOLF[0]+1.75,GOLF[1]+4.0,-1.4,'cut'],[25,GOLF[0]+1.75,GOLF[1]+4.0,-1.4]],
  hands:{right:[[0,'hang'],[.8,'phone'],[2.0,'show',()=>[X4-.30,1.36,Z4+.08]],[5.15,'phone',null,.3],[7.4,'talk'],[9.5,'reach',()=>[GOLF[0]+1.0,1.9,GOLF[1]+3.6]],[11.0,'hang'],[11.5,'reach',()=>[GOLF[0]+.15,1.24,GOLF[1]+2.35]],[12.35,'hips'],[15.8,'give',()=>[GOLF[0]+.06,1.16,GOLF[1]+3.66],.4],[17.0,'hang']],left:[[0,'lean',()=>[X4+.10,.92,Z4+.32]],[9.5,'hang'],[12.5,'hips'],[17.4,'crossed']]},
  gaze:[[0,'lens'],[2.0,()=>P4.position.toArray()],[4.1,'lens'],[5.2,()=>P4.position.toArray()],[5.8,'lens'],[9.6,()=>[GOLF[0],1,GOLF[1]]],[12.4,'lens'],[14.1,()=>[GOLF[0],1,GOLF[1]+1]],[15.0,'lens'],[17.4,()=>[GOLF[0],1,GOLF[1]+1]]],
  face:[[0,{browUp:.3}],[4.2,{browDown:.35,press:.3}],[5.8,{browDown:.5,sneer:.15}],[8.2,{smile:.2,browDown:.2}],[12.4,{smile:.35,browUp:.2}],[15.3,{smile:.55,squint:.3}],[18.3,{browUp:.6,press:.5}],[19.6,{smile:.6,squint:.4}]],lean:[[0,.10,0],[2,.16,0],[5.2,.12,0],[9.5,.05,0],[25,.05,0]]}},
 cars:{golf:{kind:'zigulis',show:[[9.4,99]],path:[[0,GOLF[0],GOLF[1],3.14],[19.9,GOLF[0],GOLF[1],3.14],[21.6,GOLF[0],GOLF[1]+1.7,3.14]]}},
 me:{show:[[0,1.05],[16.3,17.35]],right:[[0,'point',[X4-.12,1.0,Z4-.1]],[.42,'reach',[X4-.16,.98,Z4-.06],.12],[.7,'hang',null,.4],[16.25,'hang'],[16.4,'give',()=>[GOLF[0]+.02,1.12,GOLF[1]+3.70],.35]]},
 async props(stage){
  const T4=table(1.5,.94,.55);T4.position.set(X4,stage.floor(X4,Z4),Z4);T4.rotation.y=Math.PI/2;stage.set.add(T4);const c=crate(20);c.position.set(X4+.05,1.10,Z4-.45);c.rotation.y=.3;stage.set.add(c);
  D4=await screen(640,320,(g,W,H,frame,name,n,off)=>{if(off){g.fillStyle='#050607';g.fillRect(0,0,W,H);return}frame(n,0,0,W,H,name==='window'?[0,.56,.88,.44]:undefined);g.fillStyle='#fff';g.font='bold 24px Arial';g.fillText('PILNS PIE STŪRES 😂',22,H-26);g.fillStyle='#fff6';g.fillRect(22,H-14,W-44,4);g.fillStyle='#ff3b30';g.fillRect(22,H-14,(W-44)*(name==='window'?.25:.8),4)});
  P4=phoneWith(phone,D4);P4.scale.setScalar(1.25);stage.set.add(P4);keysA=keys();stage.set.add(keysA);
  // The store: dark walls, a door that rolls up, and the Golf in between.
  shedB=new T.Group();const iron=enamel(0x4b5046,8,0x101010);iron.side=T.DoubleSide;const wall=(w,h,x,y,z,r=0)=>{const o=new T.Mesh(new T.PlaneGeometry(w,h),iron);o.position.set(x,y,z);o.rotation.y=r;shedB.add(o)};
  const [gx,gz]=[GOLF[0],GOLF[1]];wall(5.4,2.8,gx,1.4,gz-3.4);wall(6.0,2.8,gx-1.9,1.4,gz-.4,Math.PI/2);wall(6.0,2.8,gx+1.9,1.4,gz-.4,Math.PI/2);const roof=new T.Mesh(new T.PlaneGeometry(3.8,6.0).rotateX(Math.PI/2),iron);roof.position.set(gx,2.7,gz-.4);shedB.add(roof);const slab=new T.Mesh(new T.PlaneGeometry(3.8,6.0).rotateX(-Math.PI/2),enamel(0x55564f,6,0x0a0a0a));slab.position.set(gx,.035,gz-.4);shedB.add(slab);
  doorB=new T.Group();const leaf=enamel(0x7f867c,26,0x333333);for(let i=0;i<13;i++){const o=new T.Mesh(new T.BoxGeometry(3.76,.205,.035),leaf);o.position.y=.11+i*.208;o.rotation.x=.10;doorB.add(o)}doorB.position.set(gx,0,gz+2.55);shedB.add(doorB);own(shedB);stage.set.add(shedB);
  const ad=picture(420,260,(g,w,h)=>{g.fillStyle='#e8d21c';g.fillRect(0,0,w,h);g.fillStyle='#14161a';g.textAlign='center';g.font='900 64px Arial';g.fillText('PĀRDOD',w/2,76);g.font='bold 40px Arial';g.fillText('Žigulis · Twingo · Golfs',w/2,140,w-30);g.font='bold 44px Arial';g.fillText('jautāt Gaismā',w/2,206)},false);ad.redraw();
  const m=enamel(0xffffff,8,0x111111);m.map=ad.map;adB=new T.Mesh(new T.PlaneGeometry(.46,.285),m);stage.set.add(own(adB));
 },
 act(t,stage){
  const roll=t>=2.35&&t<5.3?t-2.35:null,off=t>5.33;D4.redraw(roll!==null&&roll<1.25?'window':'roll',roll===null?frameOf('window',.3):roll<1.25?frameOf('window',.2+roll):frameOf('roll',roll-1.25),off);
  if(t<9.5)stage.hold('vija','Right',P4,.10,.045);else P4.visible=false;
  if(P4.visible&&t>1.2){const e=stage.eyesOf('vija',t),lens=samaksa.view(t).eye;P4.lookAt(V(...lens).applyMatrix4(stage.set.matrixWorld));if(t>5.4)P4.rotateY(.9)}
  if(t<.42)stage.hold('me','Right',keysA,.09,.03);else if(t<9.5){keysA.position.set(X4-.17,.952,Z4-.05);keysA.rotation.set(-Math.PI/2,0,.7);keysA.visible=true}
  else if(t<16.62){stage.hold('vija','Right',keysA,.10,.035);keysA.visible=t>15.5}else{stage.hold('me','Right',keysA,.08,.03,spin(1.2,0,.4));keysA.visible=t<17.35}
  shedB.visible=t>9.4;doorB.position.y=2.45*rise(t,9.75,11.15);
  // The paper comes off at one corner, then all of it.
  const k=rise(t,11.85,12.3),f=clamp((t-12.3)/.9);adB.visible=t>9.4&&t<16;adB.position.set(GOLF[0]+.05+.25*Math.sin(f*5)*f,Math.max(.06,1.17-.09*k-1.15*f*f),GOLF[1]+2.00+.10*k+.55*f);adB.rotation.set(-.62+.5*k-1.2*f,.0,-.9*k+.6*f);
  // It shakes when the starter turns, and catches the second time.
  const s=during(t,17.5,17.6,18.35,18.5)+during(t,19.2,19.3,99,100)*(t<19.9?1.2:.35),g=stage.cars.golf.group;g.position.y+=.004*s*Math.sin(t*88);g.rotation.z+=.006*s*Math.sin(t*61);stage.cars.golf.illuminate?.(t>19.95?1:.0);
 }
});

// ---------------------------------------------------------------------------------------------------------
// What the camera of the Civic saw in the yard of the workshop.
let R6,part6,C6,cam6,bonnet6;const CAM=[-1.7,1.52,6.4],VO=[4.6,4.2,-.5],LOT=.56; // the lot rises here
const civic=(x,y,z)=>[VO[0]+Math.cos(VO[2])*x+Math.sin(VO[2])*z,y+LOT,VO[1]-Math.sin(VO[2])*x+Math.cos(VO[2])*z],SEAT=civic(-.35,0,.14);
const veltas=staged({
 id:'veltas-ieraksts',length:14.0,title:'Veltas ieraksts',place:LOTS.turbo,clouds:5,lift:.06,
 veil:[[-1,0,0,.35],[13.55,13.95,99,100]],still:[[9.05,11.15]],
 lines:[[3.0,'velta','Man tas puika teica, ka tev palīdzējis.','s06a'],[9.3,'velta','Tu parasti pēc remonta kaut ko atstāj viņam piemiņai?','s06b']],
 cues:[[.5,'klikskis',.7],[1.1,'klikskis',.7],[1.7,'klikskis',.7],[3.3,'durvis',1],[4.3,'drebes',.6],[4.9,'pudele',.5],[5.6,'pudele',.4],[9.05,'klikskis',.9],[12.9,'klikskis',.6]],
 shots:[
  {t:0,eye:civic(.46,1.12,-.06),at:civic(-.10,1.14,-.44),fov:44,hand:1.1,to:{at:'velta',fov:46},ease:'in'},
  {t:2.3,eye:CAM,at:[-1.0,.95,-1.6],fov:58,hand:.15,open:.1,focus:7,rec:'02.06.2026  18:41:07   KAMERA 1   REC'},
  {t:5.9,eye:civic(.44,1.08,-.33),at:'velta',fov:42,open:.7,hand:1.1},
  {t:7.2,eye:CAM,at:[-1.0,.95,-1.6],fov:46,hand:.1,open:.1,focus:7,rec:'02.06.2026  18:43:52   KAMERA 1   REC',to:{fov:34,at:[-2.1,1.05,-1.5]}},
  {t:9.05,eye:CAM,at:[-2.1,1.05,-1.5],fov:34,hand:0,open:.1,focus:7,rec:'02.06.2026  18:43:54   KAMERA 1   PAUZE',to:{fov:19,at:[-2.72,1.14,-1.3]}},
  {t:11.15,eye:civic(.44,1.08,-.33),at:'velta',fov:40,open:.8,hand:1.1,to:{fov:36}}],
 cast:{velta:{sit:{y:.53,out:.62,feet:.05,floor:.16},show:[[0,2.3],[5.9,7.2],[11.15,99]],walk:[[0,SEAT[0],SEAT[2],2.64]],
   hands:{left:[[0,'reach',civic(-.13,1.12,-.38)],[5.9,'wheel'],[12.7,'reach',civic(-.13,1.12,-.38)]],right:[[0,'lap'],[5.9,'wheel']]},
   gaze:[[0,civic(-.10,1.13,-.44)],[1.9,'lens'],[5.9,civic(-.10,1.13,-.44)],[6.4,'lens'],[11.15,'lens'],[12.7,civic(-.10,1.13,-.44)]],face:[[0,{squint:.4}],[5.9,{browUp:.5,press:.3}],[11.15,{browUp:.55,squint:.3,smile:.2}]]},
  gatis:{show:[[2.3,5.9],[7.2,11.15]],walk:[[0,-1.0,-.35,3.0],[4.0,-1.0,-.35,3.0],[4.8,-1.0,-.25,2.2],[6.5,-1.0,-.25,2.2],[7.2,-1.45,-.55,-1.75,'cut'],[14,-1.5,-.55,-1.75]],
   hands:{right:[[0,'lean',()=>[-1.25,1.02+.32*(1-bonnet(2.5)),-1.25]],[2.4,'lean',t=>[-1.25,1.02+.45*(1-bonnet(t)),-1.15],.1],[3.7,'rag',null,.5],[7.2,'give',[-2.42,1.16,-.85]]],left:[[0,'lean',t=>[-.78,1.02+.45*(1-bonnet(t)),-1.15]],[3.7,'rag',null,.5],[7.2,'hips']]},
   gaze:[[0,[-1,.8,-1.4]],[4.2,[-3,1.4,2]],[7.2,[-2.6,1.4,-.9]]],lean:[[0,.30,0],[3.3,.42,0],[3.9,.06,0],[7.2,.05,0]],face:[[0,{browDown:.4}],[4.2,{smile:.4}],[7.2,{smile:.45,squint:.4}]]},
  tomass:{show:[[2.3,5.9],[7.2,11.15]],walk:[[0,3.4,-3.9,-1.57],[2.6,3.4,-3.9,-1.57],[5.9,-1.4,-3.9,-1.57],[7.2,-3.35,-1.05,1.35,'cut'],[14,-3.35,-1.05,1.35]],hands:{left:[[0,'crate'],[7.2,'give',[-2.55,1.13,-.95]]],right:[[0,'crate'],[7.2,'hang']]},gaze:[[0,[-3,1,-3.9]],[4.1,'gatis'],[7.2,'gatis']],face:[[0,{press:.3}]]}},
 cars:{civic:{kind:'civic',color:'#ee6fa8',livery:'velta',plate:'VELTA',path:[[0,...VO]],show:[[0,2.3],[5.9,7.2],[11.15,99]]},getz:{kind:'getz',path:[[0,-1.0,-2.75,Math.PI]],show:[[2.3,5.9],[7.2,11.15]]}},
 props(stage){
  C6=crate(20);part6=own(new T.Mesh(new T.CylinderGeometry(.035,.028,.09,14),enamel(0xb9bcc0,160,0xffffff)));cam6=new T.Group();cam6.add(new T.Mesh(new T.BoxGeometry(.10,.055,.035),enamel(0x111316,60,0x555555)),(()=>{const o=new T.Mesh(new T.CircleGeometry(.004,10),new T.MeshBasicMaterial({color:0xff2a1a}));o.position.set(.035,.015,.0185);return o})());own(cam6);
  cam6.position.set(...civic(-.10,1.14,-.44));cam6.rotation.y=VO[2]+.1;
  bonnet6=new T.Mesh(new T.BoxGeometry(1.34,.03,.82).translate(0,0,.41),enamel(0xaeb4b8,140,0x888888));bonnet6.position.set(-1.0,.985,-2.05);stage.set.add(C6,part6,cam6,own(bonnet6));
 },
 act(t,stage){
  const film=t>=2.3&&t<5.9||t>=7.2&&t<11.15;cam6.visible=!film;C6.visible=film&&t<5.9;part6.visible=film&&t>7;bonnet6.visible=film&&t<5.9;bonnet6.rotation.x=-.95*(1-bonnet(t))+.06;
  if(C6.visible){const l=stage.rigs.tomass.grip('Left',.05,.02),r=stage.rigs.tomass.grip('Right',.05,.02);C6.position.copy(l).lerp(r,.5);C6.position.y+=.02;C6.rotation.y=Math.PI/2}
  if(part6.visible)stage.hold('gatis','Right',part6,.10,.035,spin(1.2,0,.4));
  if(t>3.3&&t<3.7)stage.cars.getz.group.position.y-=.025*Math.exp(-(t-3.3)*9)*Math.cos((t-3.3)*30);
 }
});
function bonnet(t){return rise(t,2.95,3.3)}

// ---------------------------------------------------------------------------------------------------------
// The first visit to the one who sent him into the ditch. Nobody touches the car alone this time.
let S7,M7,K7;const G7=[-.55,1.62,-2.95];
const vizite=staged({
 id:'pirma-vizite',length:16.2,title:'Pirmā vizīte pie Gata',place:LOTS.gatis,clouds:4,lift:.36,
 veil:[[-1,0,0,.4],[15.75,16.15,99,100]],
 lines:[[5.0,'gatis','Tu gribi, lai es tev sačipoju to, ar ko tu mani taisies izkost?','s07a'],[12.0,'gatis','Skaidrs. Šoreiz skatīsimies abi.','s07b']],
 cues:[[.2,'kaste',.7],[1.0,'cirtiens',.6],[3.35,'nolikt',.6],[4.2,'klikskis',.5],[10.6,'kaste',.6],[11.2,'drebes',.7]],
 mine:[[0,0,.35,0]],
 shots:[
  {t:0,eye:[-2.5,.55,2.9],at:[.0,.75,-.4],fov:44,to:{eye:[-2.4,.62,2.6]}},
  {t:1.35,eye:[.75,1.62,-2.15],at:'gatis',fov:36,hand:1.1,open:.7},
  {t:3.0,eye:[.92,1.62,-3.02],at:[1.28,1.0,-3.55],fov:50,hand:1.3},
  {t:4.85,eye:[.55,1.60,-2.40],at:'gatis',fov:29,hand:1.1,open:.8,to:{fov:25}},
  {t:10.35,eye:[-2.35,.95,-3.6],at:[-1.15,.45,-2.3],fov:46,hand:1.2},
  {t:11.35,eye:[-1.15,1.62,-2.35],at:'gatis',fov:36,hand:1.2,ease:'out',over:1.0,to:{eye:[-1.15,1.16,-2.35]}},
  {t:13.3,eye:[-1.15,1.16,-2.35],at:'gatis',fov:29,hand:1.1,open:.7,to:{fov:26}}],
 cast:{gatis:{walk:[[0,.10,-3.75,2.9],[1.9,.10,-3.75,2.9],[2.8,.18,-3.65,.35],[10.2,.18,-3.65,.35],[10.35,.35,-2.75,-1.2,'cut'],[17,.35,-2.75,-1.2]],
  hands:{right:[[0,'rag'],[4.8,'rag'],[6.4,'point',()=>[-.2,.9,-1.6]],[7.9,'rag',null,.6],[10.35,'hips'],[13.0,'lean',()=>[.05,.93,-1.55],.6]],left:[[0,'rag'],[6.4,'hips'],[7.9,'rag',null,.6],[10.35,'hang'],[12.3,'talk'],[13.6,'hips']]},
  gaze:[[0,[.3,1.1,-4.6]],[1.8,'lens'],[3.2,[1.3,1,-3.6]],[4.9,'lens'],[6.5,()=>[-.2,.9,-1.4]],[7.6,'lens'],[10.35,()=>[-1.1,.8,-2.35]],[11.8,'lens'],[13.4,()=>[-.1,.9,-1.2]],[14.3,'lens']],
  face:[[0,{}],[2,{browUp:.5}],[4.9,{browDown:.35,squint:.5}],[8.6,{smile:.3,browUp:.4}],[11.4,{browUp:.4,press:.35}],[12.2,{squint:.5,smile:.2}],[14.6,{press:.4,browDown:.2}]],lean:[[0,.1,0],[4.9,.08,0],[8,.12,.03],[10.2,.05,0],[10.35,.04,0,'cut'],[13,.16,0],[17,.16,0]]}},
 me:{show:[[3.0,4.85]],right:[[0,'point',[1.2,1.1,-3.4]],[3.05,'reach',[1.22,.98,-3.52],.25],[3.6,'hang'],[4.0,'give',[1.12,1.22,-3.38],.3],[4.45,'hang',null,.35]]},
 props(stage){S7=stool();M7=money(5);K7=keys();const c=table(.9,.92,.5,0x59605a);c.position.set(1.35,stage.floor(1.35,-3.65),-3.65);stage.set.add(S7,M7,K7,c)},
 act(t,stage){
  // The lift goes the last hand's breadth down.
  M7.position.set(1.24,stage.floor(1.35,-3.65)+.935,-3.55);M7.rotation.y=.4;M7.visible=t>3.28;
  if(t>3.9&&t<4.85)stage.hold('me','Right',K7,.09,.03,spin(.6,0,.2));else K7.visible=false;
  const k=rise(t,10.5,11.15);S7.position.set(mix(-1.95,-1.15,k),stage.floor(-1.2,-2.35),mix(-3.1,-2.35,k));S7.rotation.set(0,.4+k*.8,.10*during(t,10.5,10.6,11.05,11.15));S7.visible=t<11.35;
 }
});

// ---------------------------------------------------------------------------------------------------------
// Whose phone it was. Under the lamps of the petrol station, late.
let D8,P8;
const filmeja=staged({
 id:'kurs-filmeja',length:16.4,title:'Kurš filmēja?',place:LOTS.kings,hour:20.9,clouds:6,lift:.10,
 veil:[[-1,0,0,.5],[15.95,16.35,99,100]],
 lines:[[1.7,'eduards','To video es filmēju. Tomass palūdza atsūtīt. Pateica, ka grib redzēt, kurš pirmais izkustējās.','s08a'],[9.75,'eduards','Re, ko viņš izgrieza. Ņem. Te ir viss.','s08b']],
 cues:[[.4,'klikskis',.25],[1.1,'klikskis',.25],[1.5,'klikskis',.25],[4.5,'klikskis',.3],[8.35,'masinu',.55,'dash'],[12.2,'roka',.6],[14.0,'klikskis',.6]],
 shots:[
  {t:0,eye:[7.0,1.5,5.6],at:[4.4,1.15,1.2],fov:40,to:{eye:[6.4,1.5,5.0]}},
  {t:1.6,eye:[4.05,1.62,3.65],at:'eduards',fov:31,hand:1.2,open:.7,to:{fov:29}},
  {t:4.75,eye:[4.35,1.52,2.95],at:[4.36,1.40,2.62],fov:23,hand:1.2},
  {t:6.55,eye:[4.05,1.62,3.65],at:'eduards',fov:28,hand:1.2,open:.8},
  {t:8.3,eye:[4.35,1.52,2.95],at:[4.36,1.40,2.62],fov:19,hand:1.2},
  {t:9.65,eye:[4.05,1.62,3.65],at:'eduards',fov:29,hand:1.2,open:.8,to:{fov:26}},
  {t:13.75,eye:[4.1,1.60,3.75],at:[4.02,1.23,3.42],fov:30,hand:1.5}],
 cast:{eduards:{walk:[[0,4.45,2.15,.05],[20,4.45,2.15,.05]],
  hands:{right:[[0,'phone'],[4.7,'show',[4.36,1.40,2.62]],[6.6,'phone'],[8.2,'show',[4.36,1.40,2.62]],[9.7,'phone'],[11.7,'give',[4.25,1.25,2.95],.4],[12.9,'hang']],left:[[0,'pocket'],[2.9,'talk'],[4.4,'pocket'],[8.0,'point',[4.36,1.40,2.6],.4],[9.6,'pocket']]},
  gaze:[[0,[4.36,1.40,2.6]],[1.6,'lens'],[4.6,[4.36,1.40,2.6]],[6.6,'lens'],[8.2,[4.36,1.40,2.6]],[9.8,'lens'],[11.5,[4.36,1.40,2.6]],[12.4,'lens']],lean:[[0,-.05,.05],[4.5,.05,.02],[9.6,.08,0],[20,.02,0]],
  face:[[0,{press:.2}],[1.7,{browInner:.5}],[4.3,{browInner:.6,press:.3}],[9.7,{browDown:.4,squint:.3}],[12.2,{browInner:.4,press:.4}]]}},
 cars:{e91:{kind:'e91d',kit:'m',color:'#dfe2e1',plate:'EDUARDS',path:[[0,4.5,-.55,0]]}},
 me:{show:[[13.75,99]],right:[[0,'phone']]},
 async props(stage){
  D8=await screen(640,320,(g,W,H,frame,n,note)=>{frame(n);g.fillStyle='#fff8';g.fillRect(20,H-16,W-40,4);g.fillStyle='#ff3b30';g.fillRect(20,H-16,(W-40)*(n%56)/56,4);g.fillStyle='#fff';g.font='bold 20px Arial';g.fillText('0:'+String(n%56).padStart(2,'0'),20,H-26);
   if(note){g.fillStyle='rgba(6,8,10,.55)';g.fillRect(0,0,W,H);g.fillStyle='#f3f4f2';g.beginPath();g.roundRect(28,60,W-56,170,24);g.fill();g.fillStyle='#10131a';g.font='bold 32px Arial';g.fillText('Ēriks',56,108);g.fillStyle='#5b6168';g.font='22px Arial';g.fillText('tagad',W-120,106);g.fillStyle='#10131a';g.font='34px Arial';g.fillText('Atbrauc uz lidlauku.',56,156);g.fillText('Būsim divatā.',56,200)}});
  D8.material.color.setScalar(1.9);P8=phoneWith(phone,D8,'E91');P8.scale.setScalar(1.2);stage.set.add(P8);
 },
 act(t,stage){
  D8.redraw(t<8.3?frameOf('window',t<4.75?.2:mix(.2,5.5,clamp((t-4.75)/1.8))):t<13.75?frameOf('window',3.4+Math.max(0,t-8.3)*.95):frameOf('window',6),t>13.95);
  if(t<12.35)stage.hold('eduards','Right',P8,.10,.04);else{stage.hold('me','Right',P8,.11,.055)}
  const e=t<4.75||t>=6.55&&t<8.3||t>=9.65&&t<13.75?stage.eyesOf('eduards',t):filmeja.view(t).eye;P8.lookAt(V(...e).applyMatrix4(stage.set.matrixWorld));if(t>=12.35&&t<13.75)P8.visible=t<12.9;
 }
});
export const first=[rits,samaksa,septita,veltas,vizite,filmeja];
