// Adapted from Volkswagen Golf 4 Custom by Tahminayeasminmony (CC BY 4.0).
// The source and conversion instructions are in tools/golf.mjs and tools/car_model.mjs.
import * as T from 'three';
import {assembly,plate} from './car.js';
import {finish} from './car-finish.js';
import {detail} from './bodywork.js';
import {golfLamps,golfReflectors} from './golf-lamps.js';
import {golfBumper} from './golf-bumper.js';
import {golfWiper} from './golf-wiper.js';

export function golfFinish(mats,street,lights){
 mats.paint.defines.GOLF_METALLIC=1;
 for(const [role,surface] of Object.entries({paint:'paint',mirror:'mirror',alloy:'alloy',steel:'hardware',disc:'rotor',black:'black'})){
  finish(mats[role],surface,role==='paint'||role==='mirror'?street:null);
 }
 mats.alloy.color.set(0xb9bdc3);
 mats.black.color.set(0x121418);
 golfLamps(mats,lights,street);
}

// Sweep a row of bumper or lamp sections and share the shading normals at
// each station. Measurements run over the right rear wing in metres.
function panel(rows,stations=null){
 const pos=[],index=[],coords=[],n=rows[0].length;
 for(const [j,row] of rows.entries())for(const [i,p] of row.entries()){
  const a=pos.length/3;
  pos.push(...p);
  if(stations)coords.push(stations[i],j/(rows.length-1));
  if(i&&j)index.push(a-n-1,a-n,a,a-n-1,a,a-1);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 if(stations)g.setAttribute('tailUV',new T.Float32BufferAttribute(coords,2));
 g.setIndex(index);g.computeVertexNormals();return g;
}

// The hatch is wider above the running light. Follow the return of
// the wing with three independent horizontal sections, in millimetres.
const sections=[
 [[505,1894],[565,1880],[605,1868],[652,1854],[692,1838],[722,1817],[747,1781],[767,1723],[787,1657],[802,1592]],
 [[525,1886],[560,1878],[595,1868],[632,1857],[674,1840],[708,1819],[733,1792],[753,1756],[768,1706],[781,1646]],
 [[545,1865],[586,1852],[626,1837],[654,1824],[680,1809],[703,1790],[722,1765],[737,1731],[746,1695]]
].map(row=>new T.CatmullRomCurve3(row.map(([x,z])=>new T.Vector3(x,0,z))));

function tail(parts,mats,s){
 const low=detail.grid<1,cols=low?10:17,rows=low?5:8;
 // Arc-length coordinates let each horizontal row of prisms continue over
 // the wing. Ease the ends over a small radius, then return into the seal.
 const stations=[0,.006,.02,...Array.from({length:cols-1},(_,i)=>(i+1)/cols),.98,.994,1];
 const paths=stations.map(u=>sections.map(c=>c.getPointAt(u)));
 const lens=Array.from({length:rows+1},(_,j)=>paths.map(([lo,mid,hi],i)=>{
  const v=j/rows,u=stations[i],t=2*v-1;
  const corner=Math.max(0,1-Math.min(u,1-u)*40)**3;
  const a=.5*t*(t-1),b=1-t*t,c=.5*t*(t+1);
  const x=a*lo.x+b*mid.x+c*hi.x;
  const z=a*lo.z+b*mid.z+c*hi.z;
  const y=692+215*v-u*2-t*corner*(i?8:6);
  return [s*x/1000,y/1000,z/1000];
 }));
 parts.add(panel(lens,stations),mats.tail);
 const edge=[...lens[0],...lens.slice(1).map(row=>row.at(-1)),...lens.at(-1).slice(0,-1).reverse(),...lens.slice(1,-1).reverse().map(row=>row[0])];
 edge.push(edge[0]);
 const rim=edge.map(([x,y,z])=>[x-s*.003,y+(y-.8)*.026,z-.004]);
 const back=rim.map(([x,y,z])=>[x-s*.018,y+(y-.80)*.04,z-(z<1.73?0:.016)]);
 parts.add(panel([edge,rim,back]),mats.dark);
}

// The shell already has the outer hatch seam above each lamp. Only
// the sill needs a separate line, ending at the lower inside corner.
function hatchSill(parts,mats,s){
 const path=[[0,647,1927],[172,647,1926],[264,647,1923],[352,647,1919],[400,648,1915],
  [440,650,1912],[463,654,1907],[482,662,1901],[496,675,1895],[504,697,1890]];
 parts.line(mats.black,path.map(([x,y,z])=>[s*x*.001,y*.001,z*.001]),.0026,5);
}

// Raised chrome lettering. Build the letters in millimetres and bend
// their backing to the lid so the badges stay flush at a grazing angle.
function lettering(parts,mats){
 const low=detail.grid<1;
 // The top edge of each chromed letter catches the sky. A dark backing
 // keeps the fine strokes readable against silver metallic paint.
 const chrome=finish(mats.alloy.clone(),'chrome');
 chrome.color.set(0xdce1e4);
 chrome.shininess=220;
 chrome.defines={...mats.alloy.defines};
 const steps=low?10:20;
 const arc=(r,from=0,to=2*Math.PI)=>Array.from({length:to===2*Math.PI?steps:steps+1},(_,i)=>{
  const a=from+(to-from)*i/steps;
  return [15+r*Math.cos(a),15+r*Math.sin(a)];
 });
 const d=r=>[[15-r,15-r],...arc(r,-Math.PI/2,Math.PI/2),[15-r,15+r]];
 function letter(x,outline,hole){
  const loop=points=>points.map(([u,v])=>new T.Vector2(u+(x>0?.19*v:0),v));
  const shape=new T.Shape(loop(outline));
  if(hole)shape.holes.push(new T.Path(loop(hole)));
  const g=new T.ExtrudeGeometry(shape,{depth:3.3,bevelEnabled:!low,bevelSegments:1,bevelThickness:.7,bevelSize:.55});
  const backing=new T.ShapeGeometry(shape);
  for(const geo of [g,backing]){
   const p=geo.attributes.position;
   for(let i=0;i<p.count;i++){
    const u=Math.abs(x+p.getX(i)),v=p.getY(i)-15;
    const z=1902-.118*(u-350)-.00024*(u-350)**2-.211*v;
    const base=geo===backing;
    p.setXYZ(i,(x+p.getX(i)-(base?1:0))*.001,(862+v-(base?2.6:0))*.001,
      (z+(base?1.7:p.getZ(i)+.045*v))*.001);
   }
   geo.computeVertexNormals();
   parts.add(geo,geo===g?chrome:mats.dark);
  }
 }
 letter(-481,[...arc(15,.57,5.61),[29,4],[29,16],[16,16],[16,11],[23,11],...arc(9,5.61,.57)]);
 letter(-442,arc(15),arc(9));
 letter(-403,[[0,0],[24,0],[24,5],[6,5],[6,30],[0,30]]);
 letter(-370,[[0,0],[6,0],[6,12],[22,12],[22,17],[6,17],[6,25],[24,25],[24,30],[0,30]]);
 const bow=(x,y,r,from,to)=>Array.from({length:steps/2+1},(_,i)=>{const a=from+(to-from)*i*2/steps;return [x+r*Math.cos(a),y+r*Math.sin(a)]}),up=Math.PI/2;
 letter(390,[[0,0],[6.5,0],[6.5,11],[11.6,11],[18.4,0],[26,0],...bow(14.5,20.5,9.5,-.95,up),[0,30]],[[6.5,16.4],...bow(14.5,20.45,4.05,-up,up),[6.5,24.5]]);
 letter(426,[[1,0],...bow(13.5,9.05,9.05,-up,.76),...bow(13,21.25,8.75,-.75,up),[1,30],[1,24.5],...bow(13,21.25,3.25,up,-up),[6,18],[6,12.6],...bow(13.5,9.05,3.55,up,-up),[1,5.5]]);
 letter(460,[[1,0],[22.5,0],[22.5,5.5],[9.2,5.5],...bow(13,21.25,8.75,-.7,up),[1,30],[1,24.5],...bow(13,21.25,3.25,up,-.75),[1,6.2]]);
}

// Both plates share the same lettering and draw call. Only the rear
// sits under an overhang with two small number plate lamps.
function plateLights(plates,lights){
 plates.customProgramCacheKey=()=>'golf-plate';
 plates.onBeforeCompile=shader=>{
  shader.uniforms.golfLights=lights;
  shader.vertexShader='varying vec3 platePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n platePoint=position;');
  shader.fragmentShader='varying vec3 platePoint;uniform vec3 golfLights;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   if(platePoint.z>0.){
    vec2 p=vec2(abs(platePoint.x),platePoint.y-.509);
    float gap=.054-p.y;
    float rim=min(.26-p.x,.054-abs(p.y));
    float lip=1.-smoothstep(.0008,.0034,rim);
    float shade=.68+.16*smoothstep(.0,.034,gap);
    outgoingLight*=shade*(1.-.91*lip);
    float beam=smoothstep(.2,1.,golfLights.y);
    vec2 falloff=vec2((p.x-.209)/(.068+gap*.9),gap*9.);
    float lamp=beam*(.075+.69*exp(-dot(falloff,falloff)));
    outgoingLight+=diffuseColor.rgb*vec3(1.,.80,.55)*lamp*(1.-lip);
   }
   #include <opaque_fragment>`);
 };
}

