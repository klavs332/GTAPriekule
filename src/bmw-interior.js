// Driver's place of the BMW E46, which the E39 shares: the console turned to the driver, the screen
// with the map, two round dials with orange light and the three-spoke M wheel.
import * as T from 'three';
import {cabinShell} from './cabin-shell.js';
import {binnacle,column,dashBody,driver,gearLever,gearsOf,handbrake,instrumentPanel,lightSwitch,onFace,pedals,plate,printSheet,smooth,steeringWheel,text,vent,wheelKeys} from './cabin-parts.js';
import {tunnel} from './cabin-console.js';
import {complete,padTo} from './dash-vw.js';
import {centreStack,bmwOrange as orange,bmwSpill} from './bmw-instruments.js';
import {bmw} from './spec-bmw.js';

const pi=Math.PI;
function badge(c){
 c.fillStyle='#101116';c.fillRect(0,0,180,76);
 c.transform(1,0,-.44,1,32,0);
 ['#48b3fc','#273890','#e62836'].forEach((col,i)=>{c.fillStyle=col;c.fillRect(3+i*21,8,21,60)});
 c.textAlign='left';c.textBaseline='alphabetic';c.font='900 83px Arial';c.fillStyle='#eff2f8';c.fillText('M',66,68,85);
}
// The dash swings away from the driver on the passenger's side and comes back at the door.
const curve=x=>.084*(x-.061)-.14*Math.max(0,x-.25)**2+.135*Math.min(0,x+.08)**2,lift=x=>.014*smooth(x,.19,.56);

