// Driver's place of the BMW E36: the console turned to the driver with the radio, the on-board computer and three round
// heater controls, two big dials with orange light in one flat cluster and the three-spoke M wheel.
import {bmwOrange as orange,bmwSpill} from './bmw-instruments.js';
import {cabinShell} from './cabin-shell.js';
import {binnacle,column,dashBody,driver,gearLever,gearsOf,handbrake,icons,instrumentPanel,keys,lightSwitch,onFace,pedals,plate,printSheet,steeringWheel,text,vent} from './cabin-parts.js';
import {display,heater,key,radio,stack,tunnel,unit} from './cabin-console.js';
import {complete,padTo} from './dash-vw.js';

const pi=Math.PI,ink='#ff8839',back=['#2a1407','#180b04'];
/** The three stripes and the M on the lowest spoke. */
function badge(c){
 c.fillStyle='#101116';c.fillRect(0,0,180,76);c.transform(1,0,-.44,1,32,0);
 ['#48b3fc','#273890','#e62836'].forEach((col,i)=>{c.fillStyle=col;c.fillRect(3+i*21,8,21,60)});
 c.textAlign='left';c.textBaseline='alphabetic';c.font='900 83px Arial';c.fillStyle='#eff2f8';c.fillText('M',66,68,85);
}

