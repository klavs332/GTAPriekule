import {sports,buildSports,sportsWheel} from './sports.js';
import * as T from 'three';
import {atOnce} from './steps.js';
import {INCHES} from './tuning.js';
import {rimSize} from './rim-size.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {assembly,contactShadow,enamel,lacquer,paintedLabel,plain,plate} from './car.js';
import {detail,coachwork,deckGeometry,deckHeight,roofGrid,shell,wallGeometry} from './bodywork.js';

import {light,ultra} from './device.js';
import {tachometer} from './specs.js';
import {golfWheel,golfWheelFinish} from './golf-wheels.js';
import {castWheels,resurface} from './cast-wheels.js';
import {simplify,tuckedIn} from './plain-car.js';
import {golfCaliper} from './golf-brakes.js';
import {e46Interior} from './bmw-interior.js';
import {bmwTyres,finishRubber} from './bmw-tyres.js';
import {finish} from './car-finish.js';
import {winter} from './season.js';
import {snowOnPaint} from './car-snow.js';
import {golfFinish,golfTrim} from './golf-body.js';
import {importedBody,golfPanels} from './imported.js';
import {buildBora} from './bora.js';
import {buildGolf3} from './golf3.js';
import {buildTurquoise} from './golf3-turquoise.js';
import {civicBody,buildCivic,civicWheel} from './civic.js';
import {getzDash} from './dash-simple.js';
import {buildGetz} from './getz.js';
import {buildVespa} from './vespa.js';
import {buildTT} from './tt.js';
import {buildB6} from './passat-b6.js';
import {buildE39} from './bmw-e39.js';
import {buildZigulis,zigulisColor} from './zigulis.js';
import {buildTwingo,twingoColor} from './twingo.js';
import {buildE36,e36Color} from './e36.js';
import {buildE46t} from './e46t.js';
import {buildE90} from './e90.js';
import {buildM4,m4Color} from './m4.js';
import {buildM5e60,m5e60Color} from './m5e60.js';
import {buildG63,g63Color} from './g63.js';
import {buildE91} from './touring.js';
import {avus,s4Body,s4Deck,s4Emblem,s4Roof,s4Side,s4Trim,s4Wall} from './audi-s4.js';
import {a4Body,buildAvant} from './audi-a4.js';
import {a4Interior,audi80Interior,s4Interior,superbInterior,fabiaInterior} from './audi-interior.js';
import {audi80Body,audi80Deck,audi80Emblem,audi80Roof,audi80Side,audi80Trim,audi80Wall,audi80Wheel} from './audi80.js';
import {audi80rBody,audi80rDeck,audi80rRoof,audi80rSide,audi80rTrim,audi80rWall,audi80rWheel} from './audi80r.js';
import {vwDash} from './dash-vw.js';
import {buildPassat,passatLook} from './passat.js';
import {fabiaBody,fabiaDeck,fabiaEmblem,fabiaRoof,fabiaSide,fabiaTrim,fabiaWall,fabiaWheel} from './fabia.js';
import {superbBody,superbDeck,superbEmblem,superbRoof,superbSide,superbTrim,superbWall,superbWheel} from './superb.js';
import {fitVehicle,models} from './vehicle-fit.js';
import {paints} from './paints.js';
import {underglow} from './underglow.js';
import {rusty,rotten} from './rust.js';
import {bumperEnds} from './bumpers.js';
import {fitKit} from './bodykits.js';
import {dress} from './livery.js';
import {stick} from './sticker-paint.js';

const pi=Math.PI,clamp=T.MathUtils.clamp;
// Round parts of the simplified model need far fewer sides.
const sides=n=>detail.grid<1?Math.max(6,Math.round(n*.3)):n;
export const garage=[
 {id:'bmw',name:'BMW E46',detail:'Aizmugures piedziņa'},
 {id:'golf',name:'VW Golf 4 R32',detail:'Hečbeks · 3,2 VR6 benzīns · 241 ZS · 4Motion'},
 {id:'zigulis',name:'VAZ-21011 Žigulis',detail:'Dzeltens sedans · 1,3 l benzīns · 75 ZS · aizmugures piedziņa',color:zigulisColor,plate:'VAZ 2101'},
 {id:'twingo',name:'Renault Twingo',detail:'Zils hečbeks · 1,2 l benzīns · 54 ZS',color:twingoColor,plate:'TWINGO'},
 {id:'golf3',name:'VW Golf 3',detail:'Tirkīzzaļš hečbeks · 1.9 TDI · 90 ZS',color:'#009478',plate:'GOLF 3'},
 {id:'golf3t',name:'VW Golf 3',detail:'Tirkīzzaļš ar pelēkām arkām · 1.9 TDI',color:'#009478',plate:'GOLFS 3'},
 {id:'bora',name:'VW Bora',detail:'Melns sedans · 1.9 TDI · nosēdināts',color:'#0b0c0e',plate:'BORA'},
 {id:'s4',name:'Audi S4 B5 Avant',detail:'Universālis · 2,7 V6 biturbo · quattro',color:s4Body.color,plate:s4Body.plate},
 {id:'audi80',name:'Audi 80 quattro',detail:'Ķiršsarkans sedans · 2,3 benzīns · 133 ZS · quattro',color:audi80Body.color,plate:audi80Body.plate},
 {id:'passat',name:'VW Passat B5.5',detail:'Sudraba sedans · 1.8 T · 150 ZS',color:passatLook.color,plate:passatLook.plate},
 {id:'b6',name:'VW Passat B6',detail:'Sarūsējis universālis · 2.0 TDI · 140 ZS',color:'#7d858c',plate:'RŪSA'},
 {id:'a4',name:'Audi A4 B6 Avant quattro',detail:'Universālis · 2,5 TDI V6 · 195 ZS · quattro',color:a4Body.color,plate:a4Body.plate},
 {id:'tt',name:'Audi TT 1.8T',detail:'Kupeja · 1,8 turbo · 230 ZS · quattro',color:'#8f959b',plate:'TT 1.8T'},
 {id:'superb',name:'Škoda Superb',detail:'2.0 TSI · 400 ZS · 4x4',color:superbBody.color,plate:superbBody.plate},
 {id:'e36ti',name:'BMW E36 318ti Compact',detail:'Trīsdurvju hečbeks · 1,8 iS · 140 ZS · aizmugures piedziņa',color:'#b51b20',plate:'IS 318'},
 {id:'e36',name:'BMW 328i E36',detail:'Violets sedans · 2,8 l rindas sešnieks · 193 ZS · aizmugures piedziņa',color:e36Color,plate:'BMW 328'},
 {id:'e39',name:'BMW 540i E39',detail:'Sedans · 4,4 l V8 · aizmugures piedziņa',color:'#12382d',plate:'BMW 540'},
 {id:'e90',name:'BMW E90 335d',detail:'Sedans · 3,0 dīzelis ar divām turbīnām · 377 ZS · aizmugures piedziņa',color:'#3a4047',plate:'E90 335D'},
 {id:'m4',name:'BMW M4 F82',detail:'Kupeja · 3,0 l rindas sešnieks ar divām turbīnām · 431 ZS · aizmugures piedziņa',color:m4Color,plate:'BMW M4'},
 {id:'m5e60',name:'BMW M5 E60',detail:'Sedans · 5,0 l V10 · 507 ZS · aizmugures piedziņa',color:m5e60Color,plate:'BMW M5'},
 {id:'g63',name:'Mercedes-Benz G63 Brabus',detail:'Apvidus auto · 4,0 l V8 ar divām turbīnām · 800 ZS · pilnpiedziņa',color:g63Color,plate:'BRABUS'},
 {id:'xc60',name:'Volvo XC60 D4',detail:'2,0 l dīzelis · priekšpiedziņa'},
 {id:'e91',name:'BMW E91',detail:'Universālis · aizmugures piedziņa',color:'#5d6a72',plate:'E91 320D'},
 {id:'e91d',name:'BMW E91 330d',detail:'Universālis · 3,0 l rindas sešnieks, dīzelis · 231 ZS · aizmugures piedziņa',color:'#858b97',plate:'E91 330D'},
 {id:'e46t',name:'BMW E46 Touring',detail:'Melns universālis · aizmugures piedziņa',color:'#0b0c0e',plate:'TOURING'},
 {id:'cls500',name:'Mercedes-Benz CLS 500',detail:'C219 · 5,0 l V8 · benzīns'},
 {id:'gc8',name:'Subaru Impreza WRX STI GC8',detail:'2,0 Turbo H4 · 280 ZS · pilnpiedziņa',color:sports.gc8.color,plate:sports.gc8.plate},
 {id:'gsx',name:'Mitsubishi Eclipse GSX',detail:'2,0 Turbo · 213 ZS · pilnpiedziņa',color:sports.gsx.color,plate:sports.gsx.plate},
 {id:'c5',name:'Chevrolet Corvette Z06 C5',detail:'5,7 V8 · 411 ZS · aizmugures piedziņa',color:sports.c5.color,plate:sports.c5.plate},
 {id:'civic',name:'Honda Civic EG6 VTi',detail:'Hečbeks · 1,6 DOHC VTEC · 160 ZS · priekšpiedziņa',color:civicBody.color,plate:civicBody.plate},
 {id:'t5',name:'VW T5 Doka',detail:'2,0 TDI · krava · kabīne +30 cm'}
];
// Stable identifiers let the offline viewer open the same finish in town.
export const bmwPaints=paints.slice(0,4);

