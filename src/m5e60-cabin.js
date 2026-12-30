// Driver's place of the BMW M5 E60: one long hood over two big dials and the iDrive screen, the vents and a low
// climate panel under it, brushed metal across the dash, the SMG selector with the iDrive knob behind it and the M wheel.
import * as T from 'three';
import {bmwOrange as orange,bmwSpill,navigation} from './bmw-instruments.js';
import {cabinShell} from './cabin-shell.js';
import {binnacle,column,dashBody,driver,gearLever,handbrake,icons,instrumentPanel,keys,knob,lightSwitch,onFace,pedals,plate,printSheet,steeringWheel,text,vent,wheelKeys} from './cabin-parts.js';
import {display,key,stack,tunnel,unit} from './cabin-console.js';
import {complete,padTo} from './dash-vw.js';

const pi=Math.PI,SCREEN=.052;
function badge(c){
 c.fillStyle='#101116';c.fillRect(0,0,180,76);
 c.transform(1,0,-.44,1,32,0);
 ['#48b3fc','#273890','#e62836'].forEach((col,i)=>{c.fillStyle=col;c.fillRect(3+i*21,8,21,60)});
 c.textAlign='left';c.textBaseline='alphabetic';c.font='900 83px Arial';c.fillStyle='#eff2f8';c.fillText('M',66,68,85);
}
function fill(c,h){const g=c.createLinearGradient(0,0,0,h);['#2a2b2d','#1e1f21','#141517'].forEach((v,i)=>g.addColorStop(i/2,v));c.fillStyle=g;c.fillRect(0,0,192,h)}

