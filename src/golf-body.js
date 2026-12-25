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

// The lens follows the hatch on the inside and the wing seam on the
// outside. Each station gives x,z at the bottom, waist and top.
const tailSections=[
 [.555,1.878, .581,1.862, .602,1.838],
 [.582,1.872, .606,1.856, .624,1.831],
 [.610,1.865, .630,1.848, .646,1.822],
 [.645,1.855, .654,1.840, .665,1.813],
 [.680,1.843, .678,1.829, .682,1.801],
 [.709,1.827, .700,1.815, .697,1.788],
 [.734,1.802, .719,1.798, .709,1.773],
 [.752,1.769, .736,1.775, .718,1.757],
 [.766,1.731, .747,1.748, .725,1.740],
 [.781,1.681, .757,1.717, .730,1.722],
 [.798,1.614, .767,1.683, .733,1.706],
 [.806,1.561, .771,1.647, .734,1.692],
];

function tail(parts,mats,s){
 const low=detail.grid<1,cols=low?11:22,rows=low?8:16;
 function point(u,v){
  // Round the corner next to the badge, leaving the bottom corner square.
  const a=Math.max(0,1-u/.18),b=Math.max(0,1-(1-v)/.19);
  u+=.18*a*(1-Math.sqrt(1-.5*b*b));
  v-=.19*b*(1-Math.sqrt(1-.5*a*a));
  const t=u*(tailSections.length-1),k=Math.min(tailSections.length-2,Math.floor(t));
  const at=i=>T.MathUtils.lerp(tailSections[k][i],tailSections[k+1][i],t-k);
  function curve(i){
   const bottom=at(i),middle=at(i+2),top=at(i+4);
   return T.MathUtils.lerp(bottom,top,v)+4*v*(1-v)*(middle-(bottom+top)/2);
  }
  const bottomY=.685+.019*u**5,topY=.906+.045*u*u*(2-u);
  return [s*curve(0),T.MathUtils.lerp(bottomY,topY,v),curve(1)];
 }
 const lens=Array.from({length:rows+1},(_,j)=>Array.from({length:cols+1},(_,i)=>point(i/cols,j/rows)));
 parts.add(panel(lens,true),mats.tail);
 const edge=[...lens[0],...lens.slice(1).map(row=>row.at(-1)),...lens.at(-1).slice(0,-1).reverse(),...lens.slice(1,-1).reverse().map(row=>row[0])];
 edge.push(edge[0]);
 parts.add(panel([edge,edge.map(([x,y,z])=>[x*.98,y,z-.024])]),mats.dark);

 // The lower lip runs just above the bumper and turns up into the lens.
 const lip=[[.549,.661,1.887],[.538,.646,1.898],[.521,.638,1.909],
  [.495,.634,1.916],[.428,.632,1.925],[.29,.629,1.938],[.15,.628,1.943],[0,.628,1.944]];
 const path=new T.CatmullRomCurve3([new T.Vector3(...lens[0][0]),...lip.map(([x,y,z])=>new T.Vector3(s*x,y,z))]);
 parts.add(new T.TubeGeometry(path,low?12:24,.0026,5),mats.dark);
 const label=new T.PlaneGeometry(s<0?.146:.104,.047),uv=label.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,.52+.46*uv.getX(i),(s<0?.52:.04)+.46*uv.getY(i));
 parts.add(label,mats.emblem,[s*(s<0?.482:.501),.878,s<0?1.882:1.877],[-.21,s*.28,0,'YXZ']);
}

// The lower valance, rubbing strip and plate recess follow the same curve.
function bumper(parts,mats,s){
 const path=[[0,1.98],[.25,1.979],[.336,1.974],[.421,1.971],[.465,1.968],[.59,1.951],[.67,1.923],[.715,1.895],[.744,1.846],[.764,1.777],[.79,1.693],[.813,1.61],[.819,1.596]];
 const row=(y,d,start=0)=>path.slice(start).map(([x,z])=>{
  const a=Math.max(0,Math.min(1,(x-.64)*6));
  return [s*(x+a*d),y,z+d*Math.sqrt(1-a*a)];
 });
 parts.add(panel([row(.324,-.016),row(.36,-.005),row(.396,0),row(.409,0),row(.417,-.012)]),mats.paint);
 parts.add(panel([row(.2,-.114),row(.215,-.066),row(.244,-.044),row(.31,-.02),row(.324,-.014),row(.333,-.027)]),mats.black);
 // Roll the inboard ends of the black mouldings into the bumper.
 const trim=[[.498,-.008,.019],[.503,.009,.006],[.516,.012,0],[.551,.012,0],[.564,.009,.006],[.57,-.009,.019]];
 parts.add(panel(trim.map(([y,d,inset])=>{
  const strip=row(y,d,3);
  strip[0][0]+=s*inset;
  strip.unshift([strip[0][0]-s*.005,y,1.959]);
  return strip;
 })),mats.black);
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

// Stamp the grip recess into the painted surround, leaving a flat shelf
// to the right for the key cylinder.
function hatchHandle(parts,mats){
 function outline(x,w,h,r){
  const shape=new T.Shape();
  for(let i=0;i<4;i++){
   const a=i*Math.PI/2;
   shape.absarc(x+(i===0||i===3?w:-w),i<2?h:-h,r,a,a+Math.PI/2);
  }
  shape.closePath();
  return shape;
 }
 const bezel=outline(0,.088,.015,.017),grip=outline(-.028,.058,.009,.01);
 bezel.holes.push(grip);
 parts.add(new T.ShapeGeometry(outline(0,.088,.015,.021),3),mats.black,[0,.717,1.917]);
 parts.add(new T.ExtrudeGeometry(bezel,{depth:.002,bevelSize:.002,bevelThickness:.002,bevelSegments:1,curveSegments:3}),mats.paint,[0,.717,1.918]);
 parts.box(mats.steel,[-.028,.728,1.922],[.13,.013,.01],.004,[-.32,0,0]);
 parts.add(new T.CircleGeometry(.011,14),mats.steel,[.072,.717,1.923]);
 parts.box(mats.dark,[.072,.717,1.925],[.009,.002,.001]);
}

export function golfTrim({outside,cabin,mats,lights,number}){
 const parts=assembly(outside),top=assembly(cabin),plates=plate(number);
 for(const [y,z,turn,tilt] of [[.476,-2.163,Math.PI,-.09],[.51,1.958,0,-.14]]){
  const rot=[tilt,turn,0,'YXZ'];
  parts.box(mats.black,[0,y,z],[.536,.128,.018],.006,rot);
  parts.add(new T.PlaneGeometry(.52,.112),plates,[0,y,z+Math.sign(z)*.010],rot);
 }
 parts.box(mats.floor,[0,.212,0],[1.47,.05,1.78]);
 hatchHandle(parts,mats);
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
 top.add(new T.SphereGeometry(1,12,8).scale(.02,.019,.027),mats.dark,[0,1.059,1.817]);
 top.box(mats.dark,[.119,1.057,1.829],[.24,.022,.021],.008,[0,.04,-.017]);
 top.line(mats.dark,[[.104,1.063,1.821],[.27,1.061,1.814],[.45,1.057,1.799]],.005,6);
 golfReflectors(parts,lights,detail.grid<1);
 parts.finish();top.finish();
}
