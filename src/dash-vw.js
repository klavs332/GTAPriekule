// Driver's place of the Golf 4, the Bora and the Passat B6: a round hood over two dials, the high console with the
// vents on top, blue print and red needles after dark.
import * as T from 'three';
import {cabinShell} from './cabin-shell.js';
import {binnacle,column,dashBody,driver,followWheel,gearLever,gearsOf,handbrake,icons,instrumentPanel,keys,lightSwitch,mix,onFace,pedals,plate,printSheet,steeringWheel,text,vent} from './cabin-parts.js';
import {heater,key,radio,stack,tunnel,unit} from './cabin-console.js';

const pi=Math.PI;
/** The dash under the glass: from the foot of this car's windscreen to its rolled lip. */
export const padTo=({screen:[y,z]},...lip)=>[[z-.03,y-.030],[z+.06,mix(y-.022,lip[0][1],.35)],...lip];
/** Puts a finished cabin into the form that the cars use. */
export function*complete(cabin,{name,wheel:{wheel},panel,shift,brake,extra=[],eye=cabin.eye(),tilt=.193,monitor}){
 const group=yield*cabin.finish();group.name=name;group.userData.cabin=true;
 return {group,wheel,monitor,needles:panel.needles,connectMirrors:cabin.connectMirrors,eye,tilt,
  instruments(dt,car,sky,radar){
   panel.update(car,sky.night);shift?.(car);brake?.(car.hand||car.locked);followWheel(wheel,car);
   for(const f of extra)f(dt,car,sky,radar);
  }};
}
const blue=[.30,.48,1.0],red=[1.0,.11,.05];

