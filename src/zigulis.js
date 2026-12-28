// VAZ-21011 "Žigulis". Adapted from VAZ-2101 1970-1980 by zhe_kan, CC BY 4.0. The conversion is in tools/zigulis.mjs.
// Factory size 4.073 x 1.611 x 1.440 m, 2.424 m between the axles.
import * as T from 'three';
import {paintedLabel} from './car.js';
import {starterCar} from './starter-car.js';
import {zigulisDash} from './starter-cabins.js';

const pi=Math.PI;
export const zigulisColor='#c99a2e';
/** The ship on its red shield, and the name for the boot lid. */
const picture=(w,h,draw)=>{const m=paintedLabel(w,h,c=>{c.clearRect(0,0,w,h);draw(c)});m.transparent=true;return m};
const shield=()=>picture(64,96,c=>{
 c.fillStyle='#cdd2d6';c.beginPath();c.roundRect(2,2,60,92,10);c.fill();c.fillStyle='#8c1416';c.beginPath();c.roundRect(8,8,48,80,7);c.fill();
 c.fillStyle='#e8ebed';c.beginPath();c.moveTo(14,60);c.quadraticCurveTo(32,78,52,56);c.lineTo(44,56);c.quadraticCurveTo(32,64,14,60);c.fill();c.fillRect(27,18,4,42);c.beginPath();c.moveTo(34,22);c.quadraticCurveTo(50,34,48,52);c.lineTo(34,56);c.closePath();c.fill();
});
const script=()=>picture(256,56,c=>{
 c.font='italic bold 44px Georgia, serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#3c4145';c.fillText('Жигули',130,31,240);c.fillStyle='#e1e5e8';c.fillText('Жигули',127,28,240);
});
export const buildZigulis=options=>starterCar(options,{
 id:'zigulis',name:'VAZ-21011',size:{axles:[-1.212,1.212],radius:.289,arch:.325,middle:.315,track:.6715},drive:'rear',revs:8000,redline:6000,dial:180,rim:186,wide:.76,
 colours:{grille:[0x9ba1a6,150,0x707070,'alloy'],trim:[0x17181a,8,0x101010,'matte'],lining:[0x6d5a3c,6,0x0c0c0c,'matte'],seat:[0x5a2c17,14,0x151515,'matte'],steel:[0x8b8f92,50,0x555555,'hardware'],rim:[0xa3a8ab,70,0x606060,'alloy']},
 lamps:{
  // One round lamp a side: fluted glass over a bright bowl.
  lamp:[0xaeb8bc,`
   vec2 c=vec2(x-.567,y-.679);float r=length(c)/.094,rib=cos(x*760.)*(1.-smoothstep(.0014,.0042,fwidth(x)));
   float bowl=.55+.45*cos(r*3.4),bulb=exp(-r*r*26.);
   outgoingLight=outgoingLight*(.42+.30*bowl)*(1.+.13*rib)+vec3(.15,.17,.18)*day*(.5+bulb*1.6)*(1.-.55*smoothstep(.86,1.,r));
   outgoingLight+=vec3(1.,.86,.60)*beam*(.42+.10*rib+2.4*exp(-r*r*5.));`],
  amber:[0x8a3c06,`
   float cut=cos(x*640.)*cos(y*640.)*(1.-smoothstep(.0014,.0045,fwidth(x)+fwidth(y)));
   outgoingLight=outgoingLight*.4+vec3(.62,.21,.012)*day*(.72+.22*cut)+vec3(1.,.42,.03)*beam*.05;`],
  // Red towards the plate, amber outside, a small red lamp below that turns white in reverse.
  tail:[0x3a090c,`
   float rib=cos(y*900.)*(1.-smoothstep(.0012,.0038,fwidth(y))),low=1.-step(.61,y),side=step(.5025,x)*(1.-low);
   vec2 a=vec2((x-.430)*15.,(y-.670)*24.);float bulb=exp(-dot(a,a));
   vec3 red=vec3(.40,.006,.012)*day*(.66+.14*rib+.3*bulb)+vec3(1.,.014,.004)*(beam*.20*(.4+bulb)+brake*(.32+1.9*bulb));
   vec3 amber=vec3(.62,.235,.022)*day*(.72+.15*rib);
   vec3 under=vec3(.20,.004,.007)*day*(.7+.2*rib)+vec3(1.,.95,.84)*boraLights.z*1.2;
   outgoingLight=outgoingLight*.45+mix(mix(red,amber,side),under,low);`]
 },
 plates:[[.395,-1.800,pi,0],[.655,2.200,0,-.06]],
 wheel(wheel,side,mats,low){
  const n=low?16:32;
  wheel.add(new T.CylinderGeometry(.180,.180,.006,n),mats.dark,[side*-.03,0,0],[0,0,pi/2]);
  wheel.add(new T.CylinderGeometry(.125,.125,.05,n),mats.steel,[side*-.005,0,0],[0,0,pi/2]);
 },
 trim(parts,mats,low){
  parts.add(new T.PlaneGeometry(.050,.076),shield(),[0,.715,-1.7335],[0,pi,0]);
  parts.add(new T.PlaneGeometry(.190,.042),script(),[.3375,.585,2.1605],[-.04,0,0]);
  parts.add(new T.CylinderGeometry(.019,.019,.34,low?10:20,1,true),mats.steel,[.30,.265,2.03],[pi/2,0,0]);
  parts.add(new T.CircleGeometry(.0175,low?10:20),mats.floor,[.30,.265,2.185]);
  // The radiator closes the grille.
  parts.box(mats.dark,[0,.675,-1.665],[1.10,.20,.02]);parts.box(mats.dark,[0,.515,-1.690],[.86,.09,.02]);
 },
 dash:(chassis,spec,paint)=>zigulisDash(chassis,spec,{paint}),
 shadow:[-1.80,2.25],rearView:2.32,floor:[[[0,.25,0],[1.36,.05,1.75]],[[0,.33,-1.32],[.80,.2,.75]],[[0,.36,1.45],[.80,.2,1.25]]]
});