// Painted mirror caps return into the existing black seal. Their back
// edge follows the angled mirror glass, with the stalk left uncovered.
function mirrorCap(top,paint,s){
 const rings=[[0,-.11],[.35,-.10],[.68,-.08],[.9,-.055],[1,-.027],[1,0],[.96,.004],[.89,.004]];
 const n=detail.grid<1?12:24;
 const rows=rings.map(([r,d])=>Array.from({length:n+1},(_,i)=>{
  const a=i*2*Math.PI/n;
  const corner=v=>Math.sign(v)*Math.pow(Math.abs(v),.62);
  const x=r*corner(Math.cos(a)),y=r*corner(Math.sin(a));
  return [s*(.87+.094*x),.99+.053*y-.005*x,.028*x-.597+d];
 }));
 top.add(panel(rows),paint);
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
 const lip=[[0,-2.076],[.36,-2.049],[.55,-2.007],[.66,-1.964],[.71,-1.909],[.749,-1.816],[.788,-1.701],[.823,-1.619],[.82,-1.608],[.8,-1.609]];
 parts.add(panel([[.19,.025],[.198,0],[.215,-.005],[.246,0],[.253,.016]].map(([y,d])=>
  lip.map(([x,z])=>[s*x,y,z+d]))),mats.black);
}

