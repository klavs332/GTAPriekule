// szymonpasterczyk, Volkswagen Passat V (B5) 2001-2005, CC BY 4.0.
// https://sketchfab.com/3d-models/volkswagen-passat-v-b5-2001-2005-88c18e2c5cd34a908cf61e859a48d106
//   node tools/car_model.mjs .work/b55/b55.glb passat && node tools/car_ao.mjs passat
// Only the body, the lamps and what shows of the cabin through the glass. The engines, the running gear,
// the spare windows and the wheels are left out: src/passat.js makes the wheels, the plates and the badges.
import {BufferGeometry} from 'three';
import {seenOnly} from './car_seen.mjs';
const shell=/^B5_(body|hood|bumper_[FR]|trunk|fender_[LR]|door_..|grille)$/,panes=/^B5_(windshield|backlight|doorglass_..|sideglass_[LR])$/;
const inside=/^B5_(dash|steer|seat_F[LR]|seats_R|doorpanel_..)$/;
function roleOf({name:n,material:m}){
 if(/^glaas/.test(n)||/^B5_headlightglass/.test(n))return {role:'clear'};
 if(/^B5_headlightframe/.test(n))return {role:/^(B-5blij|B5_Daln)$/.test(m)?'headlight':'reflector'};
 if(/^B5_foglightframe/.test(n))return {role:'reflector'};
 if(/^B5_taillight/.test(n))return /^(B5_StekloZadFara|Stekoolazd)$/.test(m)?{role:'tail',group:'body'}:null;
 if(/^B5_mirror_[LR]$/.test(n))return {role:m==='B5_Cvet'?'fittings':m==='B5_zrkalo'?'mirror':'black',group:'cabin'};
 if(panes.test(n))return m==='B5_stekloPered'?{role:'glass',group:'cabin'}:{role:'black',group:'cabin'};
 if(inside.test(n))return m==='material_0'?null:{role:m==='B5_seats'?'seat':'trim',group:'cabin'};
 if(!shell.test(n))return null;
 if(m==='B5_Cvet')return {role:'paint'};
 // The badges on the boot lid have 18 000 triangles. The game has its own.
 if(m==='B5_zrkalo')return n==='B5_trunk'?null:{role:'chrome'};
 if(m==='B5_Plastick')return {role:'black'};
 if(/^(B5_povorot_L|Povorot_R)$/.test(m))return {role:'amber'};
 if(m==='B5_Potolok'||m==='Matte__FF232323__spec')return {role:'trim',group:'cabin'};
 return null;
}
export const b55Role=p=>({role:p.role,group:p.group});
// One scale brings the source to the factory's 4.703 m and the wheelbase of 2.703 m. It is a little too wide.
const LONG=1.0416,WIDE=1.018,LIFT=.020,FRONT=1.285;
function prepare(pieces){
 const items=[];
 for(const p of pieces){
  const r=roleOf(p);if(!r)continue;
  const {position:a,normal:n}=p.g.attributes;
  for(let i=0;i<a.count;i++){
   a.setXYZ(i,-a.getX(i)*WIDE,a.getY(i)*LONG+LIFT,(FRONT-a.getZ(i))*LONG-2.703/2);
   n.setXYZ(i,-n.getX(i),n.getY(i),-n.getZ(i));
  }
  if(r.role==='paint'){
   // The skin turned in under the car and inside the wheel arches is dark, as with undercoating,
   // and so is the panel that carries the radiator, which shows through the grille.
   const x=p.g.index.array,under=[],rest=[];
   for(let i=0;i<x.length;i+=3)([0,1,2].every(k=>{const v=x[i+k],y=a.getY(v),z=Math.abs(a.getZ(v));return p.name==='B5_body'&&a.getZ(v)<-1.75||y<.2||z<2.2&&y<.30||Math.abs(a.getX(v))<.795&&Math.hypot(z-2.703/2,y-.322)<.425})?under:rest).push(x[i],x[i+1],x[i+2]);
   if(under.length){const g=new BufferGeometry();g.attributes={...p.g.attributes};g.setIndex(under);items.push({role:'floor',group:'body',g});p.g.setIndex(rest)}
  }
  items.push({...r,g:p.g});
 }
 seenOnly(items.map(p=>({g:p.g,clear:['glass','clear'].includes(p.role)})));
 pieces.splice(0,pieces.length,...items);
}
export const b55={
 prepare,belt:.955,cabin:[-1.0,2.3],pictures:{},radius:.316,track:.745,base:2.703,
 // Share of the triangles to keep nearby and far away, and the error allowed in metres.
 ease:{paint:[.9,.0004,.24,.011],glass:[1,0,.5,.008],clear:[1,0,.3,.01],tail:[.7,.0006,.2,.008],trim:[.3,.008,.05,.06],seat:[.6,.004,.1,.05],
  reflector:[.6,.0015,.25,.006],headlight:[.8,.001,.35,.004],black:[.8,.0006,.18,.008],chrome:[1,0,.2,.006],mirror:[.5,.002,.1,.01],fittings:[.8,.001,.15,.01],amber:[.3,.002,.05,.01],floor:[.4,.004,.1,.03]}
};