// Dimensions follow the factory length, width, height and wheelbase:
// E46 saloon 4.471 x 1.739 x 1.415 / 2.725, Golf 4 4.149 x 1.735 x 1.444 / 2.511.
const step=T.MathUtils.smoothstep;
const bmw={
 // Where the number plates of the finished model go: height, z, turn, tilt.
 plates:[[.431,-2.085,pi,-.012],[.763,2.26,0,-.091]],
 color:bmwPaints[0].color,flake:.35,coat:.085,shine:800,crease:.80,dome:.017,fold:[.33,.26],lip:.05,crown:6,nose:.42,flare:.021,plate:'BEMBIS',dial:260,axles:[-1.3625,1.3625],radius:.32,arch:.36,track:.744,
 plan:[[0,-2.11],[.35,-2.095],[.6,-2.045],[.735,-1.95],[.812,-1.79],[.848,-1.45],[.86,-1],[.8665,-.2],[.866,.6],[.858,1.3],[.84,1.8],[.795,2.12],[.70,2.275],[.5,2.335],[.25,2.356],[0,2.36]],
 front:[[.16,.075],[.23,.012],[.33,0],[.52,0],[.555,.03],[.62,.042],[.735,.082]],
 side:[[.16,.055],[.235,.03],[.27,.012],[.42,.008],[.56,0],[.68,.006],[.775,.012],[.80,.002],[.822,.013],[.88,.024],[.97,.042]],
 rear:[[.16,.09],[.25,.03],[.30,.012],[.37,.004],[.585,0],[.625,.036],[.8,.038],[.94,.052],[1.02,.062]],
 shoulder:[[-2.11,.722],[-1.93,.734],[-1.8,.760],[-1.5,.826],[-1,.888],[-.7,.905],[-.4,.908],[.3,.92],[1.2,.950],[1.75,.992],[2.05,1.006],[2.25,1.006],[2.36,1.0]],
 deck:[[-2.11,.722],[-2.0,.782],[-1.8,.846],[-1.5,.9],[-1.2,.938],[-.9,.968],[-.5,.99],[1.5,1.03],[1.9,1.032],[2.15,1.032],[2.25,1.042],[2.31,1.04],[2.36,1.0]],
 sill:[[-2.1,.185],[-1.7,.2],[1.7,.2],[2.36,.27]],lean:.54,cowl:-.60,boot:1.42,
 silhouette:[[-.98,.955,-.72,.905],[-.62,1.15,-.44,1.11],[-.29,1.335,-.15,1.302],[-.07,1.388,.05,1.348],[.33,1.415,.35,1.375],[.74,1.404,.72,1.364],[1.05,1.354,.99,1.316],[1.35,1.222,1.26,1.188],[1.63,1.066,1.54,1.04],[1.80,1.012,1.78,.968]],
 // The kidneys stand on a raised centre that runs into the bonnet; the plate sits in a hollow of the boot lid.
 relief(x,z,y){
  if(z<-1.9)return .012*(1-step(x,.31,.40))*step(y,.52,.56);
  if(z>2.2)return -.012*(1-step(x,.33,.42))*step(y,.645,.675)*(1-step(y,.835,.85));
  return 0;
 }
};
const golf={
 color:'#acb6c0',plate:'GOLFS',dial:300,axles:[-1.2555,1.2555],radius:.317,arch:.361,track:.75
};

