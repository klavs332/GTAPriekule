import {H} from './height.js';
import survey from '../data/survey.json';

// Same local frame and hipped roof dimensions as school() in landmarks.js.
export const SCHOOL=627441591;
const co=Math.cos(-.135),si=Math.sin(-.135);
// The two flights and the service landing extend beyond the footprint.
export const schoolSteps=[[-30.31,-1.76,-26.4,1.76],[-4.43,-23.63,-.35,-14],[-6.79,14,2.01,18.48]].map(
 ([a,b,c,d])=>({kind:'stair',p:[[a,b],[c,b],[c,d],[a,d]].map(([u,v])=>[-416+co*u+si*v,19-si*u+co*v])}));
const scale=survey.buildings[SCHOOL].height/16.2;
export const eaves=()=>H(-416,19)+scale*(10.29+.54);
function hip(x,z,w,d,cut,rise){
 const t=Math.max(Math.abs(z)/d,(Math.abs(x)-w+cut)/cut);
 return t>1?-Infinity:rise*(1-t);
}
export function schoolRoof(x,z){
 const dx=x+416,dz=z-19;
 if(Math.abs(dx)>30||Math.abs(dz)>21)return -Infinity;
 const u=co*dx-si*dz,v=si*dx+co*dz;
 const height=Math.max(hip(u+.8,v,26.35,11.55,9.3,5.37),
  1.31+hip(u+2.39,Math.abs(v)-11.17,5.71,4.605,4.6,3.2));
 return eaves()+scale*height;
}
// Only a car above the cornice can clear the school wall.
export function overSchool(c,a){
 return !!a&&!a.crest&&Math.abs(c.x+416)<34&&Math.abs(c.z-19)<25&&
  (a.roof||a.flying&&(a.departed||H(c.x,c.z)+a.y>=eaves()));
}
export function roofPose(c,h){
 const f=Math.sin(c.dir),g=-Math.cos(c.dir);
 const sample=(x,z)=>Math.max(eaves(),schoolRoof(c.x+x,c.z+z),h-.6);
 const pitch=Math.atan((sample(f,g)-sample(-f,-g))/2);
 const bank=Math.atan((sample(-g,f)-sample(g,-f))/2);
 return {pitch,bank};
}
