// Driver's places of the Žigulis and the Twingo.
import * as T from 'three';
import {paintedLabel} from './car.js';
import {cabinShell} from './cabin-shell.js';
import {binnacle,column,currentGear,dashBody,driver,gearLever,handbrake,icons,instrumentPanel,keys,knob,onFace,pedals,plate,printSheet,roundVent,steeringWheel,text,vent} from './cabin-parts.js';
import {heater,radio,stack,tunnel} from './cabin-console.js';
import {complete,padTo} from './dash-vw.js';

const pi=Math.PI;
/** Žigulis: a thin black shelf with a chrome strip, three round dials, a big thin wheel and a long bare lever. No console. */
export function*zigulisDash(parent,spec,{paint}={}){
 const green=[.30,.85,.42],cabin=yield*cabinShell(parent,'zigulis',{paint,crank:true,glow:[.03,.07,.035],mirror:'black',armrest:false,speaker:false,
  tints:{charcoal:0x1c1d1f,black:0x121314,trim:0x1d1e20,cloth:0x5a2f1b,leather:0x1a1b1d,pillar:0xa99b7c,headliner:0xc4bda9,carpet:0x232021},dashTop:.905,dashFront:-.33});
 const {dash,m,look}=cabin,sheet=printSheet(look);
 yield;const {front}=dashBody(cabin,{top:padTo(cabin.shell,[-.50,.904],[-.43,.903],[-.370,.898],[-.340,.888],[-.328,.873],[-.332,.862]),
  band:[.866,.775],low:[.771,.60],crown:.008,bandMat:m.trim,strip:[.772,.012,m.chrome],glove:true,sheet,hood:[.215,.250,.05]});
 yield;binnacle(cabin,{w:.232,flat:12,list:[[.080,-.55],[.112,-.47],[.128,-.40],[.131,-.345],[.129,-.306],[.125,-.294],[.118,-.290],[.111,-.298],[.108,-.390]],mat:m.charcoal,sag:.004});
 yield;for(const x of [-.690,.085,.690])roundVent(dash,m,[x,.822,front(x,.822)+.002],.030,{ring:m.chrome,slats:4,width:.10});
 // The heater: two sliders under the middle vent. The radio hangs below the shelf.
 yield;const s=stack(cabin,{x:.030,y:.690,z:-.275,w:.200,h:.140,lean:-.20,r:.004,mat:m.trim,depth:.10});
 yield;radio(dash,m,sheet,s,[9,10],{name:'BĒRZS',ink:'#e8d9a0',back:['#2a2414','#17130a'],glow:green,shown:'PRIEKULE',tape:false,cap:m.chrome});
 for(const [u,a] of [[-.055,-.6],[0,.2],[.055,.7]])knob(dash,m,onFace(s.p(u,-.040,.002),s.rot),s.rot,.012,.016,{cap:m.black,angle:a});
 // The tunnel is low, the lever long and bare.
 yield;const deck=tunnel(cabin,{line:[[-.44,.48],[-.30,.470],[-.18,.455],[-.05,.445],[.12,.440],[.24,.435],[.40,.420],[1.02,.410]],w:.105,mat:m.rubber||m.trim});
 yield;const shift=gearLever(dash.group,m,sheet,{at:deck.on(0,-.060,.004),gears:4,left:false,shape:'pear',cap:m.black,ring:m.chrome,lift:.175,scale:1.0});
 yield;const pull=handbrake(dash.group,m,deck.on(0,.270,.014),{length:.21,grip:m.black,button:m.chrome});
 yield;keys(dash,m,sheet,onFace([.165,.820,front(.165,.820)],[-.25,0,0]),[-.25,0,0],[[0,0,.026,.020,icons.lamp],[.034,0,.026,.020,icons.hazard],[.068,0,.026,.020,icons.fan]],green);
 yield;column(dash,m,{sheet,size:[.090,.070,.21],stalk:.0055});pedals(dash,m,{});
 yield;const panel=instrumentPanel(dash.group,look,m,sheet,{name:'Žigulis',at:[driver,.868,-.318],lean:-.16,limits:{revs:spec.revs,dial:spec.dial,red:spec.redline},glow:green,rings:m.chrome,ringWidth:.0024,
  gauges:[['rpm',-.128,-.006,.046],['speed',0,-.002,.050],['fuel',.098,.012,.030],['temp',.166,.012,.030]],needle:0xf2efe4,needleGlow:[.6,1,.6],
  style:{face:['#131415','#0c0d0e'],size:1.06,ink:'#efeee4'},
  back:part=>part.add(plate(.450,.116,.010,.01),m.black,[0,-.004,0]),
  lcd:[.132,-.036,.052,.015,(c,{gear,trip,w,h})=>{c.fillStyle='#0b0c0c';c.fillRect(0,0,w,h);text(c,trip,w*.36,h*.54,h*.74,'#efeee4',w*.6);text(c,gear,w*.86,h*.54,h*.78,'#8fe0a0')},5600],telltales:[.088,-.036]});
 yield;const wheel=steeringWheel(dash.group,look,m,sheet,{name:'Žigulis wheel',radius:.198,thick:[.0100,.0110],grip:m.black,stitch:false,cast:m.black,castDepth:.012,
  spokes:[[-50,22],[50,22],[110,8],[190,-14],[190,-34],[104,-22],[44,-30],[-44,-30],[-104,-22],[-190,-34],[-190,-14],[-110,8]],
  pad:[[-46,24],[-30,40],[0,46],[30,40],[46,24],[50,0],[42,-28],[0,-40],[-42,-28],[-50,0]],padMat:m.black,padDepth:.034,badge:'lada',badgeSize:.021,horn:-.030,
  extra:w=>w.add(new T.TorusGeometry(.118,.0034,8,48),m.chrome,[0,0,.006])});
 yield;return yield*complete(cabin,{name:'Žigulis',wheel,panel,shift,brake:pull});
}

