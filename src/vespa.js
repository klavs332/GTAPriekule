// Adapted from Moto Vespa by mohamed ouartassi, CC BY 4.0 (tools/vespa.mjs).
import * as T from 'three';
import {enamel,glowing,contactShadow,lacquer} from './car.js';
import {carPanels} from './imported.js';
import {finish} from './car-finish.js';

const v=(...p)=>new T.Vector3(...p);
function child(parent,x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
}
function mesh(parent,geometry,material){
 const o=new T.Mesh(geometry,material);parent.add(o);o.receiveShadow=true;return o;
}

// Seated in the front half of the saddle. The upper arms and forearms
// follow the moving grips. Hide the head and jacket in first person.
function* rider(chassis,bars,low){
 const person=child(chassis),arms=[],n=low?10:20;
 const jacket=enamel(0x743121,14,0x141414),trim=enamel(0x321f1d),jeans=enamel(0x22334b,6,0x101010),
  boot=enamel(0x241d1c),glove=enamel(0x181a1d),ivory=enamel(0xffedcc,70),visor=lacquer(0x17222c,true),metal=enamel(0xa6a7a4,56);
 function oval(parent,mat,p,x,y,z){
  const o=mesh(parent,new T.SphereGeometry(1,n,n*.6),mat);
  o.scale.set(x,y,z);o.position.copy(p);return o;
 }
 // Cross sections along a local Y axis. Rounded ends overlap at knees and elbows.
 function form(parent,mat,rows,depth=1){
  const g=new T.LatheGeometry(rows.map(([y,r])=>new T.Vector2(r,y)),n);
  g.scale(1,1,depth);return mesh(parent,g,mat);
 }
 const up=v(0,1,0),d=v();
 function span(o,a,b){
  o.position.copy(a);d.subVectors(b,a);o.scale.y=d.length();
  o.quaternion.setFromUnitVectors(up,d.normalize());return o;
 }
 function limb(mat,r,s){
  return form(person,mat,[[-.16,0],[-.13,r*.7],[-.06,r*.96],[.06,r],[.42,r*.97],[.75,s*1.04],[.89,s],[1,s],[1.09,s*.8],[1.13,0]]);
 }
 const torso=child(person,0,.817,.285);torso.rotation.x=-.19;
 const coat=form(torso,jacket,[[0,.106],[.029,.17],[.082,.175],[.12,.162],[.18,.153],[.32,.186],[.42,.206],[.466,.2],[.52,.092],[.51,0]],.69);
 coat.castShadow=coat.userData.moves=true;
 form(torso,trim,[[.025,.165],[.03,.174],[.069,.177],[.075,.165]],.7);
 form(torso,trim,[[.48,.112],[.5,.117],[.565,.105],[.57,.085]],.95);
 oval(person,jeans,v(0,.819,.278),.166,.104,.128);
 yield;
 // Reflective piping around the jacket, with a zip on the front.
 const piping=enamel(0xe4b975,15);
 form(torso,piping,[[.382,.201],[.404,.206]],.71);
 form(torso,trim,[[.373,.2],[.381,.201]],.71);
 if(!low){
  const zip=new T.CatmullRomCurve3([v(0,.05,-.124),v(0,.18,-.109),v(0,.32,-.13),v(0,.44,-.145),v(0,.5,-.106)]);
  mesh(torso,new T.TubeGeometry(zip,16,.003,6,false),metal);
 }
 const helmet=child(person,0,1.478,.139);helmet.rotation.x=-.035;
 const shell=form(helmet,ivory,[[-.128,0],[-.129,.105],[-.111,.131],[-.058,.146],[.024,.148],[.072,.138],[.112,.113],[.145,.073],[.161,.031],[.164,0]],1.12);
 shell.castShadow=shell.userData.moves=true;
 form(helmet,glove,[[-.139,.099],[-.134,.109],[-.124,.114]],1.13);
 // A curved tinted visor, closed against the front edge of the helmet.
 function shield(mat,edge){
  const geo=new T.LatheGeometry([[-.055-edge,.149],[-.035,.155],[.023,.155],[.048+edge,.148]]
   .map(([y,r])=>new T.Vector2(r+(edge?0:.002),y)),n,Math.PI-1.42-edge,2.84+2*edge);
  mesh(helmet,geo.scale(1,1,1.14),mat);
 }
 shield(glove,.009);shield(visor,0);
 for(const side of [-1,1]){
  oval(helmet,metal,v(side*.15,.004,-.027),.008,.018,.018);
  for(let i=0;i<3;i++)oval(helmet,glove,v(side*(.018+i*.014),-.088,-.156+i*.003),.0035,.011,.003);
  const hip=v(.099*side,.821,.266),knee=v(.161*side,.696,-.099),ankle=v(.125*side,.348,.007);
  span(limb(jeans,.102,.069),hip,knee);
  oval(person,jeans,knee,.071,.074,.073);
  span(limb(jeans,.058,.068),ankle,knee);
  oval(person,boot,ankle,.058,.076,.073);
  oval(person,boot,v(ankle.x,.306,-.055),.063,.052,.134);
  oval(person,glove,v(ankle.x,.269,-.055),.064,.023,.137);
  yield;
  const hand=v(side*.312,.86,-.215),shoulder=v(side*.185,1.241,.203);
  const upper=limb(jacket,.075,.062),sleeve=limb(jacket,.063,.046);
  form(upper,piping,[[.33,.075],[.40,.074]],1);
  const elbow=oval(person,jacket,v(),.064,.065,.063);
  const grip=hand.clone().sub(bars.position);
  oval(bars,glove,grip,.061,.045,.055);
  const cuff=form(person,trim,[[.79,.047],[.8,.051],[.97,.05],[1,.043]]);
  for(const o of [upper,sleeve,cuff,elbow])o.userData.turns=true; // see farCar()
  arms.push({upper,sleeve,cuff,shoulder,elbow,side,grip,hand});yield;
 }
 const middle=v();
 return {person,move(){
  for(const {upper,sleeve,cuff,shoulder,elbow,side,grip,hand} of arms){
   hand.copy(grip).applyQuaternion(bars.quaternion).add(bars.position);
   const p=elbow.position;
   middle.lerpVectors(shoulder,hand,.5);
   const bend=Math.sqrt(Math.max(.002,.317**2-shoulder.distanceToSquared(hand)/4));
   p.copy(middle);p.x+=side*bend*.36;p.y-=bend*.69;p.z+=bend*.62;
   span(upper,shoulder,p);span(sleeve,p,hand);span(cuff,p,hand);
  }
 }};
}