// The maker's badge fills the left half of one small picture, the chrome lettering the right half.
const emblem=(draw,...words)=>{
 const m=paintedLabel(512,256,g=>{
  g.clearRect(0,0,512,256);
  g.font='bold 92px Arial';g.textAlign='center';g.textBaseline='middle';
  words.forEach((w,i)=>{g.fillStyle='#4e565c';g.fillText(w,386,68+i*122,236);g.fillStyle='#dfe5e8';g.fillText(w,384,64+i*122,236)});
  g.translate(128,128);draw(g,(r,c)=>{g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,2*pi);g.fill()});
 });
 m.transparent=true;m.side=T.DoubleSide;return m;
};
const roundel=(word='330d')=>emblem((g,disc)=>{
 disc(127,'#d6dade');disc(119,'#0b0d12');disc(76,'#d6dade');
 for(let i=0;i<4;i++){g.fillStyle=i%2?'#f7f9fa':'#1d86d1';g.beginPath();g.moveTo(0,0);g.arc(0,0,70,pi+i*pi/2,pi+(i+1)*pi/2);g.fill()}
 g.fillStyle='#fff';g.font='bold 40px Arial';
 for(const [c,a] of [['B',-.62],['M',0],['W',.62]]){g.save();g.rotate(a);g.fillText(c,0,-97);g.restore()}
},word);
const vw=(...words)=>emblem((g,disc)=>{
 disc(127,'#e8ecef');disc(108,'#14181d');
 g.strokeStyle='#eef1f3';g.lineWidth=19;g.lineJoin='miter';
 g.beginPath();g.arc(0,0,108,0,2*pi);g.clip();
 g.beginPath();g.moveTo(-50,-104);g.lineTo(0,-6);g.lineTo(50,-104);g.stroke();
 g.beginPath();g.moveTo(-100,-52);g.lineTo(-48,88);g.lineTo(0,-2);g.lineTo(48,88);g.lineTo(100,-52);g.stroke();
},...words);
const badge=[0,0,.5,1],upper=[.52,.52,.98,.98];
/** Round badge geometry reading the left half of the emblem picture. */
const medal=(r,n)=>{const g=new T.CircleGeometry(r,n),uv=g.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)/2);return g};

/** E91 18-inch casting. Each pair of spokes rises from one foot in the hub
 * and fans out to meet the turned lip. The sides of the spokes return into the barrel. */
function*touringWheel(wheel,side,mats){
 const {alloy,dark,chrome}=mats,low=detail.grid<1,n=low?32:56;
 const ring=(m,profile)=>wheel.add(new T.LatheGeometry(profile.map(([r,d])=>new T.Vector2(r,side*d)),n),m,null,[0,0,-pi/2]);
 ring(mats.barrel,[[.222,.094],[.213,.06],[.209,-.08]]);
 ring(alloy,[[.237,.09],[.243,.104],[.238,.112],[.229,.11],[.224,.106],[.217,.088]]);
 ring(alloy,[[.028,.099],[.034,.099],[.038,.09],[.071,.09],[.078,.081],[.08,.054]]);
 wheel.add(new T.CylinderGeometry(.156,.156,.012,n),mats.disc,[side*.03,0,0],[0,0,pi/2]);
 wheel.add(new T.CylinderGeometry(.216,.216,.004,n),dark,[side*.012,0,0],[0,0,pi/2]);
 for(let i=0;i<5;i++){
  const a=2*pi*i/5,c=Math.cos(a),s=Math.sin(a);
  for(const branch of [-1,1]){
   const section=(r,inner,outer,x)=>{
    const point=(w,d)=>[side*(x-d),r*c-branch*w*s,r*s+branch*w*c];
    return [point(inner,.029),point(inner,.005),point(inner+.004,0),point(outer-.005,.002),point(outer,.008),point(outer,.032)];
   };
   const rows=[section(.053,0,.029,.089),section(.085,.003,.03,.097),section(.175,.02,.049,.113),section(.221,.029,.069,.106)];
   for(let j=1;j<rows.length;j++)wheel.strip(alloy,rows[j-1],rows[j]);
  }
  yield;
  const b=a+pi/5,y=.056*Math.cos(b),z=.056*Math.sin(b);
  wheel.add(new T.CircleGeometry(.012,low?8:16),dark,[side*.091,y,z],[0,side*pi/2,0]);
  if(!low)wheel.add(new T.CylinderGeometry(.0075,.0075,.008,6),chrome,[side*.092,y,z],[0,0,pi/2]);
 }
 wheel.add(medal(.03,sides(36)),mats.emblem,[side*.1,0,0],[0,side*pi/2,0]);
}

/** Leaning at full lock would push the tyre through the wing. That part is hidden: outboard of the liner and beyond the arch. */
function tucked(material,spec,chassis){
 const into={value:new T.Matrix4()};
 tuckedIn(material,{into,arches:{value:new T.Vector4(...spec.axles,spec.radius+.006,spec.arch)}});
 material.userData.follow=()=>into.value.copy(chassis.matrixWorld).invert();
 return material;
}

// The simplified wheels made so far, as [geometry,name of the material,mesh]: cars of a kind differ only in their paint.
const spare=new Map();
function*wheelAt(parent,kind,side,z,spec,mats,own){
 const pivot=new T.Group();parent.add(pivot);pivot.position.set(side*(z>0?spec.rearTrack??spec.track:spec.track),spec.radius,z);
 const wheel=assembly(pivot);
 if(!spare.has(own))spare.set(own,new Map());
 const made=spare.get(own),key=[kind,side,z<0,detail.grid].join(),same=detail.grid<1&&made.get(key),known=same&&same.every(([,role])=>mats[role])?same:null;
 if(known)pivot.position.y=own?.whole||.313;
 else if(kind==='golf'){
  pivot.position.y=.313;
  yield*golfWheel(wheel,side,z,mats);
 }else if(own?.whole){
  pivot.position.y=own.whole;yield*own(wheel,side,mats,z);
 }else{
  // The E91 keeps its own casting, with matching 18-inch tyres on both axles.
  pivot.position.y=.313;
  const {tyre,tread}=bmwTyres(false,1),rotation=[0,side<0?pi:0,0];
  wheel.add(tyre,mats.rubber,null,rotation);
  wheel.add(tread,mats.tread,null,rotation);
  yield*own(wheel,side,mats);
 }
 yield;
 // The carrier steers with the knuckle but never spins with the wheel.
 if(kind==='golf'){
  if(!mats.caliper){
   mats.caliper=enamel(0xffffff,44,0x272324);
   mats.caliper.vertexColors=true;mats.caliper.defines={NO_SNOW:1};
  }
  const brake=new T.Mesh(golfCaliper(side,z<0,detail.grid<1),mats.caliper);
  brake.name='Golf caliper';brake.receiveShadow=true;pivot.add(brake);
 }else if(own?.caliper)pivot.add(own.caliper(side,z,mats));
 else{
  const caliper=assembly(pivot);
  caliper.box(mats.barrel,[side*.045,.02,z<0?.125:-.125],[.05,.12,.05],.012);caliper.finish();
 }
 const rolling=yield*wheel.steps();
 if(known)for(const [geometry,role,like] of known){
  const o=new T.Mesh(geometry.clone(),mats[role]);o.name=like.name;o.castShadow=like.castShadow;o.receiveShadow=like.receiveShadow;rolling.add(o);
 }else{
  if(kind!=='golf')for(const o of rolling.children)if(o.material===mats.alloy){yield*resurface(o.geometry);yield}
  const list=detail.grid<1&&rolling.children.map(o=>[o.geometry.clone(),Object.keys(mats).find(role=>mats[role]===o.material),{name:o.name,castShadow:o.castShadow,receiveShadow:o.receiveShadow}]);
  if(list&&list.every(([,role])=>role))made.set(key,list);
 }
 for(const o of rolling.children)if(o.material.userData.follow)o.onBeforeRender=o.material.userData.follow;
 yield;return {pivot,rolling,front:z<0};
}

