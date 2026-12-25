// Adapted from Volkswagen Golf 4 Custom by Tahminayeasminmony (CC BY 4.0).
// The source and conversion instructions are in tools/golf.mjs and tools/car_model.mjs.
import * as T from 'three';
import {assembly,plate} from './car.js';
import {finish} from './car-finish.js';
import {detail} from './bodywork.js';
import {golfLamps,golfReflectors} from './golf-lamps.js';

export function golfFinish(mats,street,lights){
 for(const [role,surface] of Object.entries({paint:'paint',mirror:'mirror',alloy:'alloy',steel:'hardware',disc:'rotor',black:'black'})){
  finish(mats[role],surface,role==='paint'||role==='mirror'?street:null);
 }
 mats.alloy.color.set(0xb9bdc3);
 mats.black.color.set(0x121418);
 golfLamps(mats,lights,street);
}

// Sweep a row of bumper or lamp sections and share the shading normals at
// each station. Measurements run over the right rear wing in metres.
function panel(rows,uv=false){
 const pos=[],index=[],coords=[],n=rows[0].length;
 for(const [j,row] of rows.entries())for(const [i,p] of row.entries()){
  const a=pos.length/3;
  pos.push(...p);
  if(uv)coords.push(i/(n-1),j/(rows.length-1));
  if(i&&j)index.push(a-n-1,a-n,a,a-n-1,a,a-1);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 if(uv)g.setAttribute('tailUV',new T.Float32BufferAttribute(coords,2));
 g.setIndex(index);g.computeVertexNormals();return g;
}

function tail(parts,mats,s){
 // The outer end wraps further round the wing at the bottom of the lens.
 const bottom=[[.475,1.899],[.53,1.889],[.585,1.875],[.64,1.861],[.688,1.84],[.728,1.807],[.756,1.763],[.776,1.704],[.797,1.632],[.812,1.568]];
 const top=[[.521,1.858],[.566,1.846],[.608,1.836],[.648,1.816],[.679,1.793],[.706,1.766],[.726,1.731],[.741,1.696],[.747,1.675],[.752,1.645]];
 // The smaller lens sits inside the original opening. Continue the painted
 // wing around it, following the same curve as the glass.
 function row(v,glass=false){
  const bow=4*v*(1-v);
  return bottom.map((_,i)=>{
   // Resample the curved wing between the hatch and the wheel arch.
   const t=glass?1.55+6.1*i/9:i,u=t/9,k=Math.min(8,Math.floor(t));
   const at=(path,axis)=>T.MathUtils.lerp(path[k][axis],path[k+1][axis],t-k);
   const fit=axis=>T.MathUtils.lerp(at(bottom,axis),at(top,axis),v);
   const x=fit(0)+.011*bow*u;
   // Glass bulges outward. The metal below it stays nearly vertical.
   const z=fit(1)+(glass?(.019+.013*u)*bow:(.004+.005*u)*bow-.003);
   return [s*(glass?x:x*.99),.69+.264*v+.008*u,z];
  });
 }
 const lens=Array.from({length:9},(_,j)=>row(.22+.56*j/8,true));
 const wing=[-.05,.11,.22,.5,.78,.91,1].map(v=>row(v));
 parts.add(panel(wing),mats.paint);
 parts.add(panel(lens,true),mats.tail);
 const edge=[...lens[0],...lens.slice(1).map(row=>row.at(-1)),...lens.at(-1).slice(0,-1).reverse(),...lens.slice(1,-1).reverse().map(row=>row[0])];
 edge.push(edge[0]);
 parts.add(panel([edge,edge.map(([x,y,z])=>[x*.984,y,z-.024])]),mats.dark);
 parts.line(mats.black,[lens.at(-1)[0],[s*.57,.949,1.851],[s*.541,1.02,1.82]],.0035,5);
 parts.line(mats.dark,[lens[0][0],[s*.514,.677,1.898],[s*.445,.649,1.921],[s*.39,.638,1.932],[s*.30,.636,1.938],[0,.636,1.945]],.003,5);
 const label=new T.PlaneGeometry(s<0?.146:.104,.047),uv=label.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,.52+.46*uv.getX(i),(s<0?.52:.04)+.46*uv.getY(i));
 parts.add(label,mats.emblem,[s*.379,.899,1.893],[-.26,s*.13,0,'YXZ']);
}

