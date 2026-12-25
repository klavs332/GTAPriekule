// Mercedesiarz_2025 (szymonpasterczyk), VW Passat Variant (B6) 2005-2010, CC BY 4.0.
// https://sketchfab.com/3d-models/vw-passat-variant-b6-2005-2010-699ea7722c7a4bb3963994201126e593
//   node tools/car_model.mjs .work/b6/b6.glb b6 && node tools/car_ao.mjs b6
// Only the body, the lamps and what shows of the cabin through the glass. The roof box, the engine,
// the running gear and the wheel are left out: src/passat-b6.js makes its own steel wheels.
import {BufferGeometry} from 'three';
import {seenOnly} from './car_seen.mjs';
const away=/^(snova|etk|\[wheel|passat_(engbay|hub|halfshaft|lowerarm|upperarm|strut|spring|shock|sway|tierod|subframe|steeringbox|diff|driveshaft|exhaust|fueltank|heatshield|transfer|transmission|needle|radiator|radsupport|bumperbar|tubs|shifter|clutch|brakep|gasp|taillight_|tailgatelight_|.*_int$|.*stalk))/;
const inside=/^passat_(dash|seat|steer|intmirror)/;
function roleOf({name:n,material:m}){
 if(away.test(n)||/^(material_0|Volkswagen_logo|passat_badging|badging|passat_digits|passat_screen|ceasuri|passat_interior$|red\.001|chromelag7\.001|box|passat_taillight|passat_reverse)/.test(m))return null;
 if(/headlightglass|foglightglass/.test(n))return {role:'clear'};
 if(m==='passat_glass')return {role:'glass',group:'cabin'};
 if(m==='Glass_fara')return {role:'tail',group:'body'};
 if(m==='passat_chmsl')return {role:'stop',group:'body'};
 if(/^passat_headlight/.test(m)&&/^passat_headlight_/.test(n))return {role:'headlight'};
 if(/headlightframe/.test(n))return {role:m==='chromelag7'?'reflector':'black'};
 if(m==='passat_foglight')return {role:'reflector'};
 if(/taillightframe/.test(n))return null;
 // The amber strips in the bumper are for America. In Europe they have the colour of the car.
 if(/^passat_signal/.test(m))return /fender/.test(n)?{role:'black',group:'cabin'}:{role:'paint'};
 if(m==='mirror')return {role:'mirror',group:'cabin'};
 if(/^passat_mirror_/.test(n))return {role:m==='body'?'fittings':'black',group:'cabin'};
 if(/^passat_seat/.test(n))return {role:'seat',group:'cabin'};
 if(inside.test(n))return {role:'trim',group:'cabin'};
 if(m==='body')return {role:'paint'};
 if(m==='chromelag7')return {role:'chrome'};
 if(m==='plastic')return {role:'black'};
 if(m==='passat')return {role:'floor'};
 if(/^(specialgrey|interior_lod0|passat_interior_lod0|carpet|wood)$/.test(m))return {role:'trim',group:'cabin'};
 return null;
}
export const b6Role=p=>({role:p.role,group:p.group});
// The source stands on a wheelbase of 2.67 m and is 3.6 % too narrow and too low. The factory's
// figures are 4.774 x 1.820 x 1.517 m and 2.709 m. Lengths are stretched between the axles only.
const FRONT=-1.40,REAR=1.27,HALF=2.709/2,WIDE=1.0375,DROP=.0285;
function prepare(pieces){
 const items=[];
 for(const p of pieces){
  const r=roleOf(p);if(!r)continue;
  p.g.rotateY(Math.PI);
  const a=p.g.attributes.position;
  for(let i=0;i<a.count;i++){
   const z=a.getZ(i),t=(z-FRONT)/(REAR-FRONT);
   a.setXYZ(i,a.getX(i)*WIDE,a.getY(i)*WIDE-DROP,z<FRONT?-HALF+(z-FRONT)*.9927:z>REAR?HALF+(z-REAR)*.9927:-HALF+t*2*HALF);
  }
  if(r.role==='black'&&!r.group){
   // The sills are plastic in the source. They are sheet metal, painted, and the first to rust.
   const x=p.g.index.array,sill=[],rest=[];
   for(let i=0;i<x.length;i+=3)(([0,1,2].every(k=>{const v=x[i+k];return Math.abs(a.getX(v))>.78&&a.getY(v)<.36&&Math.abs(a.getZ(v))<1.02})?sill:rest)).push(x[i],x[i+1],x[i+2]);
   if(sill.length){const g=new BufferGeometry();g.attributes={...p.g.attributes};g.setIndex(sill);items.push({role:'paint',g});p.g.setIndex(rest)}
  }
  items.push({...r,g:p.g});
 }
 seenOnly(items.map(p=>({g:p.g,clear:['glass','clear'].includes(p.role)})));
 pieces.splice(0,pieces.length,...items);
}
export const b6={
 prepare,belt:.955,cabin:[-1.0,2.3],pictures:{},radius:.316,track:.776,base:2.709,
 // Share of the triangles to keep nearby and far away, and the error allowed in metres.
 ease:{paint:[.9,.0004,.24,.011],glass:[1,0,.5,.008],clear:[1,0,.3,.01],tail:[1,0,.4,.008],trim:[.3,.008,.05,.06],seat:[.6,.004,.1,.05],
  reflector:[.45,.002,.05,.03],headlight:[.8,.002,.1,.02],black:[.6,.002,.12,.025],chrome:[.6,.0012,.12,.012],floor:[.4,.01,.08,.05]}
};