// Cars drawn from a plan outline instead of a finished model, each from its own file. Those with a
// `cabin` of their own are front-driven petrol cars with their own badges and wheels as well.
const eighty={cabin:audi80Interior,emblem:()=>audi80Emblem(paintedLabel)};
const drawn={
 ...Object.fromEntries(Object.entries(sports).map(([id,spec])=>[id,{name:garage.find(g=>g.id===id).name,spec,seat:0x343338,bolster:0x272732,wheel:sportsWheel(id),
  cabin:(parent,spec,{paint})=>getzDash(parent,spec,{paint,badge:id,redline:id==='gc8'?7550:id==='gsx'?7040:7100,civic:true})}])),
 civic:{name:'Honda Civic EG6',spec:civicBody,seat:0x363539,bolster:0x232327,wheel:civicWheel,
  cabin:(parent,spec,{paint})=>getzDash(parent,spec,{paint,redline:8200,civic:true})},
 audi80:{...eighty,name:'Audi 80 quattro',spec:audi80Body,wall:audi80Wall,deck:audi80Deck,side:audi80Side,roof:audi80Roof,trim:audi80Trim,seat:0x3f4144,bolster:0x26282b,wheel:audi80Wheel},
 // Only the boss of the Līgo track drives it, so it is never in the garage.
 audi80r:{...eighty,name:'Audi 80 rallijkross',spec:audi80rBody,wall:audi80rWall,deck:audi80rDeck,side:audi80rSide,roof:audi80rRoof,trim:audi80rTrim,seat:0x1c1d1f,bolster:0x26282b,wheel:audi80rWheel},
 a4:{name:'Audi A4 B6 Avant',spec:a4Body,seat:0x343338,bolster:0x19191c,
  cabin:a4Interior,emblem:()=>audi80Emblem(paintedLabel,'A4'),wheel:avus},
 s4:{name:'Audi S4 Avant',spec:s4Body,wall:s4Wall,deck:s4Deck,side:s4Side,roof:s4Roof,trim:s4Trim,seat:0x4b4e52,bolster:0x191a1c,
  cabin:s4Interior,emblem:()=>s4Emblem(paintedLabel),wheel:avus},
 fabia:{name:'Škoda Fabia',spec:fabiaBody,wall:fabiaWall,deck:fabiaDeck,side:fabiaSide,roof:fabiaRoof,trim:fabiaTrim,seat:0x424650,bolster:0x292c33,
  cabin:fabiaInterior,emblem:()=>fabiaEmblem(paintedLabel),wheel:fabiaWheel},
 superb:{name:'Škoda Superb',spec:superbBody,wall:superbWall,deck:superbDeck,side:superbSide,roof:superbRoof,trim:superbTrim,seat:0x35383c,bolster:0x222427,
  cabin:superbInterior,emblem:()=>superbEmblem(paintedLabel),wheel:superbWheel}
};
// Painted panels are shared by all remote cars of a kind.
const shared=new Map();
// The simplified bodies drawn so far: cars of a kind differ only in their paint. Each car gets copies, which it may dent.
const hulls=new Map();
function*hullOf(kind,spec){
 const key=[kind,!!spec.patrol,detail.grid].join();let made=hulls.get(key);
 if(!made){
  const body=shell(spec);
  yield;const wall=wallGeometry(body);yield;const front=deckGeometry(body,-3,spec.cowl);yield;const back=deckGeometry(body,spec.boot,3);yield;
  made={body,wall,decks:[front,back],roof:roofGrid(body)};yield;
  if(detail.grid<1)hulls.set(key,made);
 }
 return made;
}
// `touring` is a car from `drawn`: BMW fittings on a body of its own, unless it brings them along.
function*build(kind,remote=false,{color,plate:number,kit,patrol=false}={}){
 const touring=drawn[kind],own=kind;
 const e46=kind==='bmw';
 const model=!touring;if(touring)kind='bmw';
 const spec={...touring?touring.spec:kind==='bmw'?bmw:golf,drive:kind==='golf'||touring?.cabin?'front':'rear',revs:touring?.cabin&&own!=='a4'?8000:6000,patrol}; // `patrol`: the Superb with its livery and blue lights
 if(color!=null)spec.color='#'+new T.Color(color).getHexString();
 if(number)spec.plate=number;
 const art=(name,draw)=>{
  if(!remote)return draw();
  const key=(touring?own:kind)+spec.color+(patrol?'patrol':'')+name;
  if(!shared.has(key)){const maps=draw();for(const m of maps)m.userData.shared=true;shared.set(key,maps)}
  return shared.get(key);
 };
 const sport=sports[own],eg=own==='civic',avant=own==='a4'||eg||sport;
 if(eg)spec.revs=10000;
 if(kind==='golf')spec.revs=tachometer('golf').top;
 const hull=model||avant?null:yield*hullOf(own,spec),body=hull?{...hull.body,spec}:kind==='golf'||avant?null:shell(spec);
 const group=new T.Group();group.name=touring?touring.name:kind==='bmw'?'BMW E46':'VW Golf 4';
 const lights={value:new T.Vector3(.25,0,0)};
 const street=kind==='golf'&&detail.grid===1?{townView:{value:null},useTownView:{value:false}}:null;
 const opaque=(tex,arches)=>coachwork(tex,{shine:spec.shine,arches,lights});
 // Everything on the springs leans together. The wheels and the ground shadow stay outside.
 const chassis=new T.Group();group.add(chassis);
 const outside=new T.Group();chassis.add(outside);
 const add=(geometry,material,parent=outside,shadow=true)=>{
  const mesh=new T.Mesh(geometry,material);mesh.castShadow=shadow;mesh.receiveShadow=ultra;mesh.userData.hull=shadow;parent.add(mesh);return mesh;
 };
 if(hull){
  add(hull.wall.clone(),opaque(art('wall',()=>touring.wall(body,kind)),[...spec.axles,spec.radius+.006,spec.arch]));yield;
  const deckMat=opaque(art('deck',()=>touring.deck(body,kind)));for(const g of hull.decks)add(g.clone(),deckMat);yield;
 }
 // Glasshouse and its contents are swapped for the detailed cockpit in the driver's view.
 const cabin=new T.Group();chassis.add(cabin);
 const roof=hull&&{...hull.roof,top:hull.roof.top.clone(),sides:hull.roof.sides.map(g=>g.clone())};
 if(roof){
 const {top,sides:flanks,n}=roof,roofTex=art('roof',()=>touring.roof(body,kind,n));yield;
 const sideTex=art('side',()=>touring.side(body,kind));yield;
 for(const [g,tex] of [[top,roofTex],...flanks.map(g=>[g,sideTex])]){
  add(g,opaque(tex),cabin);
  const pane=add(g,coachwork(tex,{glass:true,lights}),cabin,false);pane.renderOrder=3;
 }}
 const noSnow=m=>{m.defines={...m.defines,NO_SNOW:1};return m};
 const paint=noSnow(kind==='golf'?enamel(spec.color,410,0x303030):finish(enamel(spec.color,460,0x303030),'paint'));
 paint.userData.body='paint';
 const mats={paint,
  rubber:tucked(noSnow(enamel(0x141516,8,0x111111)),spec,chassis),tread:tucked(noSnow(enamel(0x0b0c0d,6,0x080808)),spec,chassis),dark:noSnow(enamel(0x0b0c0d,6,0x080808)),
  black:noSnow(enamel(kind==='bmw'?0x0b0d13:0x1b1d1f,kind==='bmw'?12:22,kind==='bmw'?0x121212:0x303030)),
  alloy:noSnow(enamel(kind==='bmw'?0x8f9395:0x8b8f91,55,0x9a9a9a)),steel:noSnow(enamel(0x5c6063,30,0x555555)),
  chrome:noSnow(lacquer(0xcfd5da)),emblem:touring?.emblem?touring.emblem():kind==='bmw'?roundel(spec.badge):vw('GOLF','R32'),
  seat:noSnow(enamel(touring?touring.seat:e46?0x28272a:0x2d3034,10,0x1a1a1a)),trim:noSnow(enamel(0x1a1c1f,10,0x151515)),
  barrel:noSnow(enamel(kind==='bmw'?0x25282a:0x4b4e50,14,0x222222)),disc:noSnow(enamel(kind==='bmw'?0x1d1f21:0x2c2f31,16,0x1c1c1c)),
  bolster:noSnow(enamel(touring?touring.bolster:e46?0x212123:0x232629,10,0x151515)),frame:noSnow(lacquer(0x9da5aa)),gloss:noSnow(lacquer(0x070a14)),mirror:noSnow(enamel(0x46525a,70,0x808080)),
  floor:plain(0x070809),orange:plain(0xe08a20),...touring&&{rail:noSnow(enamel(0x8d959a,60,0x9a9a9a)),tailstrip:noSnow(enamel(0x8a0d14,40,0x552222))}
 };
 yield;
 if(kind==='golf'){golfFinish(mats,street,lights);yield;golfWheelFinish(mats);yield}
 if(touring){
  for(const [m,role] of [[mats.rubber,'tyre'],[mats.tread,'tread']]){
   m.color.set(0x484b4e);finish(m,'rubber');finishRubber(m,role,1);
  }
  finish(mats.alloy,'alloy');finish(mats.disc,'rotor');
  if(ultra&&!touring.cabin)finish(mats.mirror,'mirror'); // the Audi and the Škoda do it themselves
 }
 let illuminate;
 if(sport)illuminate=yield*buildSports(own,{outside,cabin,spec,lod:detail.grid<1?1:0,mats,lights,tucked:m=>tucked(m,spec,chassis)});
 else if(eg)illuminate=yield*buildCivic({kit,outside,cabin,spec,lod:detail.grid<1?1:0,mats});
 else if(avant)illuminate=yield*buildAvant({outside,cabin,spec,lod:detail.grid<1?1:0,mats,kit});
 else if(touring){
 const {surf,sz,length:L}=body;
 const parts=assembly(outside),over=assembly(cabin),{box,strip}=parts; // `over`: on the roof, away in the driver's view
 const at=(s,y,off,sign)=>{const p=surf(s,y,off);return [sign*p[0],p[1],p[2]]};
 /** Raised moulding with a rounded face, following the body between two outline distances. */
 function band(mat,s0,s1,y0,y1,off,sign,rise=0){
  const rows=[[0,-.004],[.12,off*.8],[.5,off],[.88,off*.8],[1,-.004]],m=Math.max(4,Math.ceil((s1-s0)/.05));
  const line=([v,o])=>Array.from({length:m+1},(_,i)=>{const f=i/m,end=Math.min(1,Math.min(s0<.02?1:f,s1>L-.03?1:1-f)*m);
   return at(s0+(s1-s0)*f,y0+(y1-y0)*v+rise*f,o*(end===0?-.2:end),sign)});
  const lines=rows.map(line);
  for(let i=1;i<lines.length;i++)strip(mat,lines[i-1],lines[i]);
 }
 /** Mirror housing: a rounded box, full at the car's side and slimmer outwards, cut flat behind for the glass. */
 function pod(mat,at,[a,b,c],turn,sign,taper){
  const g=new T.SphereGeometry(1,sides(24)+4,sides(16)+4),p=g.getAttribute('position'),sq=(v,e)=>Math.sign(v)*Math.abs(v)**e;
  for(let i=0;i<p.count;i++){
   const x=sq(p.getX(i),.62),y=sq(p.getY(i),.66),z=p.getZ(i)*(p.getZ(i)>0?1.7:1);
   p.setXYZ(i,x*a,(y+.12*x*sign)*b*(1-taper*x*sign),Math.min(z,.38)*c);
  }
  g.computeVertexNormals();parts.add(g,mat,at,[0,turn,0]);
 }
 function tube(mat,list,r,sign,close=false,off=0){
  const c=new T.CatmullRomCurve3(list.map(([s,y])=>new T.Vector3(...at(s,y,off,sign))),close,'centripetal');
  parts.add(new T.TubeGeometry(c,list.length*(detail.grid<1?3:7),r,detail.grid<1?4:7,close),mat);
 }
 function decal(mat,rear,x,y,w,h,off,[u0,v0,u1,v1]=[0,0,1,1]){
  const pos=[],uv=[],tri=(a,b,c)=>{for(const [u,v] of [a,b,c]){
   const X=x+(u-.5)*w*(rear?1:-1),p=at(rear?L-Math.abs(X):Math.abs(X),y+(v-.5)*h,off,Math.sign(X)||1);
   pos.push(...p);uv.push(u0+(u1-u0)*u,v0+(v1-v0)*v);
  }};
  // Several rows, because the nose and tail are curved from top to bottom as well.
  const rows=h>.1&&detail.grid===1?4:2;
  for(let i=0;i<10;i++)for(let j=0;j<rows;j++){const a=i/10,b=(i+1)/10,c=j/rows,d=(j+1)/rows;tri([a,c],[b,c],[b,d]);tri([a,c],[b,d],[a,d])}
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();parts.add(g,mat);
 }
 const plateMat=plate(spec.plate);
 for(const sign of [-1,1]){
  // Wheel arch lips and liners.
  for(const axle of spec.axles){
   const y0=spec.radius+.006,lip=[],liner=[];
   for(let i=0;i<=26;i++){
    const a=-.28+(pi+.56)*i/26,z=axle+spec.arch*Math.cos(a),y=y0+spec.arch*Math.sin(a);
    if(y<.2)continue;
    lip.push(at(sz(z),y,-.004,sign));liner.push([sign*.45,y,z]);
   }
   strip(mats.floor,lip,liner);
   parts.add(new T.TubeGeometry(new T.CatmullRomCurve3(lip.map(p=>new T.Vector3(...p))),sides(44),.0085,detail.grid<1?4:6),paint);
  }
  for(const axle of spec.axles)box(mats.floor,[sign*.44,.45,axle],[.03,.56,.8]);
  yield;
 }
 box(mats.floor,[0,.225,0],[1.5,.06,2*spec.axles[1]-.72]);
 box(mats.floor,[0,.3,spec.axles[0]-.1],[.82,.2,1.1]);box(mats.floor,[0,.32,spec.axles[1]+.05],[.82,.22,1.1]);
 yield*touring.trim({T,kit,lights,parts,mats,body,band,tube,pod,decal,plate:plateMat,roofEdge:roof.edge,roofPoint:roof.point,badge,upper,sides,medal,deckHeight,RoundedBoxGeometry,over,label:paintedLabel});
 yield*parts.steps();yield*over.steps();
 }else if(kind==='golf'){
  yield*golfTrim({outside,cabin,mats,lights,number:spec.plate});
 }
 yield;
 // Seats, belts line and dash seen through the windows.
 if(!avant||eg){
 const inside=assembly(cabin);
 for(const x of [-.37,.37]){
  inside.box(mats.seat,[x,.62,.12],[.5,.17,.5],.06);
  inside.box(mats.seat,[x,.87,.40],[.4,.56,.13],.055,[.2,0,0]);
  for(const s of [-1,1])inside.box(mats.bolster,[x+s*.215,.86,.375],[.07,.5,.17],.03,[.2,0,0]);
  inside.box(mats.bolster,[x,1.225,.475],[.25,.15,.085],.036,[.12,0,0]);
  inside.box(mats.seat,[x,1.19,1.18],[.22,.11,.08],.034);
  yield;
 }
 // The rear bench stays above the wheel housings.
 inside.box(mats.bolster,[0,.77,.92],[1.3,.12,.48],.05);inside.box(mats.bolster,[0,.95,1.2],[1.3,.43,.14],.06,[.28,0,0]);
 inside.box(mats.trim,model?[0,.81,-.47]:[0,.86,-.52],[1.42,.2,.42],.07);inside.box(mats.trim,[0,.55,.2],[.22,.3,1.2],.04);
 for(const s of [-1,1])inside.box(mats.trim,[s*(eg?.675:model?.69:spec.doorX??.775),model?.68:.70,.25],[.04,model?.40:.46,1.9],.015);
 inside.box(mats.trim,[0,.965,1.44],[1.3,.02,.36],.008);
 if(e46){
  // Low-detail counterparts of the driver's controls seen through the glass.
  inside.add(new T.TorusGeometry(.185,.019,8,36),mats.trim,[-.355,.842,-.05],[-.23,0,0]);
  inside.box(mats.trim,[-.355,.842,-.05],[.347,.054,.03],.012,[-.23,0,0]);
  inside.box(mats.trim,[-.355,.755,-.029],[.045,.173,.024],.01,[-.23,0,0]);
  inside.rod(mats.bolster,[-.355,.83,-.095],[-.355,.85,-.016],.068,20);
  inside.box(mats.trim,[.074,.744,-.245],[.282,.14,.08],.012);
  inside.box(mats.seat,[.074,.744,-.203],[.176,.099,.009]);
 }else{
  inside.add(new T.TorusGeometry(.178,.015,10,40),mats.trim,[-.355,.95,-.2],[-.35,0,0]);
  inside.box(mats.trim,[-.355,.945,-.205],[.2,.07,.03],.012,[-.35,0,0]);
 }
 inside.box(mats.trim,model?[0,1.2,-.1]:[0,1.265,-.2],[.22,.06,.02],.008);
 if(touring&&!eg){
  for(const [x,z,X,Z] of [[-.46,-.97,.18,-.90],[.2,-.985,.76,-.84]])inside.line(mats.dark,[[x,.985,z],[(x+X)/2,1.018,(z+Z)/2],[X,1.0,Z]],.008,6);
 }
 yield*inside.steps();
 }
 if(remote)return yield*complete(null);
 const dash=touring?.cabin?yield*touring.cabin(chassis,spec,{paint}):e46?yield*e46Interior(chassis,spec,{kind,paint}):
  yield*vwDash(chassis,spec,{paint,revs:spec.revs,redline:tachometer('golf').red});
 return yield*complete(dash);
 function*complete(dash){
 const lod=detail.grid<1?1:0;
 const finished=kind==='golf'?{model:yield*golfPanels({chassis,cabin,lod,mats}),mats,street}:
  model&&(yield*importedBody(kind,{spec,group,chassis,cabin,lights,lod,noSnow,tucked:m=>tucked(m,spec,chassis)}));
 const wheels=finished?.wheels??[];
 yield;
 if(!finished?.wheels)for(const s of [-1,1])for(const z of spec.axles)wheels.push(yield*wheelAt(group,kind,s,z,spec,mats,touring?.wheel));
 const extent=sport?sport.extent:eg?[-2.08,1.97]:avant?[-2.254,2.292]:kind==='golf'?[-2.15,1.98]:[spec.plan[1][1],spec.plan.at(-1)[1]];
 yield*contactShadow(group,extent,.87,finished?.model||spec);yield;
 // The hull and tyres make the whole shadow. Skipping the trim, lamps and seats
 // saves some forty draw calls a frame on integrated graphics.
 const tyres=new Set(wheels.flatMap(w=>{
  let best=null,size=0;
  w.pivot.traverse(o=>{if(!o.geometry)return;o.geometry.computeBoundingSphere();const r=o.geometry.boundingSphere.radius;if(r>size){size=r;best=o}});
  return best?[best]:[];
 }));
 group.traverse(o=>{if(o.isMesh)o.castShadow=o.userData.moves=!!o.userData.hull||tyres.has(o)});yield;
 return yield*finishCar({kind:own,low:lod,group,chassis,cabin,dash,wheels,lights,spec,rearView:eg?2.07:touring?2.45:kind==='bmw'?2.42:2.09,illuminate,paint:avant?paint.color:finished?.mats?.paint.color,street:finished?.street??street});
 }
}