export function*e36Interior(parent,spec,{paint}={}){
 const cabin=yield*cabinShell(parent,'e36',{paint,seat:'cloth',seatSide:'hide',cloth:'cloth',strip:null,glow:bmwSpill,
  tints:{charcoal:0x232426,cloth:0x2c2d31,pillar:0x8f8f8d,headliner:0xaaa8a2},dashTop:.912,dashFront:-.34});
 const {dash,m,look}=cabin,sheet=printSheet(look);
 yield;const {front}=dashBody(cabin,{top:padTo(cabin.shell,[-.60,.912],[-.49,.918],[-.41,.915],[-.362,.906],[-.340,.890],[-.330,.872],[-.335,.860]),
  bow:x=>.075*(x-.06)-.12*Math.max(0,x-.25)**2+.12*Math.min(0,x+.08)**2,at:[-.268,.30,.690],band:[.862,.800],strip:[.785,.034,m.trim,.0050],low:[.766,.56],gap:[-.050,.166],hood:[.212,.264,.134],airbag:[.57,.840,-.290],sheet});
 yield;for(const s of [-1,1])vent(dash,m,[s*.672,.830,front(s*.672,.830)-.002],.112,.052,{turn:s*.12,lean:-.28,slats:5});
 yield;binnacle(cabin,{w:.243,flat:5.4,sag:.016});
 // The console leans back and looks at the driver.
 yield;const s=stack(cabin,{x:.058,y:.712,z:-.262,w:.200,h:.330,lean:-.264,turn:-.15,mat:m.charcoal});
 yield;for(const u of [-1,1])vent(dash,m,s.p(u*.0495,.136,.002),.088,.046,{turn:-.15,lean:-.264,frame:m.black,upright:3,slats:5,ring:.004,wheel:u>0});
 // Switches with the red triangle, the on-board computer, the radio, the heater and the ashtray.
 const row=s.at(100,65)[1];
 yield;keys(dash,m,sheet,s.p,s.rot,[[-.076,row,.034,.018,icons.seat],[-.038,row,.034,.018,'ASC',.42],[0,row,.034,.018,icons.hazard],[.038,row,.034,.018,icons.rear],[.076,row,.034,.018,icons.lock]],orange);
 yield;unit(dash,m,sheet,s,[9,79,182,34],c=>{
  c.fillStyle='#17181a';c.fillRect(0,0,182,34);display(c,8,5,96,13,back,ink,[['BRAUC UZMANĪGI',48,6.8,8.2]]);
  for(const [i,t] of ['STUNDA','DATUMS','TEMP','PATĒR.','ĀTRUMS','TĀLUMS'].entries())key(c,8+i*16.2,22,15.4,8.4,t,3.0);
  for(let i=0;i<8;i++)key(c,110+i%4*16.6,5+Math.floor(i/4)*13,15.6,11.4,['1000','100','10','1','LIMITS','KODS','TAIMERIS','IEST.'][i],i<4?5:3.0);
 },{glow:orange});
 yield;radio(dash,m,sheet,s,[9,117],{ink,back,name:'BUSINESS',shown:'PRIEKULE FM',glow:orange});
 yield;heater(dash,m,sheet,s,[9,174],{h:60,glow:orange,extra:c=>{key(c,75,2,14,7.5,'A/C',3.6);key(c,92,2,14,7.5,icons.around)}});
 yield;unit(dash,m,sheet,s,[9,238,182,76],c=>{
  c.fillStyle='#17181a';c.fillRect(0,0,182,76);c.fillStyle='#0a0b0c';c.beginPath();c.roundRect(6,6,170,62,5);c.fill();
  c.fillStyle='#1d1e20';c.beginPath();c.roundRect(9,9,164,56,4);c.fill();c.fillStyle='#08090a';c.beginPath();c.roundRect(66,15,50,8,4);c.fill();
 },{raise:.004,glow:orange});
 yield;const deck=tunnel(cabin,{x:.016,w:.122,line:[[-.44,.60],[-.30,.590],[-.18,.566],[-.05,.556],[.12,.548],[.24,.534],[.40,.51],[1.02,.49]]});
 deck.lay(plate(.132,.190,.020,.006,.002),m.black,0,-.060,.0020);
 // Window switches on both sides of the lever.
 yield;for(const u of [-1,1])for(const z of [-.095,-.040])deck.lay(plate(.022,.044,.005,.006,.0015),m.trim,u*.078,z,.0042);
 deck.tray(0,.088,.110,.060);deck.rest(.27,.62,.150,.604);
 yield;const shift=gearLever(dash.group,m,sheet,{at:deck.on(0,-.060,.004),gears:gearsOf('e36'),left:true,shape:'pear',ring:m.chrome});
 yield;const pull=handbrake(dash.group,m,deck.on(-.046,.260,.014),{length:.18});
 lightSwitch(dash,m,sheet,onFace([-.672,.706,front(-.672,.706)+.006],[-.25,.06,0]),[-.25,.06,0],orange,.026);
 yield;column(dash,m,{sheet});pedals(dash,m,{});
 yield;const panel=instrumentPanel(dash.group,look,m,sheet,{name:'E36',at:[driver,.873,-.324],limits:{revs:spec.revs,dial:spec.dial,red:spec.redline},glow:orange,rings:null,
  gauges:[['fuel',-.162,-.018,.030],['speed',-.066,.002,.060,{size:.84}],['rpm',.066,.002,.060],['temp',.162,-.018,.030]],needle:0xe8391c,needleGlow:[1,.16,.02],
  style:{size:1.02,face:['#0f1012','#0a0b0c'],numbers:.62},back:part=>part.add(plate(.440,.158,.030,.01),m.black,[0,-.004,0]),
  lcd:[0,-.0600,.084,.0165,(c,{gear,trip,abs,w,h})=>{
   c.fillStyle='#241409';c.fillRect(0,0,w,h);text(c,trip+' km',w*.31,h*.54,h*.66,ink,w*.56);text(c,gear,w*.88,h*.54,h*.82,ink);if(abs)text(c,'ABS',w*.68,h*.54,h*.38,'#ffb545');
  },3600],telltales:[0,.052]});
 const threads=[0x33668d,0x263967,0x773236].map(c=>look.material(c,{rough:.8}));
 yield;const wheel=steeringWheel(dash.group,look,m,sheet,{name:'E36 M',radius:.187,thick:[.0160,.0195],rests:[[.45,.015],[pi-.45,.015]],threads,
  spokes:[[-60,44],[60,44],[112,32],[172,24],[172,-18],[124,-24],[88,-42],[56,-74],[33,-108],[27,-174],[-27,-174],[-33,-108],[-56,-74],[-88,-42],[-124,-24],[-172,-18],[-172,24],[-112,32]],
  pad:[[-60,44],[-30,62],[0,66],[30,62],[60,44],[76,14],[72,-18],[52,-52],[32,-80],[0,-88],[-32,-80],[-52,-52],[-72,-18],[-76,14]],badge:'bmw',badgeSize:.0232,badgeY:.004,horn:-.046,
  extra(w){w.box(m.black,[0,-.142,.0140],[.029,.014,.004],.001);w.add(sheet.plane(.026,.011,sheet.cell(180,76,.9,badge)),sheet.material,[0,-.142,.0163])}});
 yield;return yield*complete(cabin,{name:'E36',wheel,panel,shift,brake:pull});
}
