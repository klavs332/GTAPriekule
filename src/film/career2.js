// The acted scenes from the chief to the rule of Klāvs. How such a scene is written is told in stage.js.
import {staged,clamp,mix,rise,during,T} from './stage.js';
import {LOTS,listOn} from './career1.js';
import {cover,chalkStick,keys,own,screen,frameOf,phoneWith} from './props-career.js';
import {crate,lighter,phone} from './props.js';
import {enamel} from '../car.js';
import {routes} from '../routes.js';
const V=(x,y,z)=>new T.Vector3(x,y,z),spin=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
/** Where a race starts or ends, looking the way it goes. */
export const startOf=id=>{const r=routes[id],[a,b]=[r.track[r.first],r.track[r.first+3]];return {x:a[0],z:a[1],dir:Math.atan2(b[0]-a[0],a[1]-b[1])}},endOf=id=>{const r=routes[id],[a,b]=[r.track[r.last],r.track[r.last+3]];return {x:a[0],z:a[1],dir:Math.atan2(b[0]-a[0],a[1]-b[1])}};
export const HANGAR={x:-621.3,z:954.3,dir:-2.431};

// ---------------------------------------------------------------------------------------------------------
let k9,P9;const RING=[21.95,22.3],CLS9=[1.9,-4.1,1.35];
/** Over the bonnet where the keys fall, and the roof that he knocks on with his ring. */
const DROP9=[1.56,1.17,-1.62],ROOF9=(t,stage)=>stage.inCar('cls',.60,1.40,.12);
export const prieksnieks=staged({
 id:'prieksnieks',length:30.6,title:'Priekšnieks',place:HANGAR,hour:18.6,clouds:3,lift:.34,star:['tomass'],
 veil:[[-1,0,0,.35],[30.15,30.55,99,100]],
 stamp:{from:24.35,to:25.15,name:'TOMASS',trade:'BARONS',deed:'#1',number:'0001',firm:'MELNAIS SARAKSTS',lines:[['Getzs grāvī','samaksāts'],['Video “Pilns pie stūres”','samaksāts'],['Uzvalka tīrīšana','18,00']],seed:23},
 lines:[[3.0,'eriks','Nu, ko tu tā skaties? Abi dabūjām pa dirsu. Atdod čalim universāli.','s09a'],[10.5,'gatis','Šef, es tūlīt būšu. Kā gāja?','s09b'],[14.15,'tomass','Es tev, bļāviens, par ko maksāju? Tu teici, ka pēc tā grāvja viņš vairs nebrauks.','s09c'],[25.4,'tomass','Universāli vari paturēt. Līdz šitam tev vēl jātiek.','s09d']],
 cues:[[.15,'piebrauc',.9,'touring'],[1.5,'pagrieziens',.6,'touring'],[2.2,'durvis',.8],[2.6,'durvis',.7],[9.55,'klikskis',.8],[9.6,'nolikt',.8],[19.2,'piebrauc',.9,'cls'],[21.2,'durvis',.8,'cls'],...RING.map(t=>[t,'gredzens',1]),[22.9,'cirtiens',.35]],
 shots:[
  {t:0,eye:[-3.4,1.15,4.6],at:[-.4,.8,-1.0],fov:44,to:{at:[.3,.85,-1.2]}},
  {t:2.85,eye:[.10,1.62,.75],at:'eriks',fov:33,hand:1.2,open:.7,to:{fov:30}},
  {t:6.6,eye:[.30,1.62,.95],at:'tomass',fov:28,hand:1.1,open:.8},
  {t:7.7,eye:[.10,1.62,.75],at:'eriks',fov:29,hand:1.2,open:.7},
  {t:9.2,eye:[2.45,1.42,-.45],at:[1.68,.97,-1.6],fov:38,hand:1.2},
  {t:10.35,eye:[.30,1.62,.95],at:'tomass',fov:27,hand:1.1,open:.8,to:{fov:25}},
  {t:16.2,eye:[-1.05,1.60,.45],at:'eriks',fov:27,hand:1.1,open:.8},
  {t:17.7,eye:[.30,1.62,.95],at:'tomass',fov:24,hand:1.3,open:.8},
  {t:19.25,eye:[-2.6,.85,2.2],at:t=>[-3.4+4.9*rise(t,19.6,21.2),.75,-4.3],fov:38},
  {t:21.6,eye:[3.05,1.80,-2.45],at:[1.62,1.52,-3.35],fov:34,hand:1.1},
  {t:22.75,eye:[6.9,.72,-3.3],at:[4.45,.60,-4.35],fov:26,hand:.8,focus:.8,to:{focus:2.1},ease:'out',over:.5},
  {t:23.75,eye:[.35,1.60,-1.5],at:'tomass',fov:27,hand:1,open:.8},
  {t:25.15,eye:[.35,1.60,-1.5],at:'tomass',fov:25,hand:1,open:.8,to:{fov:22}},
  {t:29.75,eye:[.35,1.60,-1.5],at:[1.3,1.35,-3.6],fov:32}],
 cast:{
  eriks:{show:[[2.6,19.25],[19.25,99]],walk:[[0,-1.05,-1.05,.55],[2.6,-1.05,-1.05,.55],[9,-1.05,-1.05,.55],[16,-1.05,-1.05,.9],[30.6,-1.05,-1.05,1.2]],
   hands:{right:[[0,'hang'],[3.4,'palms'],[5.4,'give',[-.35,1.18,-.35]],[9.6,'hang'],[17.1,'pocket']],left:[[0,'hips'],[4.4,'palms'],[6.4,'hips'],[16.8,'hang']]},
   gaze:[[0,'lens'],[4.1,'tomass'],[5.2,'lens'],[7.1,'tomass'],[8.4,'lens'],[10.4,'tomass'],[19.3,()=>[1.5,1,-4]],[23,'tomass']],face:[[0,{smile:1,squint:.5}],[8,{smile:.9,browUp:.3}],[14.9,{smile:.55}],[16.8,{smile:0,browInner:.4,press:.3}]],lean:[[0,.05,.05],[4,-.06,-.04],[6,.08,0],[16,.02,0],[31,0,0]]},
  tomass:{walk:[[0,1.25,-1.10,-.3],[7.8,1.25,-1.10,-.3],[9.2,1.34,-1.16,2.5,'cut'],[10.3,1.34,-1.16,2.5],[10.35,1.25,-1.10,-.3,'cut'],[18.9,1.25,-1.10,-.3],[19.25,1.0,-1.6,2.8,'cut'],[21.0,1.45,-2.85,2.6],[21.6,1.50,-3.12,2.75],[22.4,1.50,-3.12,2.75],[23.75,1.25,-2.80,-.5],[31,1.25,-2.80,-.5]],show:[[2.6,99]],hits:RING,
   hands:{right:[[0,'pocket'],[8.5,'reach',DROP9,.7],[9.75,'hang'],[13.9,'fists'],[14.6,'point',[.2,1.45,.6]],[16.1,'talk'],[18.8,'hang'],[21.3,'knock',ROOF9,.4],[22.65,'hang'],[26.0,'point',[4,1.0,-4]],[27.6,'hips']],left:[[0,'pocket'],[10.0,'phone'],[13.7,'phone'],[18.7,'pocket']]},
   gaze:[[0,'eriks'],[6.4,'eriks'],[7.4,'lens'],[8.9,[1.6,.95,-1.5]],[10.2,[1.2,1.2,-.75]],[14.0,[1.2,1.25,-.75]],[16.3,'lens'],[17.6,'eriks'],[18.6,'lens'],[19.3,[1.5,1,-4]],[21.4,ROOF9],[23.35,'lens'],[26.1,()=>[3,1,-4]],[27.2,'lens']],
   face:[[0,{browDown:.6,press:.5}],[10.3,{browDown:.4,sneer:.2}],[14.1,{browDown:1,sneer:.5}],[19,{browDown:.5}],[23.4,{smile:.45,squint:.5,browUp:.2}],[28.8,{smile:.65,squint:.55}]],lean:[[0,.02,0],[8.6,.02,0],[9.4,.18,0],[10,.04,0],[14,.10,0],[17,.14,0],[19,.03,0],[22,.10,0],[23.4,.02,0],[27,.05,0],[31,.05,0]]}},
 touches:[['tomass','Right',9.25,9.5,DROP9],...RING.map(t=>['tomass','Right',t-.02,t+.02,ROOF9,.08])],
 cars:{touring:{kind:'e46t',color:'#0b0c0e',plate:'TOMASS',path:[[0,-14,-1.9,-1.62],[.7,-6.5,-2.2,-1.60],[1.9,.55,-2.3,-1.5],[2.3,.70,-2.3,-1.5]],show:[[0,19.25]]},
  e91:{kind:'e91',color:'#7c858c',plate:'ĒRIKS',path:[[0,-22,-2.2,-1.6],[1.2,-11,-2.3,-1.58],[2.5,-5.4,-2.4,-1.5]]},
  cls:{kind:'cls500',plate:'BARONS',path:[[0,-34,-4.3,-1.57],[19.2,-20,-4.35,-1.57],[20.3,-4.5,-4.35,-1.57],[21.3,1.95,-4.35,-1.57]],show:[[19.2,99]]}},
 mine:[[0,-.55,3.35,.05]],
 props(stage){k9=keys();P9=phone('',{lying:false});stage.set.add(k9,P9)},
 act(t,stage){
  const f=clamp((t-9.42)/.16);if(t<9.42){stage.hold('tomass','Right',k9,'pinch',null,null,true);k9.visible=t>8.6}else{k9.position.set(DROP9[0],mix(1.09,.985,f*f),DROP9[2]);k9.rotation.set(-1.45,.0,.6);k9.visible=t<10.35}
  if(t>10&&t<19)stage.hold('tomass','Left',P9,'phone',null,[0,.07,0]);else P9.visible=false;
 }
});