// The lower valance, rubbing strip and plate recess follow the same curve.
function bumper(parts,mats,s){
 const path=[[0,1.98],[.25,1.979],[.336,1.974],[.366,1.974],[.465,1.968],[.59,1.951],[.67,1.923],[.715,1.895],[.744,1.846],[.764,1.777],[.79,1.693],[.813,1.61],[.819,1.596]];
 const row=(y,d,start=0)=>path.slice(start).map(([x,z])=>{
  const a=Math.max(0,Math.min(1,(x-.64)*6));
  return [s*(x+a*d),y,z+d*Math.sqrt(1-a*a)];
 });
 parts.add(panel([row(.324,-.016),row(.36,-.005),row(.396,0),row(.409,0),row(.417,-.012)]),mats.paint);
 parts.add(panel([row(.2,-.114),row(.215,-.066),row(.244,-.044),row(.31,-.02),row(.324,-.014),row(.333,-.027)]),mats.black);
 parts.add(panel([row(.498,-.008,3),row(.503,.009,3),row(.528,.013,3),row(.562,.011,3),row(.57,-.009,3)]),mats.black);
}

// Dark radiator behind the body-colour slats. The lower intakes sit a
// little deeper and follow the curvature of the nose.
function grille(parts,mats,s){
 if(s===1)parts.box(mats.dark,[0,.67,-1.978],[.753,.115,.014]);
 for(const [a,b] of [[0,.326],[.392,.62]]){
  const row=(y,d)=>Array.from({length:10},(_,i)=>{
   const x=a+(b-a)*i/9;
   return [s*x,y,-2.085+.30*x*x-(y-.355)*.42+d];
  });
  parts.add(panel([row(.285,.023),row(.407,.023)]),mats.dark);
  for(const y of [.309,.342,.375])parts.add(panel([row(y-.009,.021),row(y-.006,-.006),row(y+.001,-.007),row(y+.01,.021)]),mats.black);
 }
 const lip=[[0,-2.076],[.36,-2.049],[.55,-2.007],[.66,-1.964],[.71,-1.909],[.749,-1.816],[.788,-1.701],[.81,-1.63]];
 parts.add(panel([[.19,.025],[.198,0],[.215,-.005],[.246,0],[.253,.016]].map(([y,d])=>
  lip.map(([x,z])=>[s*x,y,z+d]))),mats.black);
}

export function golfTrim({outside,cabin,mats,lights,number}){
 const parts=assembly(outside),top=assembly(cabin),plates=plate(number);
 for(const [y,z,turn,tilt] of [[.476,-2.163,Math.PI,-.09],[.51,1.958,0,-.14]]){
  const rot=[tilt,turn,0,'YXZ'];
  parts.box(mats.black,[0,y,z],[.536,.128,.018],.006,rot);
  parts.add(new T.PlaneGeometry(.52,.112),plates,[0,y,z+Math.sign(z)*.010],rot);
 }
 parts.box(mats.floor,[0,.212,0],[1.47,.05,1.78]);
 parts.box(mats.black,[0,.774,1.923],[.18,.06,.02],.009);
 parts.box(mats.floor,[0,.77,1.934],[.137,.029,.006],.003);
 parts.box(mats.steel,[0,.786,1.938],[.135,.005,.006]);
 for(const s of [-1,1]){
  tail(parts,mats,s);bumper(parts,mats,s);grille(parts,mats,s);
  parts.add(new T.SphereGeometry(1,12,6).scale(.011,.016,.034),mats.alloy,[s*.817,.755,-.854]);
  for(const z of [-1.2555,1.2555]){
   const arc=Array.from({length:25},(_,i)=>-.32+i*(Math.PI+.64)/24);
   const liner=x=>arc.map(a=>[s*x,.313+.39*Math.sin(a),z+.387*Math.cos(a)]);
   parts.strip(mats.floor,liner(.742),liner(.46));
   parts.box(mats.floor,[s*.31,.406,z],[.35,.565,.78]);
  }
 }
 // Fuel flap on the right quarter. The panel curves in both directions.
 const flap=Array.from({length:28},(_,i)=>{
  const a=2*Math.PI*i/28,y=.073*Math.sin(a),z=.074*Math.cos(a);
  return new T.Vector3(.8045-.213*y-.059*z-.35*y*y-.18*z*z,.82+y,1.32+z);
 });
 parts.add(new T.TubeGeometry(new T.CatmullRomCurve3(flap,true),28,.0017,4,true),mats.black);
 for(const x of [-.47,-.417]){
  parts.add(new T.CylinderGeometry(.021,.021,.19,12,1,true),mats.steel,[x,.224,1.841],[Math.PI/2+.24,0,0]);
  parts.add(new T.CircleGeometry(.019,12),mats.dark,[x,.201,1.934],[.24,0,0]);
 }
 top.rod(mats.dark,[0,1.426,1.27],[0,1.718,1.61],.0045,6);
 top.box(mats.dark,[0,1.43,1.27],[.045,.032,.07],.012);
 top.rod(mats.dark,[.02,1.077,1.86],[.28,1.072,1.85],.011,7);
 top.rod(mats.dark,[.128,1.075,1.86],[.505,1.07,1.80],.006,6);
 golfReflectors(parts,lights,detail.grid<1);
 parts.finish();top.finish();
}