// Expansion chamber of the 70 cc: thin at the cylinder, fat in the middle, a thin silencer that points up.
function expansion(parent,low){
 const steel=enamel(0x8d8a86,70),path=new T.CatmullRomCurve3([v(.07,.17,.42),v(.15,.14,.36),v(.19,.17,.5),v(.19,.225,.68),v(.19,.27,.82),v(.19,.3,.93)]);
 const n=low?12:36,m=low?8:16,g=new T.TubeGeometry(path,n,1,m,false),p=g.attributes.position,c=v();
 const wide=t=>t<.3?.014+.02*t:t<.55?.02+.034*(t-.3)/.25:t<.68?.054:t<.86?.054-.036*(t-.68)/.18:.018;
 for(let i=0;i<=n;i++){
  path.getPointAt(i/n,c);
  for(let j=0;j<=m;j++){const k=i*(m+1)+j,r=wide(i/n);p.setXYZ(k,c.x+(p.getX(k)-c.x)*r,c.y+(p.getY(k)-c.y)*r,c.z+(p.getZ(k)-c.z)*r)}
 }
 g.computeVertexNormals();const o=mesh(parent,g,steel);o.castShadow=o.userData.moves=true;
}

export function* buildVespa(low,fast=false){
 const group=new T.Group(),chassis=child(group),bars=child(chassis,0,.86,-.307),fork=child(chassis,0,0,-.6145);
 const mats={paint:enamel(0x6abce3,85),grip:enamel(0x15181c),chrome:enamel(0xb7bdc1,86),
  rubber:enamel(0x16181a,5,0x080808),steel:enamel(0x77777b),leather:enamel(0x242126,9),
  tail:glowing(enamel(0xbd110d)),blinker:enamel(0xff6211),lamp:glowing(enamel(0xfff5dc,85)),dial:enamel(0x292f33)};
 for(const [role,m] of Object.entries(mats)){
  m.name=role;
  if(role==='paint'||role==='chrome')finish(m,role);
 }
 const {model,part}=yield*carPanels('vespa',{chassis,mats,lod:+low});
 const {track,axles,radius}=model;
 for(const {group:name,role} of model.parts){
  const parent=name==='bars'?bars:name==='fork'?fork:null;
  if(parent){mesh(parent,part(name,role).translate(0,-parent.position.y,-parent.position.z),mats[role]);yield}
 }
 // No car rims, wheel offsets or additional axles. Spin at road speed.
 const wheels=[],rim=enamel(0x6abce3,55);rim.name='rim';
 for(const z of axles){
  const pivot=child(chassis,0,radius,z),rolling=child(pivot);
  for(const role of ['rubber','paint','chrome']){
   mesh(rolling,part('wheel',role),role==='paint'?rim:mats[role]);yield;
  }
  wheels.push({pivot,rolling,front:z<0});
 }
 chassis.traverse(o=>{if(o.userData.hull)o.castShadow=o.userData.moves=true});
 if(fast){expansion(chassis,low);yield}
 const {move,person}=yield*rider(chassis,bars,low);
 yield*contactShadow(group,[-.83,.995],.28,{track,axles});
 let tilt=0;
 // `nose`: how far the front wheel is up, in radians. The body then turns about the rear axle, whose wheel stays on the road.
 function lean(_,pitch,heave,nose=0){
  const a=nose,z=axles[1];chassis.rotation.x=pitch+a;
  chassis.position.set(0,heave+radius*(1-Math.cos(a))+z*Math.sin(a),z-radius*Math.sin(a)-z*Math.cos(a));
 }
 bars.userData.turns=fork.userData.turns=true; // see farCar()
 function update(dt,speed,steer,braking,inside=false,spin=0,light=.1){
  person.visible=!inside;
  bars.rotation.y=fork.rotation.y=-steer;
  move();
  for(const {front,pivot,rolling} of wheels){
   if(front)pivot.rotation.y=-steer;
   rolling.rotation.x=(rolling.rotation.x-(speed+(front?0:spin))*dt/radius)%(2*Math.PI);
  }
  const bank=T.MathUtils.clamp(Math.atan(Math.tan(steer)*speed*speed/(9.81*1.229)),fast?-.85:-.5,fast?.85:.5);
  tilt+=(bank-tilt)*(1-Math.exp(-7*dt));
  chassis.rotation.z=-tilt;
  mats.tail.emissive.setHex(braking?0xff1906:0x460400);
  mats.lamp.emissive.setRGB(light,light*.87,light*.62);
 }
 update(0,0,0,false);
 return {group,chassis,wheels,axles,track,update,lean,paint:mats.paint.color,
  cockpit:v(0,1.48,.083),tilt:.24,rearView:1.04,fixed:wheels.map(w=>w.pivot),
  connectMirrors(){},rideOf:()=>0,raise(){},rims(){},*measure(){}};
}