export function*m5e60Interior(parent,spec,{paint}={}){
 const cabin=yield*cabinShell(parent,'m5e60',{paint,glow:bmwSpill,seat:'hide',seatSide:'hide',cloth:'leather',
  tints:{charcoal:0x232426,cloth:0x1d1e20,pillar:0xa3a29c,headliner:0xb4b2ab},dashTop:.915,dashFront:-.33});
 const {dash,m,look}=cabin,sheet=printSheet(look);
 yield;const metal=look.material(0x94989c,{layer:3,tiles:11,relief:.26,tone:.18,rough:.30,metal:.8});
 yield;const {front}=dashBody(cabin,{top:padTo(cabin.shell,[-.64,.912],[-.50,.920],[-.42,.918],[-.366,.908],[-.340,.893],[-.330,.874],[-.336,.862]),
  band:[.862,.812],strip:[.786,.046,metal,.0055],low:[.757,.56],lowMat:m.leather,airbag:[.60,.838,-.302],sheet,hood:[.225,.29,.12]});
 yield;binnacle(cabin,{w:.250,flat:3.6,list:[[.086,-.71],[.136,-.566],[.156,-.418],[.158,-.347],[.156,-.306],[.151,-.293],[.142,-.289],[.135,-.298],[.132,-.390]],mat:m.leather,sag:.030});
 // The hood runs on over the screen in the middle, a little lower.
 yield;binnacle(cabin,{x:SCREEN,w:.150,flat:5,list:[[.080,-.71],[.118,-.566],[.139,-.440],[.142,-.360],[.140,-.314],[.135,-.302],[.127,-.298],[.119,-.307],[.116,-.400]],mat:m.leather,sag:.016,floor:false});
 const nav=navigation(),lean=[-.13,-.07,0,'YXZ'],at=onFace([SCREEN,.878,-.316],lean);
 dash.add(plate(.250,.112,.010,.06,.003),m.black,at(0,0,0),lean);
 dash.add(plate(.196,.098,.006,.010,.0015),m.trim,at(0,.001,.0015),lean);
 const screen=new T.Mesh(new T.PlaneGeometry(.150,.0844),nav.display);screen.name='M5 iDrive';screen.position.set(...at(0,.001,.0040));screen.rotation.set(...lean);dash.group.add(screen);
 yield;for(const s of [-1,1])vent(dash,m,[s*.690,.836,front(.690,.836)-.002],.120,.040,{turn:s*.10,edge:m.satin});
 yield;const s=stack(cabin,{x:SCREEN-.016,y:.690,z:-.262,w:.222,h:.264,r:.007,turn:-.07,lean:-.28,mat:m.leather});
 yield;for(const u of [-1,1])vent(dash,m,s.p(u*.0560,.104,.003),.100,.044,{lean:-.28,turn:-.07,frame:m.black,upright:2,ring:.004,edge:m.satin});
 const row=s.at(111,60)[1];
 yield;keys(dash,m,sheet,s.p,s.rot,[[0,row,.046,.014,icons.hazard],[-.050,row,.042,.013,'DSC',.5],[.050,row,.042,.013,icons.lock]],orange);
 // Climate control with its three wheels, the slot for discs and the eight programmable keys.
 yield;unit(dash,m,sheet,s,[15,74,192,66],c=>{
  fill(c,66);display(c,60,7,72,15,['#321303','#1d0b02'],'#ff8a2c',[['21,5°   21,5°',36,8,8.6]]);
  for(const [i,t] of ['AUTO',icons.fan,icons.around,'MAX'].entries())key(c,54+i*21.5,29,20.5,13,t,4.8);
  for(const [i,t] of [icons.front,icons.rear,icons.snow,'ALL'].entries())key(c,54+i*21.5,46,20.5,13,t,4.8);
 },{glow:orange});
 for(const u of [38,184])knob(dash,m,onFace(s.mm(u,108,.004),s.rot),s.rot,.0170,.015,{cap:m.trim,skirt:m.satin,angle:u<90?-.3:.3});
 yield;unit(dash,m,sheet,s,[15,148,192,46],c=>{
  fill(c,46);c.fillStyle='#050506';c.beginPath();c.roundRect(34,6,124,7,2);c.fill();
  for(let i=0;i<8;i++)key(c,24+i*18.2,24,17.2,13,String(i+1),6);
 },{glow:orange});
 yield;dash.add(plate(.200,.040,.006,.006,.0015),metal,s.p(0,s.at(111,226)[1],.002),s.rot);
 yield;const deck=tunnel(cabin,{x:.020,w:.126,line:[[-.44,.60],[-.30,.592],[-.18,.566],[-.05,.558],[.12,.550],[.24,.535],[.40,.51],[1.02,.49]]});
 deck.lay(plate(.196,.330,.020,.006,.002),metal,0,-.010,.0015);deck.lay(plate(.090,.130,.018,.006,.002),m.black,0,-.080,.0040);
 yield;for(const side of [-1,1])for(const z of [-.115,-.070,-.025])deck.lay(plate(.026,.034,.005,.006,.0015),m.trim,side*.068,z,.0042);
 // The iDrive knob behind the selector.
 deck.lay(plate(.074,.074,.037,.006,.002),m.black,0,.060,.0040);
 yield;const wheelAt=deck.on(0,.060,.008);dash.rod(m.trim,wheelAt,[wheelAt[0],wheelAt[1]+.024,wheelAt[2]],.024,32);dash.rod(m.chrome,[wheelAt[0],wheelAt[1]+.0235,wheelAt[2]],[wheelAt[0],wheelAt[1]+.0262,wheelAt[2]],.0215,32);dash.rod(m.leather,[wheelAt[0],wheelAt[1]+.026,wheelAt[2]],[wheelAt[0],wheelAt[1]+.0275,wheelAt[2]],.0185,32);
 deck.rest(.29,.64,.160,.612);
 yield;const shift=gearLever(dash.group,m,sheet,{at:deck.on(0,-.080,.006),gears:0,scale:.86,ring:m.chrome});
 yield;const pull=handbrake(dash.group,m,deck.on(-.066,.275,.014),{length:.18});
 lightSwitch(dash,m,sheet,onFace([-.690,.706,front(-.690,.706)+.006],[-.25,.06,0]),[-.25,.06,0],orange,.026);
 yield;column(dash,m,{sheet});pedals(dash,m,{});
 yield;const panel=instrumentPanel(dash.group,look,m,sheet,{name:'M5',at:[driver,.873,-.324],limits:{revs:spec.revs,dial:spec.dial,red:spec.redline},glow:orange,rings:m.chrome,ringWidth:.0016,
  gauges:[['speed',-.070,.002,.060],['rpm',.070,.002,.060],['fuel',-.152,-.022,.0205],['temp',.152,-.022,.0205]],needle:0xe8371f,needleGlow:[1,.12,.02],
  style:{size:1.0,face:['#1a1b1d','#0b0c0d']},back:part=>part.add(plate(.444,.150,.04,.01),m.black,[0,-.010,0]),
  lcd:[0,-.052,.076,.022,(c,{gear,trip,abs,w,h})=>{c.fillStyle='#1f0e03';c.fillRect(0,0,w,h);text(c,trip+' km',w*.36,h*.54,h*.58,'#ff8a2c',w*.64);text(c,gear,w*.86,h*.54,h*.84,'#ff8a2c');if(abs)text(c,'ABS',w*.70,h*.54,h*.36,'#ffb545')},5000],telltales:[0,.036]});
 const threads=[0x33668d,0x263967,0x773236].map(c=>look.material(c,{rough:.8}));
 yield;const wheel=steeringWheel(dash.group,look,m,sheet,{name:'M5 E60 wheel',radius:.185,thick:[.0176,.0212],rests:[[.51,.017],[pi-.51,.017],[0,.007,.22],[pi,.007,.22]],threads,
  spokes:[[-60,48],[60,48],[112,34],[172,24],[172,-20],[126,-26],[92,-40],[56,-74],[31,-108],[25,-172],[-25,-172],[-31,-108],[-56,-74],[-92,-40],[-126,-26],[-172,-20],[-172,24],[-112,34]],
  pad:[[-56,46],[0,52],[56,46],[78,26],[80,0],[62,-36],[36,-60],[0,-67],[-36,-60],[-62,-36],[-80,0],[-78,26]],badge:'bmw',badgeSize:.0232,badgeY:-.002,horn:-.046,
  extra(w){
   for(const k of [-1,1]){
    wheelKeys(w,m,sheet,[k*.115,.006,.0192],[-.06,k*-.10,0],.050,.036,k<0?[['▲','☎'],['▼','R/T']]:[['+','M'],['−','✱']],orange);
    // The shift paddles behind the rim.
    w.add(plate(.052,.080,.014,.005,.0015),m.trim,[k*.128,.040,-.020],[0,0,k*-.32]);
   }
   w.box(m.black,[0,-.134,.0140],[.029,.014,.004],.001);
   w.add(sheet.plane(.026,.011,sheet.cell(180,76,.9,badge)),sheet.material,[0,-.134,.0163]);
  }});
 yield;return yield*complete(cabin,{name:'M5 E60',wheel,panel,shift,brake:pull,monitor:{screen,toggle:nav.toggle},extra:[(dt,car,sky,radar)=>nav.update(dt,car,sky,radar)]});
}
