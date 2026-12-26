// The last scenes: the film on the wall of the hangar, the crash of the chief, and what stands at the workshop afterwards.
import {staged,clamp,mix,rise,during,drift,T} from './stage.js';
import {LOTS} from './career1.js';
import {HANGAR,endOf} from './career2.js';
import {beam,screen,frameOf,fire,picture,own} from './props-career.js';
import {bottle,crate,lighter} from './props.js';
import {enamel} from '../car.js';
const V=(x,y,z)=>new T.Vector3(x,y,z),PI=Math.PI;

/** Takes the glass out of the driver's door. The car keeps glass of its own afterwards. */
function windowDown(auto,sill){
 auto.group.updateWorldMatrix(true,true);const home=new T.Matrix4().copy(auto.group.matrixWorld).invert(),m=new T.Matrix4(),p=[0,1,2].map(()=>new T.Vector3());
 auto.group.traverse(o=>{if(!o.isMesh||!o.material.transparent||!o.geometry.index)return;m.multiplyMatrices(home,o.matrixWorld);const g=o.geometry=o.geometry.clone(),i=g.index,q=g.attributes.position,keep=[];
  for(let k=0;k<i.count;k+=3){const n=[i.getX(k),i.getX(k+1),i.getX(k+2)];n.forEach((v,j)=>p[j].fromBufferAttribute(q,v).applyMatrix4(m));const x=(p[0].x+p[1].x+p[2].x)/3,y=(p[0].y+p[1].y+p[2].y)/3,z=(p[0].z+p[1].z+p[2].z)/3;if(!(x<-.42&&y>sill-.05&&z>-.75&&z<.35))keep.push(...n)}
  g.setIndex(keep)});
}
// ---------------------------------------------------------------------------------------------------------
// Everybody sees the whole recording. Sunset, two cars, a projector on the wall.
let D13,W13,B13,X13,G13,L13,ring13;const ME=[-1.62,0],HE=[1.62,0],WALL=-8.52,SLOT=[.36,.70,-.02],BEER13=(t,stage)=>stage.inCar('cls',-1.30,.96,-.27),DOOR13=(t,stage)=>stage.inCar('cls',-.79,.985,-.06);
export const skatas=staged({
 id:'visa-priekule',length:27.2,title:'Visa Priekule skatās',place:HANGAR,hour:20.35,clouds:2,lift:.5,
 veil:[[-1,0,0,.6],[26.8,27.15,99,100]],
 lines:[[1.7,'video','Alu tu nedabūsi.','alu'],[4.0,'video','Un tavā vietā es pieskatītu savu mašīnu.','masinu'],[11.3,'gatis','Šoreiz rādi līdz galam.','s13a'],[14.6,'tomass','Nu re. Viss alus tev atpakaļ. Varam beigt šito cirku?','s13b'],[23.0,'tomass','Labi, bļāviens. Uz atslēgām!','s13c']],
 where:{video:0,gatis:-30,tomass:45,dash:0},
 cues:[[0,'pulis1',.45],[1.2,'klikskis',.4],[7.6,'klikskis',.4],[9.7,'pulis2',.9],[14.1,'pudele',.7],[19.6,'pudele',.9],[20.1,'pulis1',.4],[21.0,'drebes',.35],[21.9,'drebes',.35]],
 mine:[[0,...ME,0]],head:[.2,1.1,.0],pedal:t=>.85*during(t,21.0,21.1,21.4,21.6)+.95*during(t,21.9,22.0,22.6,22.9)+.9*during(t,25.6,25.7,27.1,27.3),
 shots:[
  {t:0,eye:[0,.72,5.6],at:[0,1.7,-6],fov:44,to:{eye:[0,.95,3.6]}},
  {t:3.7,eye:[.0,1.75,-1.8],at:[0,2.55,WALL],fov:40,to:{fov:35}},
  {t:7.4,eye:[-.2,1.75,-2.4],at:[0,2.55,WALL],fov:38,to:{at:[-1.0,2.3,WALL],fov:20},wait:.7,over:1.1},
  {t:9.7,eye:[-4.9,1.60,-5.4],at:[-6.6,1.45,-2.0],fov:42,to:{fov:38}},
  {t:11.1,eye:[2.75,1.60,-4.9],at:'gatis',fov:30,open:.7,hand:1.1,lift:1.1,to:{fov:27}},
  {t:13.95,seat:true,left:-1.40,down:.05,x:.10,fov:22,focus:2.6,open:.6,hand:.7,to:{fov:18}},
  {t:19.25,seat:true,left:-1.05,down:.62,x:.05,fov:44,focus:.8,hand:1.1,to:{fov:38}},
  {t:20.7,seat:true,left:-1.40,down:.05,x:.10,fov:21,focus:2.6,open:.6,hand:.7,to:{fov:17}},
  {t:25.95,eye:[0,.62,-5.8],at:[0,.95,1.2],fov:46,hand:1.6,to:{eye:[0,.55,-5.4]}}],
 cast:{
  tomass:{walk:[[0,HE[0]-.36,HE[1]-.17,PI]],sit:{y:.56,out:.62,feet:.05,floor:.24,wheel:['cls',[-.41,.91,-.36],.185]},hands:{left:[[0,'wheel'],[13.9,'reach',BEER13,.5],[19.25,'edge',DOOR13],[20.95,'wheel',null,.7]],right:[[0,'wheel'],[8.2,'chin'],[13.8,'wheel']]},
   gaze:[[0,[0,2.5,WALL]],[9.5,[-3,1.4,-3]],[10.4,[0,2.5,WALL]],[13.9,'me'],[20.4,[-1.2,.9,0]],[21.2,'me'],[24.6,[0,1.2,-8]]],face:[[0,{press:.3}],[8.2,{browDown:.5,press:.6}],[14.2,{smile:.4,browInner:.3}],[19,{smile:.15,browUp:.4}],[21.4,{browDown:.6,press:.3}],[23,{browDown:1,sneer:.4}]],lean:[[0,0,0],[13.2,0,0],[14.2,.10,.10],[18.8,.10,.10],[19.6,.02,0],[30,0,0]]},
  gatis:{walk:[[0,3.35,-6.9,2.5],[10.9,3.35,-6.9,2.5],[11.1,3.35,-6.9,-.25,'cut'],[30,3.35,-6.9,-.25]],hands:{right:[[0,'hang'],[11,'lean',[3.02,1.02,-6.45]]],left:[[0,'pocket']]},gaze:[[0,[0,2.5,WALL]],[11.1,[0,2.5,WALL]],[11.9,'lens'],[13.2,[1.6,1.1,0]]],face:[[0,{press:.4}],[11.1,{browDown:.35,press:.2}],[13.0,{smile:.3,squint:.4}]]}},
 touches:[['tomass','Left',1,9,(t,stage)=>stage.inCar('cls',-.58,.97,-.34),.08],['tomass','Left',14.5,19.2,BEER13],['tomass','Left',19.3,20.9,DOOR13]],
 cars:{cls:{kind:'cls500',plate:'BARONS',path:[[0,...HE,0]]}},
 fans:[[-5.6,-3.2,2.6,0],[-6.3,-2.6,2.5,2],[-7.0,-3.4,2.3,5],[-6.0,-1.5,2.6,3],[-7.3,-1.8,2.3,1],[-5.0,-2.0,2.7,6],[5.2,-3.0,-2.6,4],[6.0,-2.2,-2.5,2],[6.8,-3.2,-2.3,1],[5.7,-1.2,-2.6,5]],
 async props(stage){
  const S=await screen(960,480,(g,W,H,frame,mode,n,k)=>{
   if(mode==='window'){frame(n);return}
   // The yard as the camera of the Volvo saw it, and the ring.
   g.fillStyle='#69777d';g.fillRect(0,0,W,H);
   if(S.yard)g.drawImage(S.yard,0,0,W,H);
   g.fillStyle='#fff';g.font='bold 24px "Courier New",monospace';g.fillText('02.06.2026  18:43:5'+Math.min(9,Math.floor(k*3)+3)+'  KAMERA 1',30,44)});
  const yard=await import('./frames/pagalms.jpg');S.yard=await new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=yard.default});
  D13=S;D13.material.color.setScalar(2.1);W13=beam(6.4,3.2,D13);W13.position.set(0,2.55+0,WALL);stage.set.add(W13);
  const stand=new T.Group(),black=enamel(0x17191b,40,0x444444),box=new T.Mesh(new T.BoxGeometry(.36,.14,.28),black);box.position.y=1.02;stand.add(box);const eye=new T.Mesh(new T.CircleGeometry(.035,18),new T.MeshBasicMaterial({color:0xfff6dd}));eye.position.set(-.10,1.03,-.141);eye.rotation.y=PI;stand.add(eye);for(const s of [-1,1]){const o=new T.Mesh(new T.BoxGeometry(.03,.96,.03),black);o.position.set(s*.14,.48,0);stand.add(o)}stand.position.set(2.95,stage.floor(2.95,-6.35),-6.35);stage.set.add(own(stand));
  X13=crate(19);B13=bottle();stage.set.add(X13,B13.group);
  windowDown(stage.cars.cls,.93);
  // The window of the Mercedes, dark, goes up between them.
  G13=new T.Mesh(new T.PlaneGeometry(1.0,.42).rotateY(-PI/2),new T.MeshBasicMaterial({color:0x0b1216,transparent:true,opacity:.62,depthWrite:false,side:T.DoubleSide}));stage.set.add(G13);
 },
 act(t,stage){
  if(t<7.4)D13.redraw('window',t<3.9?frameOf('window',Math.max(0,t-1.4)):frameOf('window',2.6+(t-3.9)*1.0),0);else D13.redraw('yard',0,+Math.min(2,(t-7.4)).toFixed(1));
  // The crate stands beside him, one place in it is empty.
  const seat=stage.aboard(.36,.66,.05);X13.position.copy(seat);X13.rotation.y=PI/2+.05;X13.visible=t>=13.95&&t<25.95;
  const g=B13.group,slot=stage.aboard(.36,.66,.05).add(V(.105*Math.cos(.05)+.0,.0,-.152)),hand=t<19.25?null:1;
  if(!hand){stage.hold('tomass','Left',g);g.quaternion.identity();g.position.y-=.095;g.visible=t>=13.9}
  else{const k=rise(t,19.35,19.75),from=stage.aboard(.36,1.02,-.10);g.visible=t<25.95&&t>19.25;g.position.copy(from).lerp(slot,k);g.quaternion.identity()}
  const up=rise(t,20.85,22.9);G13.position.set(HE[0]-.80,.80+.36*up,.10);G13.visible=t>20.7&&t<25.95;
 }
});