const tipped=new T.Vector3();
/** Metres the coilovers leave under the lowest part, take away and add at most. */
const GROUND=.035,DROP=.12,LIFT=.18;
/** The lowest point of everything on the springs but the hidden dashboard, in metres over the road. */
function*underside(chassis,dash){
 let low=Infinity;const v=new T.Vector3();
 const walk=function*(o,into){
  if(o===dash)return;
  if(o!==chassis){o.updateMatrix();into=into.clone().multiply(o.matrix)}
  const at=o.isMesh&&!o.isInstancedMesh&&o.geometry.attributes.position;
  if(at)for(let i=0;i<at.count;i++)low=Math.min(low,v.fromBufferAttribute(at,i).applyMatrix4(into).y);
  if(at)yield;
  for(const child of o.children)yield*walk(child,into);
 };
 yield*walk(chassis,new T.Matrix4());return low;
}
/**
 * Rolls, pitches and heaves the sprung body about a point just above the road. `ride` is what the coilovers
 * add: {h} in metres and {under}, the lowest point at h=0. A lowered body never touches the road, however it leans.
 */
function leaner(chassis,ride,[front,rear],centre=.26){
 const reach=Math.max(-front,rear)+.8;
 return (roll=0,pitch=0,heave=0)=>{
  ride.pose=[roll,pitch,heave];
  if(ride.h<0)heave=Math.max(heave+ride.h,GROUND-.015-ride.under+Math.abs(roll)*.85+Math.abs(pitch)*reach);
  else heave+=ride.h;
  chassis.rotation.set(pitch,0,-roll);
  tipped.set(0,centre,0).applyEuler(chassis.rotation);
  chassis.position.set(-tipped.x,centre-tipped.y+heave,-tipped.z);
 };
}