export function*golfTrim({outside,cabin,mats,lights,number}){
 const parts=assembly(outside),top=assembly(cabin),plates=plate(number);
 plateLights(plates,lights);
 for(const [y,z,turn,tilt] of [[.476,-2.163,Math.PI,-.09],[.509,1.94,0,-.294]]){
  const rot=[tilt,turn,0,'YXZ'];
  parts.box(mats.black,[0,y,z],[.536,.128,.018],.006,rot);
  parts.add(new T.PlaneGeometry(.52,.112),plates,[0,y,z+Math.sign(z)*.010],rot);
 }
 yield;
 parts.box(mats.black,[0,.479,-2.127],[.522,.12,.064],.008,[-.09,0,0]);
 for(const x of [-.209,.209]){
  // Recessed plate lights under the upper lip of the bumper.
  parts.box(mats.black,[x,.584,1.948],[.081,.008,.031],.003);
  parts.box(mats.steel,[x,.579,1.948],[.066,.003,.021]);
 }
 parts.box(mats.floor,[0,.212,0],[1.47,.05,1.78]);
 parts.box(mats.black,[0,.774,1.921],[.179,.063,.017],.008);
 // Hinged hatch pull, finger recess and key cylinder.
 parts.box(mats.floor,[-.013,.771,1.929],[.129,.041,.005],.002);
 parts.box(mats.black,[-.013,.78,1.934],[.126,.024,.01],.004,[-.13,0,0]);
 parts.rod(mats.dark,[.068,.775,1.926],[.068,.775,1.933],.014,16);
 parts.rod(mats.steel,[.068,.775,1.933],[.068,.775,1.934],.009,16);
 parts.box(mats.dark,[.068,.775,1.935],[.002,.013,.002]);
 yield;
 for(const s of [-1,1]){
  mirrorCap(top,mats.paint,s);yield;
  tail(parts,mats,s);yield;hatchSill(parts,mats,s);yield;grille(parts,mats,s);yield;
  parts.add(new T.SphereGeometry(1,12,6).scale(.011,.016,.034),mats.alloy,[s*.817,.755,-.854]);
  // Liners follow the rolled edges of the wings and the bumper returns.
  function liner(lip){
   const section=inside=>lip.map(([x,y,z])=>[s*(inside?.46:(x+3)*.001),y*.001,z*.001]);
   parts.strip(mats.floor,section(false),section(true));
  }
  liner([[800,209,-1611],[817,251,-1599],[819,313,-1609],[822,398,-1596],
   [823,476,-1572],[825,544,-1531],[828,584,-1491],[835,629,-1415],
   [842,657,-1332],[846,668,-1261],[853,665,-1179],[858,630,-1068],
   [858,602,-1028],[858,566,-995],[853,522,-968],[848,474,-945],
   [842,422,-928],[834,373,-916],[825,318,-908],[820,269,-903],[812,205,-900]]);
  for(const z of [-1.2555,1.2555])parts.box(mats.floor,[s*.31,.465,z],[.35,.44,.78]);
  liner([[771,218,1594],[792,320,1596],[790,406,1589],[800,462,1568],
   [811,536,1534],[818,591,1497],[825,631,1430],[830,667,1339],[834,674,1220],
   [836,648,1101],[834,596,1018],[829,518,961],[824,421,926],[821,370,917],
   [816,318,912],[815,247,907],[815,206,908]]);
 }
 parts.box(mats.floor,[0,.346,1.29],[1.23,.106,.89]);
 parts.rod(mats.dark,[-.69,.251,1.25],[.69,.251,1.25],.045,10);
 yield;
 // Fuel flap on the right quarter. The panel curves in both directions.
 const flap=Array.from({length:28},(_,i)=>{
  const a=2*Math.PI*i/28,y=.073*Math.sin(a),z=.074*Math.cos(a);
  return new T.Vector3(.8045-.213*y-.059*z-.35*y*y-.18*z*z,.82+y,1.32+z);
 });
 parts.add(new T.TubeGeometry(new T.CatmullRomCurve3(flap,true),28,.0017,4,true),mats.black);
 yield;lettering(parts,mats);
 yield;golfBumper(parts,mats,panel);yield;
 top.rod(mats.black,[0,1.426,1.27],[0,1.718,1.61],.0045,6);
 top.box(mats.black,[0,1.43,1.27],[.045,.032,.07],.012);
 golfWiper(top,mats);yield;
 golfReflectors(parts,lights,detail.grid<1);yield;
 yield*parts.steps();yield*top.steps();
}
