// Renault Twingo, first generation. Adapted from Renault Twingo by GraveDiggerMonsterTruck, CC BY 4.0. The conversion is in
// tools/twingo.mjs. Factory size 3.433 x 1.630 x 1.423 m, 2.340 m between the axles.
import * as T from 'three';
import {paintedLabel} from './car.js';
import {starterCar} from './starter-car.js';
import {twingoDash} from './starter-cabins.js';

const pi=Math.PI;
export const twingoColor='#1c3b86';
/** The plastic cover of the steel wheel, its outside towards +Z: a shallow bowl with eight openings, a rolled lip and a raised middle. */
const covers={};
function cover(low){
 if(covers[low])return covers[low];
 const n=low?20:56,disc=new T.Shape(),turn=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];disc.absarc(0,0,.169,0,2*pi);
 for(let i=0;i<8;i++){
  const a=i*pi/4,hole=new T.Path(),wide=.215,edge=(r,from,to)=>Array.from({length:low?3:7},(_,k,m=low?2:6)=>turn(r,a+from+(to-from)*k/m));
  // Wider outside than inside, with round corners.
  const line=[...edge(.146,-wide,wide),turn(.141,a+wide+.045),turn(.118,a+wide-.01),...edge(.107,wide-.09,-wide+.09),turn(.118,a-wide+.01),turn(.141,a-wide-.045)];
  hole.setFromPoints(line.map(p=>new T.Vector2(...p)));disc.holes.push(hole);
 }
 const face=new T.ExtrudeGeometry(disc,{depth:.004,curveSegments:n/2,bevelEnabled:!low,bevelSize:.0022,bevelThickness:.0025,bevelSegments:2}),p=face.attributes.position;
 for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+.064+.016*(1-(Math.hypot(p.getX(i),p.getY(i))/.169)**2));
 face.computeVertexNormals();
 const round=list=>new T.LatheGeometry(list.map(([r,z])=>new T.Vector2(r,z)),n).rotateX(pi/2);
 return covers[low]={face,lip:round([[.176,.050],[.177,.058],[.174,.066],[.168,.069],[.164,.066]]),hub:round([[.060,.074],[.056,.084],[.044,.0885],[.020,.0895],[0,.0895]])};
}
const lettering=(text,font,w,h,ink)=>{const m=paintedLabel(w,h,c=>{c.clearRect(0,0,w,h);c.font=font;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#11151b';c.fillText(text,w/2+2,h/2+3,w-12);c.fillStyle=ink;c.fillText(text,w/2,h/2,w-12)});m.transparent=true;return m};
export const buildTwingo=options=>starterCar(options,{
 id:'twingo',name:'Renault Twingo',size:{axles:[-1.17,1.17],radius:.262,arch:.315,middle:.285,track:.698},drive:'front',revs:7000,redline:5800,dial:180,rim:170,wide:.69,
 colours:{plastic:[0x3d4043,14,0x1b1b1b,'plastic'],trim:[0x34373b,8,0x101010,'matte'],seat:[0x2b4a63,6,0x0c0c0c,'matte'],dash:[0x3b3e42,8,0x121212,'matte'],cover:[0xa9adb1,60,0x4c4c4c,'hardware'],steel:[0x5c6063,30,0x555555,'hardware']},
 lamps:{
  // A half round lamp over its amber foot.
  lamp:[0xaeb7bb,`
   float rib=cos(x*820.)*(1.-smoothstep(.0013,.004,fwidth(x))),foot=1.-smoothstep(.6045,.6065,y);
   vec2 c=vec2((x-.500)*11.,(y-.675)*15.);float bulb=exp(-dot(c,c)),edge=smoothstep(.0,.010,.745-y);
   vec3 clear=outgoingLight*(.50+.25*bulb)*(1.+.12*rib)+vec3(.15,.165,.175)*day*(.45+.9*bulb)*edge+vec3(1.,.87,.62)*beam*(.35+2.2*bulb);
   vec3 amber=outgoingLight*.3+vec3(.60,.20,.012)*day*(.74+.16*rib)+vec3(1.,.42,.03)*beam*.05;
   outgoingLight=mix(clear,amber,foot);`],
  amber:[0x8a3c06,'outgoingLight=outgoingLight*.4+vec3(.60,.20,.012)*day*.8+vec3(1.,.42,.03)*beam*.05;'],
  // Red all round, a round amber lens in the middle and the clear one of the reversing lamp on top.
  tail:[0x3a090c,`
   float rib=cos(y*820.)*(1.-smoothstep(.0013,.004,fwidth(y))),aa=max(fwidth(x)+fwidth(y),.0008);
   vec2 m=vec2(x-.640,y-.765);float disc=1.-smoothstep(.036,.036+aa,length(m)),top=smoothstep(.822,.822+aa,y),ring=exp(-abs(length(m)-.036)*700.)+exp(-abs(y-.822)*700.);
   vec2 a=vec2((x-.640)*10.,(y-.700)*20.);float bulb=exp(-dot(a,a));
   vec3 red=vec3(.42,.006,.012)*day*(.64+.13*rib+.35*bulb)+vec3(1.,.014,.004)*(beam*.20*(.35+bulb)+brake*(.34+1.9*bulb));
   vec3 amber=vec3(.62,.22,.016)*day*(.75+.16*rib),white=vec3(.42,.415,.40)*day*(.78+.16*rib)+vec3(1.,.95,.84)*boraLights.z*1.4;
   outgoingLight=outgoingLight*.45+mix(mix(red,white,top),amber,disc)*(1.-.45*min(ring,1.));`]
 },
 plates:[[.395,-1.796,pi,-.05],[.690,1.617,0,-.16]],
 wheel(wheel,side,mats,low){
  const n=low?16:40,{face,lip,hub}=cover(low),turn=[0,side*pi/2,0];
  for(const g of [face,lip,hub])wheel.add(g.clone(),mats.cover,null,turn);
  // The maker's rhombus in the middle, and the dark steel wheel with its bolts behind the openings.
  wheel.add(new T.TorusGeometry(.017,.0036,4,4).scale(.74,1,.5),mats.dark,[side*.0900,0,0],turn);
  wheel.add(new T.CylinderGeometry(.166,.166,.006,n),mats.dark,[side*.040,0,0],[0,0,pi/2]);
  wheel.add(new T.CylinderGeometry(.075,.095,.018,n),mats.steel,[side*.050,0,0],[0,0,-side*pi/2]);
 },
 trim(parts,mats,low){
  parts.add(new T.PlaneGeometry(.170,.040),lettering('Twingo','italic bold 50px Trebuchet MS, Arial',256,60,'#dfe3e6'),[.410,.785,1.5915],[-.12,.135,0]);
  parts.add(new T.PlaneGeometry(.170,.026),lettering('RENAULT','bold 32px Arial',256,40,'#dfe3e6'),[-.410,.785,1.5915],[-.12,-.135,0]);
  parts.add(new T.CylinderGeometry(.017,.017,.20,low?10:20,1,true),mats.steel,[.36,.205,1.53],[pi/2,0,0]);
  parts.add(new T.CircleGeometry(.0155,low?10:20),mats.floor,[.36,.205,1.615]);
 },
 dash:(chassis,spec,paint)=>twingoDash(chassis,spec,{paint}),
 shadow:[-1.76,1.63],rearView:1.75,floor:[[[0,.24,0],[1.40,.05,1.66]],[[0,.36,-1.22],[.80,.2,.75]],[[0,.40,1.16],[.80,.2,.80]]]
});