// ---------------------------------------------------------------------------------------------------------
// After the finish. He cannot leave it at that.
const RIM14=['cls',[-.41,.91,-.36],.185],EDGE14=[[.40,.985,-63.00],[.40,.985,-62.44]],FLAME14=[.20,1.17,-62.84];
const END=endOf('barons'),WRECK=[3.0,-64.5],STOP=-43;let F14,G14,L14,X14,plate14,dust14,hot14;
export const karalis=staged({
 id:'priekules-karalis',length:33.0,title:'Priekules karalis',place:END,hour:19.6,clouds:3,lift:.18,
 veil:[[-1,0,0,.25],[29.9,30.6,99,100]],sign:{from:30.9,to:32.95,text:'PRIEKULES KARALIS'},
 lines:[],
 cues:[[0,'aizbrauc',.7],[3.3,'pagrieziens',.6],[5.3,'pagrieziens',1],[6.05,'cirtiens',1],[6.5,'stikls',1],[6.75,'cirtiens',.9],[7.3,'cirtiens',.8],[7.9,'stikls',.6],[9.6,'pile',.5],[10.6,'pile',.4],[11.6,'drebes',.6],[13.0,'tvaiks',.6],[14.9,'nolikt',.9],[16.4,'aizbrauc',.35],[18.6,'klikskis',.5],[22.3,'skiltavas',.7],[23.4,'skiltavas',.7],[24.5,'drebes',.5],[26.2,'aizbrauc',.8],[29.2,'pudele',.8]],
 where:{},pedal:t=>.7*during(t,0,.1,3.9,4.2)+.55*during(t,25.9,26.2,99,100),head:[-.36,1.12,.05],
 mine:[[0,-1.4,52,0],[4.6,-1.4,-30,0,'go'],[6.6,-1.5,-46,.05],[15.9,-1.5,-46,.05],[16.0,1.0,-51.5,.06,'cut'],[17.9,1.25,-62.8,.02],[25.8,1.25,-62.8,.02],[31,-1.2,-104,.02]],
 shots:[
  {t:0,eye:t=>[-1.4,1.55,41.5-17.83*t],at:t=>[-1.0,.8,50-17.83*t],fov:46,hand:1.5,to:{eye:t=>[-1.6,1.35,42.5-17.83*t]}},
  {t:2.7,eye:t=>[1.5,1.32,carZ(t)-1.55],at:t=>[1.18,1.10,carZ(t)+.35],fov:34,hand:2,open:.6},
  {t:4.45,eye:[7.6,1.1,-42],at:t=>{const [x,z]=chief(t);return [x,1.0,z]},fov:50,hand:2,to:{eye:[8.4,1.0,-49]}},
  {t:9.6,eye:[6.7,.72,-60.4],at:[WRECK[0],.55,WRECK[1]],fov:42,to:{eye:[6.2,.70,-60.9]}},
  {t:13.6,eye:[4.7,.62,-60.0],at:[2.30,.72,-62.2],fov:46,to:{fov:43}},
  {t:15.95,eye:[5.0,1.45,-55.5],at:[1.1,.8,-60.5],fov:46,hand:1.1},
  {t:17.95,seat:true,left:1.36,down:-.03,x:.06,fov:46,focus:1,open:.6,hand:1.1,to:{fov:42}},
  {t:22.1,eye:[.26,1.44,-64.15],at:[.10,1.24,-62.80],fov:38,hand:1.2},
  {t:24.25,eye:[-3.6,1.5,-57.8],at:[1.9,.85,-63.8],fov:44,to:{eye:[-3.4,1.5,-58.2]}},
  {t:26.1,eye:t=>[mix(-1.15,mineAt(t)[0]+.1,rise(t,26.1,27.4)),1.35,Math.min(-66.6,mineAt(t)[1]+2.75)],at:t=>[mix(.9,.2,rise(t,26.1,29)),1.05,-61],fov:44,hand:1.3},
  {t:28.4,eye:[.4,1.25,-64.5],at:[-1.0,1.3,-110],fov:36,hand:.6}],
 cast:{tomass:{show:[[2.7,4.45],[10.4,99]],stance:[.12,.05],walk:[[0,1.02,69.83,PI],[2.7,1.02,35.03,PI,'go'],[4.45,1.02,2.73,PI,'go'],[5.2,.42,-14.48,PI],[4.45,WRECK[0]-.5,-63.7,-.9,'cut'],[11.2,WRECK[0]-.5,-63.7,-.9],[13.4,1.9,-62.5,-1.0],[15.4,1.4,-62.0,-1.1],[17.95,.02,-62.73,1.5708,'cut'],[25.9,.02,-62.73,1.5708],[26.4,-.35,-62.6,1.7],[33,-.35,-62.6,2.6]],
   sitting:[2.7,4.45],seat:{y:.56,out:.62,feet:.05,floor:.24,wheel:RIM14},high:[[0,0],[4.45,-.86,'cut'],[12.6,-.80],[14.6,-.60],[15.6,-.25],[17.95,-.10,'cut'],[25.8,-.10],[26.5,0],[33,0]],
   lean:[[0,0,0],[4.45,1.15,.05,'cut'],[12.6,1.05,.05],[14.6,.6,.05],[15.6,.35,0],[17.95,.52,0,'cut'],[21.8,.50,0],[25.8,.42,0],[26.5,.08,0],[33,.04,0]],
   hands:{left:[[0,'wheel'],[4.45,'reach',()=>[2.0,.12,-62.7]],[13.2,'reach',[1.35,.35,-61.6]],[14.6,'hang'],[17.95,'edge',EDGE14[0]],[25.9,'hang']],right:[[0,'wheel'],[4.45,'reach',()=>[1.8,.14,-63.1]],[14.2,'hang'],[17.95,'edge',EDGE14[1]],[21.75,'reach',FLAME14,.35],[24.55,'point',[3,1.2,-64.5],.18],[25.0,'hang'],[26.6,'fists']]},
   gaze:[[0,[0,1,-40]],[2.7,t=>[-1.4,1.1,carZ(t)-9]],[4.45,[0,.4,-60]],[13.6,[4,.5,-60.5]],[15,[1,1,-55]],[17.95,'me'],[21.9,[.2,1.18,-62.8]],[23.9,'me'],[24.6,[3,.8,-64.5]],[25.9,()=>[-1,1,-90]]],
   face:[[0,{}],[2.7,{browDown:1,sneer:.7,press:.2}],[4.45,{browInner:.5}],[15,{browDown:.3,browInner:.5}],[18,{browInner:.5,press:.5}],[20,{browInner:.8,press:.2}],[22,{browDown:.3,press:.4}],[24.6,{browDown:1,sneer:.5}],[26.4,{browInner:.8,browUp:.4}]]}},
 touches:[['tomass','Left',3,4.4,(t,stage)=>stage.inCar('cls',-.58,.97,-.34),.08],['tomass','Left',18,25.8,EDGE14[0]],['tomass','Right',18,21.7,EDGE14[1]],['tomass','Right',22.2,24.5,FLAME14]],
 cars:{cls:{kind:'cls500',plate:'BARONS',path:[[0,1.4,70,0],[2.7,1.4,35.2,0,'go'],[4.45,1.4,2.9,0,'go'],[5.2,.8,-14.2,.12,'go'],[6.0,.2,-33.2,.9,'go'],[6.6,.8,-46,1.4,'go'],[7.6,2.2,-59.5,1.35,'go'],[8.6,WRECK[0],WRECK[1],.9]]}},
 props(stage){
  F14=fire(18,1.0);F14.group.position.set(WRECK[0]-1.15,stage.floor(...WRECK)+.15,WRECK[1]-1.05);G14=lighter();G14.group.scale.setScalar(1.15);L14=G14.group;
  const p=picture(520,112,(g,w,h)=>{g.fillStyle='#f3f3ee';g.fillRect(0,0,w,h);g.fillStyle='#1c3f9a';g.fillRect(0,0,54,h);g.fillStyle='#ffd400';g.font='bold 26px Arial';g.fillText('LV',9,96);g.fillStyle='#111';g.textAlign='center';g.font='900 84px Arial';g.fillText('BARONS',w/2+26,88)},false);p.redraw();const m=enamel(0xffffff,30,0x222222);m.map=p.map;m.side=T.DoubleSide;plate14=own(new T.Mesh(new T.PlaneGeometry(.52,.112),m));
  hot14=new T.Group();const spark=new T.MeshBasicMaterial({color:0xffb040});for(let i=0;i<40;i++){const o=new T.Mesh(new T.BoxGeometry(.03,.012,.012),spark);hot14.add(o)}
  dust14=[];const soft=picture(128,128,(g,w)=>{const a=g.createRadialGradient(w/2,w/2,4,w/2,w/2,w/2);a.addColorStop(0,'rgba(150,138,118,.7)');a.addColorStop(1,'rgba(150,138,118,0)');g.fillStyle=a;g.fillRect(0,0,w,w)});soft.redraw();for(let i=0;i<16;i++){const o=new T.Sprite(new T.SpriteMaterial({map:soft.map,transparent:true,depthWrite:false}));dust14.push(o);stage.set.add(o)}
  stage.set.add(F14.group,L14,plate14,hot14);
  stage.rear14=[];stage.cars.cls.group.traverse(o=>{if(o.name==='numurs'&&o.position.z>0)stage.rear14.push(o)});
  // Dust and soot on the suit.
  stage.dirty=[];stage.actors.tomass.group.traverse(o=>{if(o.isMesh&&/clothes|shirt|suit|cloth/.test(o.name)&&o.material.color){const m=o.material;o.material=m.clone();stage.dirty.push([o,m,o.material])}});
 },
 act(t,stage){
  // The car goes over: two times round, then it lies on its roof.
  const g=stage.cars.cls.group,k=clamp((t-6.05)/2.45);g.traverse(o=>{if(o.userData.contactShadow)o.visible=k===0});const lie14=t>14.55;for(const o of stage.rear14)o.visible=!lie14;const turn=3*PI*(1-(1-k)**1.8),y=stage.floor(g.position.x,g.position.z);
  if(k>0){const a=turn%PI,high=.62+.50*Math.abs(Math.sin(a))*(1-.35*k)+.75*Math.sin(PI*Math.min(1,k*1.25))*(1-k),q=new T.Quaternion().setFromAxisAngle(V(0,0,1),-turn),yaw=new T.Quaternion().setFromAxisAngle(V(0,1,0),g.rotation.y);
   // It turns round its own long axis, .62 m above the ground.
   g.quaternion.copy(yaw).multiply(q);g.position.set(g.position.x,y+high-.16*rise(k,.8,1),g.position.z).sub(V(0,.62,0).applyQuaternion(g.quaternion));}
  hot14.children.forEach((o,i)=>{const s=(i%4)*.55+6.1,u=t-s;o.visible=u>0&&u<.55;if(!o.visible)return;const a=i*2.4,b=clamp((s-6.05)/2.45),x=mix(.2,WRECK[0],b),z=mix(-40,WRECK[1],b);o.position.set(x+Math.cos(a)*u*4,y+.1+u*(3+i%3)-4.9*u*u,z+Math.sin(a)*u*4-3*u);o.lookAt(0,9,0)});
  dust14.forEach((o,i)=>{const s=5.6+i*.2,u=(t-s)/3.4;o.visible=u>0&&u<1;if(!o.visible)return;const b=clamp((s-5.6)/3);o.position.set(mix(.1,WRECK[0],b)+.4*Math.sin(i*2),y+.35+u*1.1,mix(-31,WRECK[1],b)+u);o.scale.setScalar(1.2+u*3.2);o.material.opacity=.62*(1-u)*Math.min(1,u*8)});
  F14.burn(t,t<11.8?0:t<24.9?.62*rise(t,11.8,14.0):mix(.62,1.45,rise(t,24.9,25.5)));
  const f=clamp((t-14.55)/.30);plate14.visible=lie14;plate14.position.set(WRECK[0]+.55+.10*f,stage.floor(3.5,-62)+mix(.62,.03,f*f),-62.25+.25*f);plate14.rotation.set(-1.45*f,.75,PI*(1-f)+.3*f);
  const u=clamp((t-24.72)/.62);if(t<24.72){stage.hold('tomass','Right',L14);L14.visible=t>22.09}else{L14.position.set(mix(.2,3.4,u),1.2+1.5*u-2.4*u*u,mix(-62.9,-64.9,u));L14.rotation.set(u*14,0,u*19);L14.visible=u<1}
  if(G14.lid)G14.lid.rotation.z=G14.lid.rotation.z;
  for(const [o,clean,m] of stage.dirty){o.material=t>4.45?m:clean;m.color.setRGB(1.5,1.32,1.08)}
 }
});
function chief(t){const [x,z]=karalis.roads.cls(t);return [x,z]}
function carZ(t){return karalis.roads.cls(t)[1]}
function mineAt(t){return karalis.own(t)}