// ---------------------------------------------------------------------------------------------------------
// The third place: the car under the cloth, before the second race with Gatis.
let H10;const GO=[1.75,.6,Math.PI];
/** Where the cloth is that he pulls off, by its corner over the bonnet. */
const pulled=t=>clamp((t-2.98)/.95),hem=(u,v)=>(t,stage)=>{const [x,y,z]=H10.place(pulled(Math.min(t,3.2)),u,v),g=stage.cars.golf.group.position;return [g.x+x,g.y+y+.01,g.z+z]};
export const parklajs=staged({
 id:'tresa-vieta',length:8.6,title:'Tagad ar Golfu',place:startOf('gatis'),clouds:3,lift:.08,star:['gatis'],
 veil:[[-1,0,0,.3],[8.2,8.56,99,100]],
 lines:[[.35,'puika','Getza Gatis!','s10e'],[4.05,'gatis','Nu, pasmejieties vēl. Tagad ar Golfu.','s10a']],where:{puika:-50},
 cues:[[0,'pulis1',.5],[1.5,'pulis2',.8],[3.05,'drebes',1],[3.3,'plauka',.5],[6.2,'starteris',.7]],
 shots:[
  {t:0,eye:[1.15,1.80,-3.5],at:[-1.2,1.30,3.4],fov:34,to:{fov:31}},
  {t:1.55,eye:[-.6,1.55,-3.7],at:'gatis',fov:32,hand:1.1,open:.7,to:{fov:28}},
  {t:2.85,eye:[3.9,1.45,-4.9],at:[1.15,.95,-1.2],fov:44},
  {t:4.0,eye:[-.35,1.60,-4.2],at:'gatis',fov:31,hand:1.1,open:.7,to:{fov:28}},
  {t:6.0,eye:[2.7,.36,3.9],at:[1.9,.34,2.6],fov:36,hand:.8,ease:'soft',to:{eye:[.95,.62,4.0],at:[1.72,.66,2.7]}}],
 cast:{gatis:{walk:[[0,.45,-1.95,.35],[1.54,.45,-1.95,.35],[1.55,.45,-1.95,1.9,'cut'],[2.2,.40,-2.0,2.9],[2.84,.40,-2.0,2.75],[2.85,.90,-1.92,.30,'cut'],[3.3,.90,-1.94,.30],[3.9,.34,-2.2,.95],[4.0,.15,-2.25,3.1,'cut'],[9,.15,-2.25,3.1]],
  hands:{right:[[0,'fists'],[2.85,'reach',hem(-.36,-.40)],[3.2,'hang',null,.5],[4.9,'hips']],left:[[0,'fists'],[2.85,'reach',hem(-.26,-.45)],[3.2,'hang',null,.5],[4.0,'hips']]},
  gaze:[[0,[-2,1.4,3]],[1.55,[2.4,1.3,-2.6]],[2.1,'lens'],[2.85,[1.3,.8,-1.2]],[4.0,'lens'],[4.6,[-2.6,1.4,3.5]],[5.2,'lens']],face:[[0,{browDown:.9,press:.6}],[4.0,{browDown:.7,sneer:.35}],[5.5,{smile:.35,browDown:.5}]],lean:[[0,.05,0],[2.84,.05,0],[2.85,.38,0,'cut'],[3.05,.34,0],[3.5,.05,0],[9,.04,0]]}},
 touches:[['gatis','Right',2.9,3.2,hem(-.36,-.40),.09],['gatis','Left',2.9,3.2,hem(-.26,-.45),.09]],
 cars:{golf:{kind:'golf',color:'#0f1012',plate:'GATIS',path:[[0,GO[0],GO[1],0]]}},mine:[[0,-1.75,.6,0]],
 fans:[[-3.3,3.6,2.9,0],[-2.5,4.0,3.0,2],[-1.6,4.3,3.1,5],[-.6,4.1,3.2,3],[.3,4.7,3.25,6],[3.6,3.4,3.5,1],[4.2,2.2,3.9,4]],
 props(stage){H10=cover([1.80,1.50,4.15]);stage.set.add(H10.group)},
 act(t,stage){const g=stage.cars.golf.group;H10.group.position.copy(g.position);H10.group.rotation.y=0;H10.pull(pulled(t));
  // The laughing stops when he looks at them.
  const laugh=during(t,1.2,1.4,2.3,2.5);stage.crowd.forEach(({g,seed},i)=>{g.position.y=stage.floor(stage.crowd[i].x,stage.crowd[i].z)+.03*laugh*Math.abs(Math.sin(t*11+seed));g.rotation.x-=.05*laugh})}
});
let X10,L10,K10,S10;const TB=[.15,-1.85];
/** A place on or over the top of that table. */
const on10=(x,y,z)=>(t,stage)=>[x,stage.floor(...TB)+.925+y,z],back10=t=>1-(1-clamp((t-8.40)/.24))**2,SPARK=t=>[-.06,mix(-1.84,-1.73,back10(t))],spark10=(t,stage)=>on10(SPARK(t)[0],.03,SPARK(t)[1])(t,stage),LEAN10=[on10(-.10,.004,-2.15),on10(.56,.004,-2.15)],KEY10=on10(TB[0]+.05,.285,TB[1]+.0);
export const godigi=staged({
 id:'tresa-vieta-pec',length:22.2,title:'Es sačakarēju tavu Getzu',place:LOTS.turbo,hour:18.9,clouds:2,lift:.14,
 veil:[[-1,0,0,.45],[21.7,22.15,99,100]],
 lines:[[1.7,'gatis','Es sačakarēju tavu Getzu. Tomass lika, bet rokas tur bāzu es.','s10b'],[8.9,'gatis','Zini, kas ir pats stulbākais? Tu mani toreiz ar to sūda Getzu godīgi paņēmi. Es to nevarēju norīt.','s10c'],[19.3,'gatis','Par to vienu prasi Tomasam.','s10d']],
 cues:[[.3,'pudele',.35],[7.45,'skiltavas',.35],[7.5,'nolikt',.6],[8.45,'nolikt',.35],[17.35,'klikskis',.6],[17.9,'roka',.5],[18.3,'pudele',.8]],
 shots:[
  {t:0,eye:[-1.05,1.50,.10],at:[TB[0]+.05,1.18,TB[1]-.1],fov:42,to:{eye:[-.75,1.50,-.20],fov:39}},
  {t:1.75,eye:[-.15,1.62,-.55],at:'gatis',fov:34,open:.7,hand:1,to:{fov:28}},
  {t:7.0,eye:[-.08,1.52,-1.45],at:[TB[0]-.05,1.0,TB[1]-.08],fov:60,hand:1.2},
  {t:8.85,eye:[-.15,1.62,-.55],at:'gatis',fov:28,open:.8,hand:1,to:{fov:22}},
  {t:17.0,eye:[-.08,1.52,-1.45],at:[TB[0]-.05,1.0,TB[1]-.08],fov:60,hand:1.2},
  {t:18.45,eye:[.44,1.86,-1.55],at:[TB[0]+.19,1.04,TB[1]+.04],fov:34,hand:1,to:{fov:27}},
  {t:19.35,eye:[-.15,1.62,-.55],at:'gatis',fov:27,open:.8,hand:1},
  {t:20.95,eye:[.44,1.86,-1.55],at:[TB[0]+.20,1.04,TB[1]+.05],fov:25,hand:1,to:{fov:20}}],
 cast:{gatis:{walk:[[0,.30,-2.55,-.15],[23,.30,-2.55,-.15]],
  hands:{right:[[0,'lean',LEAN10[0]],[4.95,'palms'],[6.6,'lean',LEAN10[0]],[7.95,'reach',on10(-.06,.03,-1.86),.38],[8.38,'reach',on10(-.06,.03,-1.78),.1],[8.66,'lean',LEAN10[0],.5],[12.0,'talk'],[15.8,'lean',LEAN10[0],.6]],left:[[0,'lean',LEAN10[1]],[3.6,'talk'],[6.5,'lean',LEAN10[1]]]},
  gaze:[[0,[.15,.95,-1.8]],[2.3,'lens'],[4.2,[.2,.95,-1.8]],[5.2,'lens'],[7.0,[.1,.95,-1.7]],[9.3,'lens'],[11.4,[1.8,1.0,-.6]],[13.0,'lens'],[15.6,[.15,.95,-1.8]],[19.4,[.15,1,-1.85]],[20.2,'lens']],
  face:[[0,{browInner:.4,press:.4}],[5,{browInner:.6}],[9,{browDown:.2,smile:.12}],[13,{browInner:.7,press:.2}],[16.6,{press:.5,browInner:.5}],[19.4,{browDown:.4,press:.2}]],lean:[[0,.34,0],[5,.24,0],[6.6,.34,0],[7.7,.34,0],[8.25,.80,0],[8.62,.74,0],[8.85,.34,0,'cut'],[23,.34,0]]}},
 cars:{s4:{kind:'s4',plate:'GATIS',path:[[0,3.4,-.6,.5]]}},
 touches:[['gatis','Right',0,4.9,LEAN10[0],.08],['gatis','Left',0,3.5,LEAN10[1],.08],['gatis','Left',7,21,LEAN10[1],.08],['gatis','Right',8.33,8.42,spark10,.08],['gatis','Right',16.5,21,LEAN10[0],.08],['eduards','Right',7.34,7.5,on10(-.06,.03,-1.82),.07],['eduards','Right',17.36,17.5,KEY10],['eduards','Right',17.9,18.05,on10(-.06,.03,-1.72)]],
 me:{show:[[7.0,8.85],[17.0,18.45]],right:[[0,'hang'],[7.02,'reach',on10(-.06,.03,-1.82),.3],[7.75,'hang',null,.4],[16.9,'hang'],[17.05,'reach',KEY10,.3],[17.62,'reach',on10(-.06,.03,-1.72),.26],[18.1,'hang',null,.35]]},
 props(stage){X10=crate(19);L10=lighter().group;L10.scale.setScalar(1.15);K10=keys();S10=new T.Group();const steel=enamel(0x3b3f42,30,0x333333),top=new T.Mesh(new T.BoxGeometry(1.25,.05,.75),steel);top.position.y=.90;S10.add(top);for(const [x,z] of [[-.55,-.3],[.55,-.3],[-.55,.3],[.55,.3]]){const o=new T.Mesh(new T.BoxGeometry(.05,.9,.05),steel);o.position.set(x,.45,z);S10.add(o)}S10.position.set(TB[0]+.08,stage.floor(...TB),TB[1]);stage.set.add(X10,L10,K10,own(S10))},
 act(t,stage){
  const y=stage.floor(...TB)+.925,lift=rise(t,17.95,18.4);X10.position.set(TB[0]+.10+0*lift,y+.12+.05*lift,TB[1]-.10);X10.rotation.y=-.35;X10.visible=true;
  if(t>17.42&&t<18.45)stage.hold('me','Right',K10,'pinch',null,null,true);else{K10.position.set(TB[0]+.05,y+.262,TB[1]+.02);K10.rotation.set(-Math.PI/2,0,.5);K10.visible=t<18.4}
  const back=back10(t);if(t<7.42)stage.hold('me','Right',L10);else if(t<17.88){L10.position.set(SPARK(t)[0],y+.012,SPARK(t)[1]);L10.rotation.set(-Math.PI/2,0,.4+.5*back);L10.visible=t>7}else stage.hold('me','Right',L10);
 }
});