export function*e46Interior(parent,spec,{kind='bmw',paint}={}){
 const e39=kind==='e39',cabin=yield*cabinShell(parent,kind,{paint,seat:'hide',seatSide:'hide',cloth:'leather',strip:null,glow:bmwSpill,
  tints:e39?{charcoal:0x28292b,cloth:0x2f2d2b,pillar:0xa19d92,headliner:0xb4b0a4}:{charcoal:0x28292b,cloth:0x262628,pillar:0x98989a,headliner:0xaeada9},dashTop:.912,dashFront:-.34});
 const {dash,m,look}=cabin,sheet=printSheet(look);
 yield;const inlay=e39?look.material(0x4a2a17,{layer:4,tiles:3.0,relief:.06,tone:.95,rough:.09}):look.material(0x94989c,{layer:3,tiles:11,relief:.26,tone:.18,rough:.30,metal:.8});
 yield;const {front,line}=dashBody(cabin,{top:padTo(cabin.shell,[-.63,.912],[-.49,.920],[-.415,.917],[-.366,.908],[-.344,.892],[-.333,.872],[-.338,.858]),
  bow:curve,lift,crown:.019,at:[-.266,.31,.688],band:[.856,.812],strip:[.787,.050,inlay,.0050],low:[.757,.56],lowMat:m.leather,gap:[-.071,.196],hood:[.212,.264,.134],airbag:[.56,.846,-.281],sheet});
 yield;for(const s of [-1,1])vent(dash,m,[s*.690,.842+lift(s*.69)-.019*.47,front(s*.690,.842)],.116,.050,{turn:s*.12,lean:-.30,slats:6,edge:m.satin});
 yield;for(const u of [-1,1])vent(dash,m,[.061+u*.064,.851,-.312+u*.0054],.100,.050,{turn:-.084,lean:-.34,slats:6,upright:4,ring:.004,frame:m.black,edge:m.satin,wheel:u>0});
 yield;binnacle(cabin,{w:.241,flat:4,sag:.028,list:[[.087,-.71],[.140,-.566],[.164,-.418],[.164,-.347],[.162,-.307],[.158,-.294],[.150,-.289],[.142,-.297],[.139,-.390]]});
 yield;const nav=centreStack(dash.group,m,sheet,orange);
 yield;const deck=tunnel(cabin,{x:.018,w:.122,line:[[-.44,.60],[-.30,.590],[-.18,.566],[-.05,.556],[.12,.548],[.24,.534],[.40,.51],[1.02,.49]]});
 deck.tray(.012,-.215,.150,.050);
 deck.lay(plate(.200,.290,.020,.006,.002),inlay,0,-.030,.0015);deck.lay(plate(.128,.170,.018,.006,.002),m.black,0,-.060,.0040);
 yield;for(const s of [-1,1])for(const z of [-.095,-.040])deck.lay(plate(.024,.046,.005,.006,.0015),m.trim,s*.081,z,.0042);
 deck.tray(0,.088,.110,.060);deck.rest(.27,.62,.156,.606);
 yield;const shift=gearLever(dash.group,m,sheet,{at:deck.on(0,-.060,.006),gears:gearsOf(kind),left:true,shape:'pear',ring:m.chrome});
 yield;const pull=handbrake(dash.group,m,deck.on(-.050,.260,.014),{length:.18});
 lightSwitch(dash,m,sheet,onFace([-.690,.706,front(-.690,.706)+.006],[-.25,.06,0]),[-.25,.06,0],orange,.026);
 yield;column(dash,m,{sheet});pedals(dash,m,{});
 yield;const panel=instrumentPanel(dash.group,look,m,sheet,{name:'E46',at:[driver,.873,-.324],limits:{revs:spec.revs,dial:spec.dial,red:spec.redline??bmw.engine.limiter.cut},glow:orange,rings:m.satin,ringWidth:.0014,
  gauges:[['fuel',-.158,-.026,.028],['speed',-.063,.000,.057],['rpm',.063,.000,.057],['temp',.158,-.026,.028]],needle:0xf2ece0,needleGlow:[1,.16,.02],
  style:{size:1.02,face:['#1b1c1f','#0c0d0f'],numbers:.62},back:part=>part.add(plate(.440,.158,.040,.01),m.black,[0,-.004,0]),
  lcd:[0,-.0565,.093,.0185,(c,{gear,trip,abs,w,h})=>{
   c.fillStyle='#241409';c.fillRect(0,0,w,h);text(c,trip+' km',w*.31,h*.54,h*.66,'#ff8839',w*.56);text(c,gear,w*.88,h*.54,h*.82,'#ff8839');if(abs)text(c,'ABS',w*.68,h*.54,h*.38,'#ffb545');
  },3600],telltales:[0,.050]});
 const threads=e39?null:[0x33668d,0x263967,0x773236].map(c=>look.material(c,{rough:.8}));
 yield;const wheel=steeringWheel(dash.group,look,m,sheet,{name:'E46 M',radius:.184,thick:[.0168,.0205],rests:[[.51,.017],[pi-.51,.017],[0,.007,.22],[pi,.007,.22]],threads,
  spokes:[[-60,48],[60,48],[112,34],[172,26],[172,-20],[126,-26],[92,-40],[56,-74],[31,-108],[25,-172],[-25,-172],[-31,-108],[-56,-74],[-92,-40],[-126,-26],[-172,-20],[-172,26],[-112,34]],
  pad:Array.from({length:16},(_,i)=>[73*Math.sin(i*pi/8),-6+70*Math.cos(i*pi/8)]),badge:'bmw',badgeSize:.0232,badgeY:-.002,horn:-.050,
  extra(w,z){
   for(const s of [-1,1]){
    const keys=s<0?[['+','▲'],['−','▼']]:[['↻','+'],['I/O','−']];wheelKeys(w,m,sheet,[s*.113,.010,.0192],[-.08,s*-.10,0],.056,.040,keys,orange);
   }
   w.box(m.black,[0,-.134,.0140],[.029,.014,.004],.001);
   w.add(sheet.plane(.026,.011,sheet.cell(180,76,.9,badge)),sheet.material,[0,-.134,.0163]);
  }});
 yield;return yield*complete(cabin,{name:'E46',wheel,panel,shift,brake:pull,monitor:nav.monitor,extra:[(dt,car,sky,radar)=>nav.update(dt,car,sky,radar)]});
}