/** Twingo: grey plastic, green switches, and all instruments as figures in one pod in the middle. */
export function*twingoDash(parent,spec,{paint}={}){
 const green=[.35,1,.62],cabin=yield*cabinShell(parent,'twingo',{paint,crank:true,glow:[.03,.08,.05],mirror:'black',
  tints:{charcoal:0x43474c,black:0x1a1b1d,trim:0x3a3e43,cloth:0x2f6076,leather:0x26282b,pillar:0xa3a5a4,headliner:0xbdbdb7,carpet:0x222428},dashTop:.905,dashFront:-.33});
 const {dash,m,look}=cabin,sheet=printSheet(look),mint=look.material(0x38a58a,{rough:.55});
 yield;const {front}=dashBody(cabin,{top:padTo(cabin.shell,[-.66,.900],[-.52,.896],[-.43,.892],[-.375,.884],[-.345,.872],[-.332,.856],[-.336,.848]),
  band:[.846,.775],low:[.771,.56],crown:.026,bandMat:m.trim,sheet,hood:null,cluster:[-.115,-.115],airbag:[.55,.810,-.300]});
 yield;binnacle(cabin,{x:0,w:.175,y:.846,flat:3,list:[[.040,-.70],[.098,-.60],[.132,-.48],[.139,-.405],[.138,-.372],[.133,-.362],[.125,-.360],[.118,-.368],[.116,-.44]],mat:m.charcoal,sag:.022,floor:false});
 dash.box(m.black,[0,.900,-.440],[.272,.100,.080],.012);
 yield;for(const s of [-1,1])roundVent(dash,m,[s*.680,.812,front(s*.680,.812)+.002],.036,{turn:s*.10,ring:m.trim,width:.13});
 yield;const s=stack(cabin,{x:.0,y:.700,z:-.262,w:.206,h:.300,r:.022,mat:m.trim,face:m.black,lean:-.28});
 yield;for(const u of [-1,1])vent(dash,m,s.p(u*.0515,.112,.002),.082,.044,{lean:-.28,frame:m.black,upright:2,ring:.004,r:.014,slats:4,wheel:false});
 const row=s.at(103,72)[1];
 yield;keys(dash,m,sheet,s.p,s.rot,[[-.060,row,.036,.018,icons.rear],[0,row,.044,.020,icons.hazard],[.060,row,.036,.018,icons.lamp]],green);
 yield;radio(dash,m,sheet,s,[12,90],{name:'PHILIPS',ink:'#8dffc0',back:['#0b2417','#06150d'],glow:green});
 yield;heater(dash,m,sheet,s,[12,156],{h:62,glow:green,ring:mint});
 yield;const deck=tunnel(cabin,{line:[[-.44,.52],[-.30,.510],[-.18,.490],[-.05,.480],[.12,.470],[.24,.460],[.40,.450],[1.02,.440]],w:.100});
 deck.tray(0,.110,.12,.12,{r:.012});
 yield;const shift=gearLever(dash.group,m,sheet,{at:deck.on(0,-.050,.004),gears:5,left:false,shape:'ball',cap:mint,ring:m.trim,lift:.125,scale:1});
 yield;const pull=handbrake(dash.group,m,deck.on(0,.300,.012),{length:.19,grip:m.trim,button:mint});
 yield;column(dash,m,{sheet,size:[.115,.080,.21]});pedals(dash,m,{});
 // The speed, the gear, the distance and the fuel, green on black. There are no needles and no rev counter.
 const W=640,H=160,screen=paintedLabel(W,H,()=>{});screen.defines={...screen.defines,GLOW:1};
 dash.add(new T.PlaneGeometry(.268,.067),screen,[0,.921,-.3890],[-.10,0,0]);
 let last='';
 const figures=(dt,car)=>{
  if(!screen.map)return;
  const kmh=Math.round(Math.abs(car.speed)*3.6),g=currentGear(car),gear=g===0?'N':g<0?'R':String(g),bars=Math.ceil(8*T.MathUtils.clamp(car.fuelFraction??1,0,1)),km=(car.km??0).toFixed(1).replace('.',','),stop=!!(car.locked||car.hand),key=[kmh,gear,bars,km,stop].join();
  if(key===last)return;last=key;
  const c=screen.map.image.getContext('2d'),ink='#7dffb4';c.setTransform(1,0,0,1,0,0);c.fillStyle='#050908';c.fillRect(0,0,W,H);
  text(c,String(kmh),W*.46,H*.52,132,ink,240);text(c,'km/h',W*.70,H*.74,30,ink);text(c,gear,W*.70,H*.34,60,ink);
  for(let i=0;i<8;i++){c.globalAlpha=i<bars?1:.16;c.fillStyle=bars<2?'#ff8a3a':ink;c.fillRect(24+i*17,34,12,40)}c.globalAlpha=1;
  text(c,'DEGVIELA',90,100,22,ink);text(c,km+' km',W*.88,H*.34,30,ink,130);if(stop)text(c,'STOP',W*.88,H*.72,34,'#ff4a36');
  screen.map.needsUpdate=true;
 };
 const none=()=>new T.Object3D(),panel={needles:[none(),none()],update(){}};
 yield;const wheel=steeringWheel(dash.group,look,m,sheet,{name:'Twingo wheel',radius:.184,thick:[.0145,.0165],stitch:false,grip:m.trim,cast:m.trim,castDepth:.020,
  spokes:[[-60,40],[60,40],[118,34],[174,24],[174,-6],[126,-12],[92,-44],[100,-104],[96,-148],[68,-160],[52,-106],[36,-68],[-36,-68],[-52,-106],[-68,-160],[-96,-148],[-100,-104],[-92,-44],[-126,-12],[-174,-6],[-174,24],[-118,34]],
  pad:[[-62,42],[0,52],[62,42],[80,18],[70,-24],[44,-58],[0,-66],[-44,-58],[-70,-24],[-80,18]],padMat:m.charcoal,padDepth:.044,badge:'renault',badgeSize:.026,badgeY:0,horn:-.044});
 yield;return yield*complete(cabin,{name:'Twingo',wheel,panel,shift,brake:pull,extra:[figures]});
}