function*finishCar({kind,low,group,chassis,cabin,dash,wheels,lights,illuminate,spec,rearView,paint,street,cockpit=new T.Vector3(-.355,1.145,.26)}){
 let rpm=850;
 const smear=yield*castWheels(wheels,kind,spec.radius,low),ride={h:0,to:0,under:null,pose:[]},lean=leaner(chassis,ride,spec.axles);
 function settle(h){
  ride.h=group.userData.ride=h;lean(...ride.pose);
 }
 /** Metres for a level of the coilovers, -10 to 10: down to just above the road, whatever the car. */
 function rideOf(level){
  if(level<0)ride.under??=atOnce(underside(chassis,dash?.group));
  return level<0?level/10*Math.max(0,Math.min(DROP,ride.under-GROUND)):level/10*LIFT;
 }
 const fit=rimSize(wheels);
 /** Rims some inches bigger or smaller in a tyre as much thinner or thicker: the wheel and the car stay as tall as they were. */
 let custom=false;
 function rims(level=0,style,color,offset,rearOffset){
  custom=fit(Number.isInteger(level)?clamp(level,-INCHES,INCHES):0,style,color,offset,rearOffset);
 }
 function update(dt,speed,steering,braking,cockpitMode=false,wheelspin=0,headlights=.1,revs,otherSpin=0){
  if(ride.h!==ride.to)settle(ride.h+clamp(ride.to-ride.h,-dt*.09,dt*.09));
  let ahead=0,behind=0;
  for(const wheel of wheels){
   wheel.pivot.visible=!cockpitMode;
   if(wheel.front)wheel.pivot.rotation.y=-steering;
   // Opposite signs mean the handbrake is holding the rear wheels, unless they turn faster than the car goes: a burnout that rolls back.
   const turned=wheelspin*speed<0&&Math.abs(wheelspin)<=Math.abs(speed)+.01?!wheel.front:wheel.front===(spec.drive==='front');
   const v=speed+(turned?wheelspin:otherSpin);
   if(wheel.front)ahead=v;else behind=v;
   wheel.rolling.rotation.x=(wheel.rolling.rotation.x-v*dt/spec.radius)%(pi*2);
  }
  if(!custom)smear(ahead,behind,cockpitMode);
  cabin.visible=!cockpitMode;if(dash)dash.group.visible=!!cockpitMode;
  // The finished model has running lights of its own that follow the headlights.
  if(illuminate)illuminate(braking,headlights,speed<-.08);
  else lights.value.set(braking?1.15:.22,headlights,speed<-.08?1:0);
  if(!dash)return;
  const kmh=Math.abs(speed)*3.6,shown=kmh+Math.abs(wheelspin)*3.6;
  const reduction=shown<38?138:shown<70?80:shown<105?56:shown<142?41:32;
  // The engine model knows its speed. Without one the needle follows a likely gear.
  if(typeof revs==='number')rpm=clamp(revs,0,Math.max(8000,spec.revs));
  else rpm+=(Math.min(4700,840+shown*reduction*.6)-rpm)*(1-Math.exp(-dt*9));
  dash.wheel.rotation.z=-steering*4.4;
  dash.needles[0].rotation.z=2.34-4.68*Math.min(1,rpm/spec.revs);
  dash.needles[1].rotation.z=2.34-4.68*Math.min(1,kmh/spec.dial);
 }
 update(0,0,0,false,false);
 return {group,chassis,paint,street,wheels,lean,update,rideOf,rims,
  /** Looks for the lowest point ahead of the first raise() below zero, a small step at a time. */
  *measure(){ride.under??=yield*underside(chassis,dash?.group)},
  /** Moves the coilovers to a level, slowly or `now`. */
  raise(level=0,now=false){ride.to=rideOf(level);if(now)settle(ride.to)},rearView,fixed:[...wheels.map(w=>w.pivot),dash?.group],
  cockpit:dash?.eye??cockpit,cabinGroup:dash?.group,tilt:dash?.tilt,monitor:dash?.monitor,instruments:dash?.instruments,connectMirrors:dash?.connectMirrors,
  track:spec.track,axles:spec.axles,dispose(){disposeCar(group)}};
}

