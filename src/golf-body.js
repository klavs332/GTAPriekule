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

// Sections measured at the sill, shoulder and top of the original lamp
// opening, in mm. Follow the steel around the corner as the lens narrows.
const sections=[
 [[538,1885],[594,1871],[648,1856],[692,1839],[725,1815],[752,1773],[771,1708],[792,1632],[809,1563]],
 [[518,1886],[581,1873],[640,1856],[689,1833],[724,1801],[750,1755],[767,1699],[785,1627]],
 [[509,1869],[574,1850],[632,1826],[680,1796],[712,1768],[732,1731],[746,1694]]
].map(row=>new T.CatmullRomCurve3(row.map(([x,z])=>new T.Vector3(x,0,z))));

function tail(parts,mats,s){
 const low=detail.grid<1,cols=low?12:24,rows=low?6:10;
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
  const y=692+215*v-u*2-t*corner*(i?9:7);
  return [s*x/1000,y/1000,z/1000];
 }));
 parts.add(panel(lens,stations),mats.tail);
 const edge=[...lens[0],...lens.slice(1).map(row=>row.at(-1)),...lens.at(-1).slice(0,-1).reverse(),...lens.slice(1,-1).reverse().map(row=>row[0])];
 edge.push(edge[0]);
 const rim=edge.map(([x,y,z])=>[x-s*.003,y+(y-.8)*.026,z-.004]);
 const back=rim.map(([x,y,z])=>[x-s*.018,y+(y-.80)*.04,z-(z<1.73?0:.016)]);
 parts.add(panel([edge,rim,back]),mats.dark);
}

// Follow the pressings in the tailgate. The hatch is nearly straight
// across the sill and its upper corners turn out under the rear window.
function hatch(parts,mats,s){
 const seam=(path,r)=>parts.line(mats.black,path.map(([x,y,z])=>[s*x*.001,y*.001,z*.001]),r,5);
 seam([[0,655,1923],[180,655,1921],[280,655,1919],[350,655,1916],[420,655,1910],
  [460,656,1906],[486,658,1902],[506,663,1896],[519,672,1891],[530,686,1885],[537,700,1883]],.0023);
 seam([[510,903,1867],[519,919,1861],[538,934,1853],[561,950,1841],[600,978,1819],
  [626,998,1797],[643,1018,1772],[649,1035,1753],[650,1050,1738],[648,1070,1720],
  [638,1100,1696],[623,1130,1672],[600,1174,1640],[573,1226,1603],[545,1276,1566],
  [520,1317,1537],[502,1345,1515],[485,1368,1502],[465,1381,1498]],.0021);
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
    const z=1902-.124*(u-350)-.00038*(u-350)**2-.22*v;
    const base=geo===backing;
    p.setXYZ(i,(x+p.getX(i)-(base?1:0))*.001,(862+v-(base?2.2:0))*.001,
      (z+(base?1.6:p.getZ(i)+.045*v))*.001);
   }
   geo.computeVertexNormals();
   parts.add(geo,geo===g?chrome:mats.dark);
  }
 }
 letter(-458,[...arc(15,.57,5.61),[29,4],[29,16],[16,16],[16,11],[23,11],...arc(9,5.61,.57)]);
 letter(-419,arc(15),arc(9));
 letter(-380,[[0,0],[24,0],[24,5],[6,5],[6,30],[0,30]]);
 letter(-347,[[0,0],[6,0],[6,12],[22,12],[22,17],[6,17],[6,25],[24,25],[24,30],[0,30]]);
 letter(358,[[11,0],[18,0],[18,24],[29,24],[29,30],[0,30],[0,24],[11,24]]);
 letter(394,d(15),d(9));
 letter(433,[[0,0],[7,0],[7,30],[0,30]]);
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
 plateLights(plates,lights);
 for(const [y,z,turn,tilt] of [[.476,-2.163,Math.PI,-.09],[.509,1.94,0,-.294]]){
  const rot=[tilt,turn,0,'YXZ'];
  parts.box(mats.black,[0,y,z],[.536,.128,.018],.006,rot);
  parts.add(new T.PlaneGeometry(.52,.112),plates,[0,y,z+Math.sign(z)*.010],rot);
 }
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
 for(const s of [-1,1]){
  tail(parts,mats,s);hatch(parts,mats,s);grille(parts,mats,s);
  parts.add(new T.SphereGeometry(1,12,6).scale(.011,.016,.034),mats.alloy,[s*.817,.755,-.854]);
  const arc=Array.from({length:25},(_,i)=>-.32+i*(Math.PI+.64)/24);
  const front=x=>arc.map(a=>[s*x,.313+.39*Math.sin(a),-1.2555+.387*Math.cos(a)]);
  parts.strip(mats.floor,front(.742),front(.46));
  for(const z of [-1.2555,1.2555])parts.box(mats.floor,[s*.31,.465,z],[.35,.44,.78]);
  // The rear liner follows the rolled arch lip, then runs down the
  // inside of the bumper. A circular liner exposed silver bodywork.
  const lip=[[771,218,1594],[792,320,1596],[790,406,1589],[800,462,1568],
   [811,536,1534],[818,591,1497],[825,631,1430],[830,667,1339],[834,674,1220],
   [836,648,1101],[834,596,1018],[829,518,961],[824,421,926],[821,370,917],
   [816,318,912],[815,247,907],[815,206,908]];
  const liner=inside=>lip.map(([x,y,z])=>[s*(inside?.46:(x+3)*.001),y*.001,z*.001]);
  parts.strip(mats.floor,liner(false),liner(true));
 }
 parts.box(mats.floor,[0,.256,1.32],[1.23,.112,.95]);
 parts.rod(mats.dark,[-.69,.251,1.25],[.69,.251,1.25],.045,10);
 // Fuel flap on the right quarter. The panel curves in both directions.
 const flap=Array.from({length:28},(_,i)=>{
  const a=2*Math.PI*i/28,y=.073*Math.sin(a),z=.074*Math.cos(a);
  return new T.Vector3(.8045-.213*y-.059*z-.35*y*y-.18*z*z,.82+y,1.32+z);
 });
 parts.add(new T.TubeGeometry(new T.CatmullRomCurve3(flap,true),28,.0017,4,true),mats.black);
 lettering(parts,mats);
 golfBumper(parts,mats,panel);
 top.rod(mats.black,[0,1.426,1.27],[0,1.718,1.61],.0045,6);
 top.box(mats.black,[0,1.43,1.27],[.045,.032,.07],.012);
 golfWiper(top,mats);
 golfReflectors(parts,lights,detail.grid<1);
 parts.finish();top.finish();
}
