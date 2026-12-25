import * as T from 'three';
import {assembly,buildDash,contactShadow,enamel,lacquer,plain,plate} from './car.js';

const pi=Math.PI,AXLES=[-1.46,1.46],RADIUS=.325,TRACK=.79,WIDE=1.78,WAIST=1.08;

/** Side view as [z,y] pushed across the van. Shapes are drawn in x=-z, so the nose stays at -Z. */
function slab(points,width,bevel,arches=[]){
 const s=new T.Shape();
 points.forEach(([z,y],i)=>i?s.lineTo(-z,y):s.moveTo(-z,y));
 // The bottom edge runs from the tail to the nose, with a round cut above each wheel.
 for(const z of arches){s.lineTo(-z+.42,points[0][1]);s.absarc(-z,RADIUS,.42,0,pi,false);s.lineTo(-z-.42,points[0][1])}
 s.closePath();
 const g=new T.ExtrudeGeometry(s,{depth:width-2*bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,bevelOffset:-bevel,steps:1,curveSegments:10});
 g.translate(0,0,bevel-width/2);g.rotateY(pi/2);return g;
}
/** The delivery van every story starts with. Metres, facing local -Z. */
export function makeVan({remote=false}={}){
 const group=new T.Group();group.name='Busiņš';
 const m={paint:lacquer(0xe9e6dc),glass:lacquer(0x0b141c,true),black:enamel(0x1b1d1f,14),rubber:enamel(0x151617,6,0x0d0d0d),
  steel:enamel(0x8d9295,40,0x888888),rust:enamel(0x8a5a37,6),head:plain(0xfff4d6),amber:plain(0xf09a30),tail:plain(0xa60f16),shadow:plain(0x101114),red:enamel(0x8f1d22),seat:enamel(0x33383d,8)};
 const hull=new T.Group();group.add(hull);
 const a=assembly(hull);
 a.add(slab([[2.3,.3],[2.35,.42],[2.35,WAIST],[-1.72,WAIST],[-2.16,.98],[-2.33,.8],[-2.37,.42],[-2.3,.3]],WIDE,.05,AXLES),m.paint);
 a.add(slab([[2.34,WAIST-.05],[2.27,1.78],[2.14,1.93],[-.62,1.93],[-.92,1.83],[-1.74,WAIST-.05]],WIDE-.06,.07),m.paint);
 a.box(m.shadow,[0,.62,0],[1.3,.6,4.2]);
 // Windscreen, door windows and the rear pane.
 a.add(new T.PlaneGeometry(1.5,.92),m.glass,[0,1.47,-1.325],[.797,pi,0]);
 for(const s of [-1,1]){
  const x=s*(WIDE/2-.024),pane=new T.Shape();
  pane.moveTo(.42,1.13);pane.lineTo(1.5,1.13);pane.lineTo(.93,1.72);pane.lineTo(.42,1.72);pane.closePath();
  a.add(new T.ShapeGeometry(pane),m.glass,[x,0,0],[0,pi/2,0]);
  a.box(m.black,[s*(WIDE/2-.01),.62,0],[.03,.07,1.95]);
  a.box(m.black,[s*(WIDE/2-.024),1.5,1.05],[.012,.018,2.1]);
  for(const z of [-.33,.72])a.box(m.shadow,[s*(WIDE/2-.001),.8,z],[.006,.5,.012]);
  a.box(m.black,[s*(WIDE/2+.004),.99,-.42],[.03,.035,.17],.01);
  a.box(m.black,[s*(WIDE/2+.09),1.24,-1.2],[.2,.24,.09],.03);
  // Twenty winters of road salt.
  a.box(m.rust,[s*(WIDE/2-.004),.37,.45],[.012,.08,.62],.004);a.box(m.rust,[s*(WIDE/2-.004),.44,2.08],[.012,.16,.2],.004);
  a.box(m.black,[s*.64,.8,-2.34],[.36,.23,.07],.03);a.box(m.head,[s*.64,.8,-2.372],[.29,.17,.03],.012);
  a.box(m.amber,[s*.845,.8,-2.29],[.06,.2,.1],.012);a.box(m.tail,[s*.8,.86,2.35],[.13,.3,.03],.012);a.box(m.amber,[s*.8,1.07,2.35],[.13,.1,.03],.012);
 }
 a.add(new T.PlaneGeometry(1.35,.55),m.glass,[0,1.45,2.327],[-.1,0,0]);
 a.box(m.black,[0,.8,-2.35],[.9,.15,.05],.02);
 for(const z of [-2.38,2.38])a.box(m.black,[0,.43,z],[1.76,.2,.12],.05);
 a.box(m.shadow,[0,.98,2.352],[.014,1.2,.006]);
 for(const [z,turn] of [[-2.445,pi],[2.445,0]])a.add(new T.PlaneGeometry(.52,.112),mats(),[0,.44,z],[0,turn,0]);
 for(const z of [-.1,.75,1.6])a.box(m.black,[0,1.965,z],[1.6,.04,.06],.012);
 a.finish();
 function mats(){return m.plate??=plate('MAISI-1')}
 const wheels=[-1,1].flatMap(s=>AXLES.map(z=>{
  const pivot=new T.Group();pivot.position.set(s*TRACK,RADIUS,z);group.add(pivot);
  const w=assembly(pivot),n=remote?18:36;
  const tyre=[[.2,-.09],[.3,-.1],[RADIUS,-.07],[RADIUS,.07],[.3,.1],[.2,.09]].map(p=>new T.Vector2(...p));
  w.add(new T.LatheGeometry(tyre,n),m.rubber,null,[0,0,pi/2]);
  w.rod(m.steel,[-.07,0,0],[.07,0,0],.21,n);
  for(let i=0;i<8;i++)w.rod(m.shadow,[s*.066,.14*Math.sin(i*pi/4),.14*Math.cos(i*pi/4)],[s*.074,.14*Math.sin(i*pi/4),.14*Math.cos(i*pi/4)],.026,8);
  w.rod(m.black,[s*.06,0,0],[s*.095,0,0],.05,12);
  return {pivot,rolling:w.finish(),front:z<0};
 }));
 contactShadow(group);
 let dash=null;
 if(!remote){
  dash=buildDash(group,{shadow:m.shadow,red:m.red});dash.group.position.y=.3;
  // Closes the gap below the dashboard in the driver's view.
  const scuttle=new T.Mesh(new T.PlaneGeometry(1.7,.7),plain(0x25262a));scuttle.position.set(0,.86,-.62);dash.group.parent.add(scuttle);
  dash.scuttle=scuttle;
 }
 group.traverse(o=>{if(o.isMesh)o.userData.moves=true});
 let rpm=850;
 function update(dt,speed,steering,braking,cockpitMode=false,wheelspin=0){
  for(const w of wheels){
   if(w.front)w.pivot.rotation.y=-steering;
   const v=speed+((wheelspin*speed<0?!w.front:w.front)?wheelspin:0);
   w.rolling.rotation.x=(w.rolling.rotation.x-v*dt/RADIUS)%(pi*2);
  }
  hull.visible=!cockpitMode;m.tail.color.setHex(braking?0xff4431:0xa60f16);
  if(!dash)return;
  dash.group.visible=dash.scuttle.visible=!!cockpitMode;
  const kmh=Math.abs(speed)*3.6,reduction=kmh<30?165:kmh<60?92:kmh<95?62:44;
  rpm+=(Math.min(5200,800+kmh*reduction)-rpm)*(1-Math.exp(-dt*9));
  dash.wheel.rotation.z=-steering*4.4;
  dash.needles[0].rotation.z=2.34-4.68*rpm/8000;dash.needles[1].rotation.z=2.34-4.68*Math.min(1,kmh/220);
 }
 update(0,0,0,false);
 return {group,update,cockpit:new T.Vector3(-.355,1.445,.26),connectMirrors:dash?.connectMirrors,rearView:2.6,track:TRACK,axles:AXLES};
}