let blank;
function disposeCar(group){
 const materials=new Set();
 group.traverse(o=>{
  o.geometry?.dispose();
  for(const m of [].concat(o.material||[])){materials.add(m);if(m.userData.base)materials.add(m.userData.base)}
 });
 for(const m of materials){
  if(m.map&&!m.map.userData.shared&&!m.map.isRenderTargetTexture){
   m.map.dispose();
   // The shadows of three.js remember the last picture they saw and would send it to the graphics card once more.
   if(m.map.isCanvasTexture)m.map.image=blank??=Object.assign(document.createElement('canvas'),{width:1,height:1});
  }
  if(m.userData.finish&&!m.userData.finish.userData.shared)m.userData.finish.dispose();
  m.dispose();
 }
}

// Cars made whole by their own file.
const whole={bora:buildBora,tt:buildTT,zigulis:buildZigulis,twingo:buildTwingo,
 golf3:options=>buildGolf3({...options,emblem:vw('GOLF','TDI'),medal}),
 golf3t:options=>buildTurquoise({...options,emblem:vw('Golf'),medal}),
 e91:options=>buildE91({...options,emblem:roundel('320d'),medal,wheelAt:(parent,side,z,spec,mats)=>wheelAt(parent,'e91',side,z,spec,mats,touringWheel)}),
 e91d:options=>buildE91({...options,pfl:true,emblem:roundel('330d'),medal,wheelAt:(parent,side,z,spec,mats)=>wheelAt(parent,'e91',side,z,spec,mats,touringWheel)}),
 passat:options=>buildPassat({...options,emblem:vw('PASSAT','1.8T'),medal}),
 b6:options=>buildB6({...options,emblem:vw('TDI'),medal}),
 e90:options=>buildE90({...options,emblem:roundel('335d'),medal}),
 m4:options=>buildM4({...options,emblem:roundel('M4'),medal}),
 m5e60:options=>buildM5e60({...options,emblem:roundel('M5'),medal}),
 g63:buildG63,
 e46t:options=>buildE46t({...options,emblem:roundel('330d'),medal}),
 e36ti:options=>buildE36({...options,compact:true,emblem:roundel('318ti'),medal}),
 e36:options=>buildE36({...options,emblem:roundel('328i'),medal}),
 e39:options=>buildE39({...options,emblem:roundel('540i'),medal})};