// ---------------------------------------------------------------------------------------------------------
// Nobody leaves the garages that easily.
/** The sill of the open window, and the way of his finger over the bonnet of the player. */
const SILL11=[.88,.98,-1.36],TRAIL11=t=>[-.42+.42*rise(t,2.9,4.6),.82,.09];
export const parGati=staged({
 id:'par-gati',length:27.0,title:'Par Gati',place:LOTS.garages,clouds:7,lift:.26,
 veil:[[-1,0,0,.4],[26.5,26.95,99,100]],
 lines:[[2.1,'tomass','Tu manam čalim atņēmi Audi. Vēl pietrūka, ka tu to visu nofilmē.','s11a'],[8.25,'gatis','Tomas, es pats papisu. Braucam.','s11b'],[12.0,'tomass','Aizveries.','s11c'],[14.75,'tomass','Par Gati es tev atņemšu mašīnu. To, ar kuru tu man nostāsies blakus. Un šoreiz tu pats iedosi atslēgas.','s11d']],
 cues:[[.4,'starteris',.35],[3.3,'drebes',.5],[12.0,'plauka',.7],[14.3,'gredzens',.8],[24.6,'durvis',.8,'cls'],[24.9,'aizbrauc',.9,'cls'],[25.6,'pudele',.9]],
 mine:[[0,0,-1.75,Math.PI]],head:[-.36,1.12,.15],
 shots:[
  {t:0,seat:true,left:.05,down:.10,fov:52,focus:5,to:{left:-.02}},
  {t:2.0,eye:[1.75,.86,1.75],at:[-.15,1.0,.55],fov:48,to:{eye:[1.6,.84,1.65]}},
  {t:4.6,eye:[-.4,1.42,-.05],at:'tomass',fov:29,open:.7,to:{fov:26}},
  {t:8.05,eye:[.18,1.16,2.35],at:'gatis',fov:31,hand:1.1,open:.7,to:{fov:26}},
  {t:11.75,eye:[1.05,1.50,3.0],at:'tomass',fov:28,open:.7},
  {t:13.35,seat:true,left:1.36,down:-.03,x:.06,fov:48,focus:.95,open:.7,hand:1.3,to:{fov:42}},
  {t:23.65,seat:true,left:.15,down:.08,fov:50,focus:5,hand:1.2,to:{left:-.25}}],
 cast:{tomass:{walk:[[0,-1.05,1.25,3.0],[1.6,-1.05,1.10,3.0],[2.9,-.40,.69,2.9],[4.4,-.40,.69,2.9],[5.4,.05,1.45,3.05],[7.7,.05,1.45,3.05],[8.6,.05,1.45,.45],[13.0,.05,1.45,.45],[13.35,1.56,-1.62,-1.62,'cut'],[23.4,1.56,-1.62,-1.62],[23.65,.8,1.6,.5,'cut'],[24.6,.55,2.7,.2],[30,.55,2.7,.2]],show:[[0,24.55]],
   hands:{right:[[0,'pocket'],[2.6,'trail',TRAIL11,.4],[4.7,'hips'],[11.8,'point',[.4,1.1,4],.25],[13.0,'hang'],[13.35,'hang'],[16.6,'point',[.4,1.15,-1.75]],[18.4,'hang'],[20.2,'give',[1.0,1.16,-1.70]],[23,'hang']],left:[[0,'pocket'],[5.2,'talk'],[7.8,'pocket'],[13.35,'edge',SILL11],[23.65,'hang']]},
   gaze:[[0,'me'],[2.6,TRAIL11],[4.7,'lens'],[8.2,'gatis'],[12.9,'lens'],[13.35,'me'],[18.2,[.3,.9,-2.6]],[19.4,'me'],[23.65,[.4,1,4.6]]],face:[[0,{browDown:.4,press:.4}],[4.6,{browDown:.6,sneer:.25}],[11.7,{browDown:1,sneer:.5}],[13.35,{browDown:.4,squint:.5,smile:.15}],[19.8,{smile:.4,squint:.55}],[22.8,{smile:.55,squint:.6}]],
   lean:[[0,.05,0],[2.2,.05,0],[3.0,.76,0],[4.4,.78,0],[5.2,.06,0],[13.0,.06,0],[13.35,.40,0,'cut'],[16,.52,.02],[23.4,.50,0],[23.65,.05,0,'cut'],[30,.05,0]],high:[[0,0],[13.0,0],[13.35,-.08,'cut'],[23.6,-.08],[23.65,0,'cut'],[30,0]]},
  gatis:{walk:[[0,.17,4.06,-1.5708],[24.9,.17,4.06,-1.5708],[25.3,-.33,4.06,-1.5708],[27,-15.93,4.06,-1.5708]],sit:{y:.52,out:.62,feet:.05,floor:.24},hands:{left:[[0,'lap']],right:[[0,'lap']]},gaze:[[0,[-6,1.1,4.1]],[8.5,[-4,.9,3.6]],[9.6,'tomass'],[11.0,[-5,1.0,4.1]],[12.4,[-3,.6,4.0]],[24.4,[-60,1.2,4.1]]],face:[[0,{press:.5,browInner:.3}],[8.2,{browInner:.6}],[12.4,{press:.7,browInner:.6}]]}},
 touches:[['tomass','Right',3.1,4.55,TRAIL11,.10],['tomass','Left',13.5,23.5,SILL11]],
 cars:{cls:{kind:'cls500',plate:'BARONS',path:[[0,.35,4.45,1.5708],[24.9,.35,4.45,1.5708],[25.3,-.15,4.45,1.5708],[27,-15.75,4.45,1.5708]]}}
});