export function*vwDash(parent,spec,{kind='golf',revs=6000,redline=4800,paint}={}){
 const golf=kind==='golf',bora=kind==='bora',cabin=yield*cabinShell(parent,kind,{paint,glow:golf?[.045,.12,.95]:[.05,.065,.13],
  tints:bora?{cloth:0x3d3b38,pillar:0xa09b90,headliner:0xb3aea2,charcoal:0x242528}:{cloth:0x2d3036,pillar:0x8f9092,headliner:0xaaa9a4},
  dashTop:.915,dashFront:-.335});
 const {dash,m,look}=cabin,sheet=printSheet(look);
 const wood=look.material(0x51301b,{layer:4,tiles:3.1,relief:.10,tone:.95,rough:.16});
 yield;const {front}=dashBody(cabin,{top:padTo(cabin.shell,[-.64,.916],[-.50,.917],[-.41,.914],[-.360,.905],[-.336,.890],[-.328,.874],[-.334,.864]),
  strip:bora?[.777,.036,wood]:null,band:bora?[.866,.796]:[.866,.775],low:[bora?.760:.772,.56],airbag:[.60,.815,-.297],sheet});
 yield;binnacle(cabin,{});
 // Vents beside the doors and two on top of the console.
 yield;for(const s of [-1,1])vent(dash,m,[s*.692,.823,front(.692,.823)-.004],.118,.046,{turn:s*.10});
 yield;const s=stack(cabin,{x:.012,y:.716,z:-.262,w:.206,h:.318,frame:bora?null:null});
 yield;for(const u of [-1,1])vent(dash,m,s.p(u*.0515,.132,.002),.084,.040,{lean:-.264,frame:m.black,upright:2,ring:.004});
 // Row of switches with the red triangle, radio, heater and the lid of the ashtray.
 const row=s.at(103,72)[1];
 yield;keys(dash,m,sheet,s.p,s.rot,[[-.078,row,.034,.020,icons.seat],[-.040,row,.034,.020,'ESP',.36],[0,row,.040,.020,icons.hazard],[.040,row,.034,.020,icons.rear],[.078,row,.034,.020,icons.seat]],red);
 yield;radio(dash,m,sheet,s,[12,91],golf?{displayGlow:[.46,.83,1.9],ink:'#effaff',back:['#112bbd','#0b1992']}:{name:bora?'beta':'gamma'});
 yield;heater(dash,m,sheet,s,[12,153],{h:62,ring:bora?m.chrome:null,extra:c=>{key(c,76,2.5,13,7.5,'A/C',3.6);key(c,93,2.5,13,7.5,icons.around)}});
 yield;unit(dash,m,sheet,s,[12,224,182,40],c=>{
  c.fillStyle='#17181a';c.fillRect(0,0,182,40);c.fillStyle='#08090a';c.beginPath();c.roundRect(66,5,50,9,4);c.fill();c.fillStyle='#2c2d30';c.fillRect(68,12.5,46,1.2);
 },{raise:.004});
 yield;const deck=tunnel(cabin,{});
 deck.tray(0,-.250,.13,.075);
 deck.lay(plate(.118,.150,.020,.006,.002),bora?wood:m.black,0,-.045,.002);
 deck.cup(-.045,.105,.033);deck.cup(.040,.105,.033);
 deck.rest(.30,.62,.140,.600);
 yield;const shift=gearLever(dash.group,m,sheet,{at:deck.on(0,-.045,.004),gears:gearsOf(kind),left:false,shape:'ball',ring:m.satin});
 yield;const pull=handbrake(dash.group,m,deck.on(.0,.285,.012),{length:.18});
 lightSwitch(dash,m,sheet,onFace([-.700,.712,front(-.700,.712)+.006],[-.25,.06,0]),[-.25,.06,0],red,.029);
 yield;column(dash,m,{sheet});pedals(dash,m,{});
 yield;const panel=instrumentPanel(dash.group,look,m,sheet,{name:'VW',at:[driver,.873,-.324],limits:{revs,dial:spec.dial,red:redline},glow:golf?[.045,.24,2.8]:blue,
  pointer:golf?1.25:1,
  gauges:[['rpm',-.098,-.004,.058],['speed',.098,-.004,.058],['temp',-.0205,.036,.0205],['fuel',.0205,.036,.0205]],rings:bora?m.chrome:m.satin,
  style:golf?{size:1.09,ticks:[17,10,4,1.9],hot:'#ff1200'}:{size:1.02},
  back:part=>{part.add(plate(.42,.155,.03,.01),m.gloss,[0,-.012,0])},
  lcd:[0,-.026,.050,.040,(c,{gear,trip,abs,w,h})=>{
   c.fillStyle='#160302';c.fillRect(0,0,w,h);text(c,gear,w*.5,h*.35,h*.52,'#ff4a30');text(c,trip+' km',w*.5,h*.80,h*.25,'#ff4a30',w*.92);
   if(abs)text(c,'ABS',w*.84,h*.2,h*.17,'#ffb03a');
  },5200],telltales:[0,-.058]});
 const pad=bora?[[-58,58],[0,61],[58,58],[76,38],[78,2],[62,-40],[38,-66],[0,-71],[-38,-66],[-62,-40],[-78,2],[-76,38]]:[[-46,52],[0,56],[46,52],[66,34],[72,4],[54,-34],[30,-66],[0,-74],[-30,-66],[-54,-34],[-72,4],[-66,34]];
 const arms=bora?[[-60,44],[60,44],[118,34],[172,22],[172,-14],[126,-22],[100,-48],[118,-88],[136,-118],[112,-138],[88,-112],[50,-66],[-50,-66],[-88,-112],[-112,-138],[-136,-118],[-118,-88],[-100,-48],[-126,-22],[-172,-14],[-172,22],[-118,34]]
  :[[-54,40],[54,40],[112,32],[172,20],[172,-16],[118,-22],[72,-40],[42,-78],[30,-120],[28,-172],[-28,-172],[-30,-120],[-42,-78],[-72,-40],[-118,-22],[-172,-16],[-172,20],[-112,32]];
 yield;const wheel=steeringWheel(dash.group,look,m,sheet,{name:'VW wheel',radius:.186,rests:[[.34,.012],[pi-.34,.012]],spokes:arms,pad,badge:'vw',badgeSize:.025,badgeY:bora?.004:.002,horn:-.042,
  extra:w=>{if(!bora)w.add(plate(.020,.052,.008,.004),m.satin,[0,-.128,.0145])}});
 yield;return yield*complete(cabin,{name:bora?'Bora':kind==='b6'?'Passat B6':'Golf 4',wheel,panel,shift,brake:pull});
}