function*finishWhole(kind,remote,phone,color,number,kit){
 const car=yield*whole[kind]({kit,remote,phone,low:detail.grid<1,color:new T.Color(color).getHex(),number,tucked});
 const tyres=new Set(kind==='e39'?car.wheels.flatMap(w=>w.rolling.children[0].children.filter(o=>o.name==='E39 tyre')):car.wheels.map(w=>w.rolling.children[0]));
 car.group.traverse(o=>{if(o.isMesh)o.castShadow=o.userData.moves=!!o.userData.hull||tyres.has(o)});
 yield;return yield*finishCar({...car,kind,low:detail.grid<1});
}

/**
 * `remote` builds the light model used for other players and opponents. Phones use it for everyone.
 * `color` (hex) and `plate` (text) dress a car differently.
 * `neon` (hex) is the light under it, `car.neon(color)` changes it or, without one, puts it out.
 * `height` -10..10 is the level of the coilovers, `car.raise(level)` changes it.
 * `rims` -2..2 is how many inches bigger the rims are, the tyres are thinner by as much, `car.rims(level, rimStyle, rimColor, offset, rearOffset)` changes it.
 * `kit` is the id of a body kit from kits.js. The car is built with it, `car.pipes` are then its new tailpipes.
 * `livery` is a boss drawing or a four-colour finish from the can at Pulveris.
 * `stickers` are those of the paint shop as one word, see stickers.js. `car.stickers.set(word)` changes them on a car that was built with some.
 * `fine`: with the shaders of its model also on a phone, see plain-car.js.
 * `rust` 0..1 can be changed later on the player's own car and with `ages`: `car.rust.value`.
 */
export const makeCar=(kind,options)=>atOnce(carSteps(kind,options));
/** The same car a small step at a time: a generator, see steps.js. */
export function*carSteps(kind='bmw',options={}){
 if(kind==='vespa'||kind==='vespa70'){
  const car=yield*buildVespa(!!options.remote||light,kind==='vespa70');
  return {...car,rust:{value:0},neon(){},dispose(){disposeCar(car.group)}};
 }
 const car=yield*assemble(kind,options),rust=car.rust={value:options.rust||0};
 yield;if(options.kit)car.pipes=yield*fitKit(car,kind,options.kit,{low:!!options.remote||options.phone||light,number:options.plate||garage.find(g=>g.id===kind)?.plate});
 if(!options.remote||options.ages||rust.value)rusty(car.group,rust,new T.Vector2(...car.axles),new T.Vector4(...bumperEnds(kind,car.axles)),rotten(kind));
 if(options.stickers){
  car.stickers=stick(car.group,options.stickers,!!options.remote);
  const {stickers,dispose}=car;if(stickers)car.dispose=()=>{stickers.dispose();dispose()};
 }
 if(options.livery){
  car.livery=options.livery;
  const base=car.paint||new T.Color(options.color??garage.find(g=>g.id===kind)?.color);
  const undress=dress(car.group,car.livery,base,kind,bumperEnds(kind,car.axles)),dispose=car.dispose;
  car.dispose=()=>{undress();dispose()};
 }
 yield;
 // three.js would draw the back and the front of such glass apart and look for its shader anew both times, in every frame.
 car.group.traverse(o=>{for(const m of [].concat(o.material||[]))if(m.transparent&&m.side===T.DoubleSide)m.forceSinglePass=true});
 car.neon=underglow(car.group);car.neon(options.neon);yield;if(options.height<0)yield*car.measure();if(options.height)car.raise(options.height,true);
 if(options.rims||options.rimStyle||options.rimColor||options.offset||options.rearOffset){yield;car.rims(options.rims,options.rimStyle,options.rimColor,options.offset,options.rearOffset)}
 if(light&&options.remote&&!options.ages&&!options.fine&&kind!=='getz'){yield;simplify(car.group)}
 if(winter)car.snow=snowOnPaint(car,kind);
 return car;
}
function*assemble(kind='bmw',{remote=false,phone=light,color=garage.find(g=>g.id===kind)?.color,plate=garage.find(g=>g.id===kind)?.plate,kit,patrol}={}){
 if(models[kind])return yield*finishCar({...yield*fitVehicle(kind,remote,phone,color,plate),kind,low:remote||phone});
 if(kind==='getz')return yield*finishCar({...yield*buildGetz(remote,phone,color),kind}); // only in the story, never in the garage
 const level=remote&&(color!=null&&!whole[kind]||drawn[kind])&&!phone?{grid:.6,art:.5}:remote?{grid:.4,art:.25}:phone?{grid:.5,art:.5}:{grid:1,art:1};
 const steps=whole[kind]?finishWhole(kind,remote,phone,color,plate,kit):build(kind,remote,{color,plate,kit,patrol});
 // Between two steps something else may be built, in full detail.
 for(;;){
  let step;Object.assign(detail,level);
  try{step=steps.next()}finally{detail.grid=detail.art=1}
  if(step.done)return step.value;
  yield;
 }
}