// ---------------------------------------------------------------------------------------------------------
let L15;
export const titri=staged({
 id:'pec-titriem',length:7.0,title:'Pēc titriem',place:LOTS.turbo,clouds:2,lift:.08,
 veil:[[-1,0,0,.4],[6.55,6.95,99,100]],
 lines:[[1.9,'gatis','Mersis gatavs. Šķiltavas gan dirsā.','s15a']],
 cues:[[.15,'durvis',.7],[5.6,'skiltavas',.5]],
 shots:[
  {t:0,eye:[-3.9,1.35,4.4],at:[.2,.9,-1.6],fov:44,to:{eye:[-3.3,1.35,3.7]}},
  {t:1.75,eye:[-.55,1.62,.95],at:'gatis',fov:33,open:.7,hand:1.1,to:{fov:28}},
  {t:4.75,eye:[2.98,1.40,-1.40],at:[2.12,1.02,-.70],fov:24,hand:.8,to:{fov:15}}],
 cast:{gatis:{walk:[[0,-.9,-3.6,.1],[1.7,-.55,-1.1,.1],[8,-.55,-1.1,.1]],hands:{right:[[0,'rag'],[2.9,'hang'],[4.0,'rag']],left:[[0,'rag'],[2.9,'point',[1.9,1.0,-1.6]],[4.0,'rag']]},gaze:[[0,'lens'],[3.0,[1.9,1,-1.6]],[4.0,'lens']],face:[[0,{smile:.3}],[3.4,{smile:.55,browUp:.4}]]}},
 cars:{cls:{kind:'cls500',plate:'BARONS',path:[[0,1.75,-1.3,PI]]}},
 props(stage){windowDown(stage.cars.cls,.93);L15=lighter().group;L15.scale.setScalar(1.25);L15.traverse(o=>{if(o.isMesh&&o.material.color){o.material=o.material.clone();o.material.color.multiplyScalar(.28)}});stage.set.add(L15)},
 act(t,stage){L15.position.set(...stage.inCar('cls',-.37,.990,-.60));L15.rotation.set(-PI/2,0,.6);L15.visible=true}
});
export const last=[skatas,karalis,titri];