// ---------------------------------------------------------------------------------------------------------
let D12,P12,B12,C12;
/** The phone he holds out, how far its video is, and the knob on the bar under it as the finger finds it. */
const SHOW12=[3.10,1.34,-1.24],slid12=t=>t<3.35?.9:.9*(1-rise(t,3.9,5.1)),knob12=t=>{const x=(slid12(t)-.5)*.182;return [SHOW12[0]+.956*x-.004,SHOW12[1]-.030,SHOW12[2]+.29*x+.022]};
export const noteikums=staged({
 id:'klava-noteikums',length:14.4,title:'Klāva noteikums',place:LOTS.garages,clouds:4,lift:.30,
 veil:[[-1,0,0,.35],[13.95,14.35,99,100]],
 lines:[[1.2,'klavs','Gribi, lai visi redz?','s12a'],[6.35,'klavs','Sapratu. Pirms starta. Lai viņš pats arī redz.','s12b']],
 cues:[[.3,'klikskis',.4],[3.9,'drebes',.3],[5.3,'klikskis',.4],[10.9,'nolikt',.4],[11.4,'nolikt',.3],[12.4,'klikskis',.5]],
 shots:[
  {t:0,eye:[2.35,1.50,.20],at:[3.3,1.15,-1.4],fov:40,to:{fov:36}},
  {t:1.15,eye:[2.75,1.62,-.35],at:'klavs',fov:31,open:.7,hand:1.1,to:{fov:28}},
  {t:3.35,eye:[2.96,1.57,-.785],at:[3.12,1.27,-1.22],fov:40,hand:1.2},
  {t:5.65,eye:[2.75,1.62,-.35],at:'klavs',fov:29,open:.8,hand:1.1,to:{fov:25}},
  {t:10.55,eye:[-.30,1.64,-3.47],at:[-.10,1.24,-3.9],fov:64,hand:1.2,to:{at:[-.08,1.30,-3.9],fov:48},wait:1.0}],
 cast:{klavs:{walk:[[0,3.35,-1.62,-.55],[15,3.35,-1.62,-.55]],show:[[0,10.55]],hands:{right:[[0,'phone'],[2.7,'show',SHOW12],[5.7,'phone'],[8.2,'point',[-4,1.4,3]],[9.8,'phone']],left:[[0,'pocket'],[5.7,'hips']]},gaze:[[0,[3.1,1.2,-1.2]],[1.2,'lens'],[3.2,[3.1,1.3,-1.2]],[5.0,'lens'],[8.3,[-4,1.4,3]],[9.4,'lens']],face:[[0,{squint:.4}],[1.2,{browUp:.5,squint:.3}],[5.7,{smile:.2}],[6.9,{smile:.45,squint:.5}]],lean:[[0,-.03,.04],[6,.04,0],[15,.05,0]]}},
 cars:{e46:{kind:'bmw',color:'#7d1420',plate:'KLĀVS',path:[[0,4.3,-2.0,.35]]}},
 touches:[['klavs','Right',3.4,5.6,SHOW12],['eduards','Right',3.75,5.4,knob12],['eduards','Right',10.7,12.3,t=>chalkAt(t),.09]],
 me:{show:[[3.35,5.65],[10.55,99]],right:[[0,'hang'],[3.36,'press',knob12,.3],[10.5,'write',t=>chalkAt(t),.01],[12.4,'hang',null,.5]]},
 async props(stage){
  D12=await screen(640,320,(g,W,H,frame,n,k)=>{frame(n);g.fillStyle='#000a';g.fillRect(0,H-54,W,54);g.fillStyle='#fff7';g.fillRect(22,H-22,W-44,6);g.fillStyle='#ff3b30';g.fillRect(22,H-22,(W-44)*k,6);g.beginPath();g.arc(22+(W-44)*k,H-19,13,0,7);g.fill();g.fillStyle='#fff';g.font='bold 22px Arial';g.fillText('0:'+String(Math.round(k*49)).padStart(2,'0')+' / 0:49',22,H-32);g.textAlign='right';g.fillText('publicēts: 0:04',W-22,H-32);g.textAlign='left'});
  P12=phoneWith(phone,D12,'E91');P12.scale.setScalar(1.25);B12=listOn(stage);C12=chalkStick();stage.set.add(P12,C12);
 },
 act(t,stage){
  const k=slid12(t);D12.redraw(frameOf('window',6.8*k),+k.toFixed(2));
  if(t<10.55){stage.hold('klavs','Right',P12,'phone')}else P12.visible=false;
  B12.group.visible=true;B12.show(1,2,rise(t,10.85,11.8),t>=10.55?2:1);if(t>=10.55)stage.hold('me','Right',C12,'pinch',spin(.26,0,0),[0,.012,.003]);else C12.visible=false;
 }
});
function chalkAt(t){const k=rise(t,10.85,11.8),p=B12?B12.point(.18+.36*k,(148+69-7*k)/760,.006):V(0,1.2,-3.9);return p.toArray()}
export const second=[prieksnieks,parklajs,godigi,parGati,noteikums];
