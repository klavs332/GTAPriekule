// The dashboards of the BMW 3 Touring (E91), the Volvo XC60, the Mercedes CLS and the Volkswagen T5.
import * as T from 'three';
import {bmwOrange as orange,bmwSpill} from './bmw-instruments.js';
import {cabinShell} from './cabin-shell.js';
import {binnacle,column,dashBody,driver,gearLever,gearsOf,handbrake,icons,instrumentPanel,keys,knob,lightSwitch,onFace,pedals,plate,printSheet,steeringWheel,text,tube,vent,wheelKeys} from './cabin-parts.js';
import {display,heater,key,radio,stack,tunnel,unit} from './cabin-console.js';
import {complete,padTo} from './dash-vw.js';

const pi=Math.PI;
const arms3=(top,low,foot=24)=>[[-58,46],[58,46],[116,36],[172,top],[172,low],[122,low-6],[76,-38],[44,-80],[foot+2,-122],[foot,-172],[-foot,-172],[-foot-2,-122],[-44,-80],[-76,-38],[-122,low-6],[-172,low],[-172,top],[-116,36]];

/** E90/E91: a wide, flat dash with one metal strip across, orange light. */
export function*e91Dash(parent,spec,{revs=6000,redline=4800,paint}={}){
 const cabin=yield*cabinShell(parent,'e91',{paint,glow:bmwSpill,seat:'hide',seatSide:'hide',cloth:'leather',
  tints:{charcoal:0x2a2b2c,cloth:0x655247,pillar:0x9d9b95,headliner:0xb0aea6},dashTop:.915,dashFront:-.33});
 const {dash,m,look}=cabin,sheet=printSheet(look);
 yield;const {front}=dashBody(cabin,{top:padTo(cabin.shell,[-.64,.912],[-.50,.920],[-.42,.918],[-.366,.908],[-.340,.893],[-.330,.874],[-.336,.862]),
  band:[.862,.812],strip:[.786,.046,m.satin,.0055],low:[.757,.56],lowMat:m.leather,airbag:[.60,.838,-.302],sheet,hood:[.225,.29,.12]});
 yield;binnacle(cabin,{w:.252,flat:3.4,list:[[.086,-.71],[.136,-.566],[.156,-.418],[.158,-.347],[.156,-.306],[.151,-.293],[.142,-.289],[.135,-.298],[.132,-.390]],mat:m.leather,sag:.034});
 yield;for(const s of [-1,1])vent(dash,m,[s*.690,.836,front(.690,.836)-.002],.120,.040,{turn:s*.10,edge:m.satin});
 yield;const s=stack(cabin,{x:.030,y:.704,z:-.262,w:.220,h:.292,r:.007,turn:-.06,lean:-.28});
 yield;for(const u of [-1,1])vent(dash,m,s.p(u*.0560,.120,.003),.092,.038,{lean:-.28,turn:-.06,frame:m.black,upright:2,ring:.004,edge:m.satin});
 const row=s.at(110,62)[1];
 yield;keys(dash,m,sheet,s.p,s.rot,[[0,row,.050,.015,icons.hazard],[-.052,row,.040,.013,'DSC',.5],[.052,row,.040,.013,icons.lock]],orange);
 // Radio "Professional" with its long display, then the automatic climate control.
 yield;unit(dash,m,sheet,s,[14,76,192,86],c=>{
  c.fillStyle=gradientOf(c,86,'#2b2c2e','#1f2022','#141517');c.fillRect(0,0,192,86);
  display(c,34,7,124,24,['#321303','#1d0b02'],'#ff8a2c',[['PRIEKULE FM',42,8.5,9.5],['100.6 MHz   ST',36,18.5,6.4],['TP',112,8.5,6]]);
  c.fillStyle='#050506';c.beginPath();c.roundRect(36,35,120,8,2);c.fill();
  for(let i=0;i<6;i++)key(c,34+i*20.8,48,19.8,12,String(i+1),6);
  for(const [i,t] of ['FM','AM','CD','MODE','TONE','MENU'].entries())key(c,34+i*20.8,63,19.8,12,t,4.6);
  for(const [i,t] of ['◀','▶'].entries()){key(c,8+i*165,8,14,22,t,6)}
 },{glow:orange});
 knob(dash,m,onFace(s.mm(29,130,.004),s.rot),s.rot,.0125,.014,{cap:m.trim,skirt:m.satin,angle:-.5});knob(dash,m,onFace(s.mm(191,130,.004),s.rot),s.rot,.0125,.014,{cap:m.trim,skirt:m.satin,angle:.4});
 yield;unit(dash,m,sheet,s,[14,170,192,58],c=>{
  c.fillStyle=gradientOf(c,58,'#292a2c','#1d1e20','#131416');c.fillRect(0,0,192,58);
  display(c,60,6,72,15,['#321303','#1d0b02'],'#ff8a2c',[['21,5°   21,5°',36,8,8.6]]);
  for(const [i,t] of ['AUTO',icons.fan,icons.around,'MAX'].entries())key(c,54+i*21.5,27,20.5,11,t,4.8);
  for(const [i,t] of [icons.front,icons.rear,icons.snow,'ALL'].entries())key(c,54+i*21.5,41,20.5,11,t,4.8);
 },{glow:orange});
 yield;for(const u of [40,180])knob(dash,m,onFace(s.mm(u,199,.004),s.rot),s.rot,.0170,.017,{cap:m.trim,skirt:m.satin,angle:u<90?-.3:.3});
 yield;unit(dash,m,sheet,s,[14,236,192,42],c=>{c.fillStyle='#17181a';c.fillRect(0,0,192,42);c.fillStyle='#060607';c.beginPath();c.roundRect(70,4,52,7,3);c.fill()},{raise:.004});
 yield;const deck=tunnel(cabin,{x:.014,w:.120,line:[[-.44,.60],[-.30,.592],[-.18,.566],[-.05,.558],[.12,.550],[.24,.535],[.40,.51],[1.02,.49]]});
 deck.lay(plate(.170,.300,.020,.006,.002),m.satin,0,-.030,.0015);deck.lay(plate(.130,.170,.020,.006,.002),m.black,0,-.070,.0040);deck.tray(-.035,.085,.075,.065);deck.lay(plate(.052,.052,.026,.012,.003),m.trim,.052,.085,.012);
 deck.rest(.28,.64,.158,.612);
 yield;const shift=gearLever(dash.group,m,sheet,{at:deck.on(0,-.070,.006),gears:gearsOf('e91'),left:true,shape:'pear',ring:m.chrome});
 yield;const pull=handbrake(dash.group,m,deck.on(-.058,.265,.014),{length:.18});
 lightSwitch(dash,m,sheet,onFace([-.690,.706,front(-.690,.706)+.006],[-.25,.06,0]),[-.25,.06,0],orange,.026);
 yield;column(dash,m,{sheet,key:false});pedals(dash,m,{});
 const start=onFace([-.150,.775,-.262],[-.27,0,0]);knob(dash,m,start,[-.27,0,0],.0145,.006,{cap:m.satin,skirt:m.black,ribs:0,angle:3.1});
 yield;const panel=instrumentPanel(dash.group,look,m,sheet,{name:'E91',at:[driver,.873,-.324],limits:{revs,dial:spec.dial,red:redline},glow:orange,rings:m.chrome,ringWidth:.0016,
  gauges:[['speed',-.086,-.002,.060],['rpm',.086,-.002,.060],['fuel',-.170,-.030,.0215],['temp',.170,-.030,.0215]],needle:0xff5a2a,needleGlow:[1,.20,.02],
  style:{size:1.0,face:['#1a1b1d','#0c0d0e']},back:part=>part.add(plate(.440,.150,.04,.01),m.black,[0,-.010,0]),
  lcd:[0,-.052,.074,.020,(c,{gear,trip,abs,w,h})=>{c.fillStyle='#1f0e03';c.fillRect(0,0,w,h);text(c,trip+' km',w*.36,h*.54,h*.62,'#ff8a2c',w*.64);text(c,gear,w*.86,h*.54,h*.80,'#ff8a2c');if(abs)text(c,'ABS',w*.70,h*.54,h*.36,'#ffb545')},5000],telltales:[0,.036]});
 yield;const wheel=steeringWheel(dash.group,look,m,sheet,{name:'E91 wheel',radius:.186,thick:[.0168,.0205],rests:[[.50,.015],[pi-.50,.015],[.02,.006,.3],[pi-.02,.006,.3]],spokes:arms3(24,-22,22),
  pad:[[-52,46],[0,51],[52,46],[72,28],[76,0],[60,-36],[34,-60],[0,-66],[-34,-60],[-60,-36],[-76,0],[-72,28]],badge:'bmw',badgeSize:.0235,badgeY:-.004,horn:-.044,
  extra(w){for(const k of [-1,1]){wheelKeys(w,m,sheet,[k*.112,.006,.0190],[-.05,k*-.10,0],.052,.034,k<0?[['▲','R/T'],['▼','☎']]:[['+','I/O'],['−','RES']],orange);
   w.add(plate(.010,.058,.004,.004),m.satin,[k*.0165,-.122,.0168],[0,0,k*.05])}}});
 yield;return yield*complete(cabin,{name:'E91',wheel,panel,shift,brake:pull});
}
function gradientOf(c,h,...colours){const g=c.createLinearGradient(0,0,0,h);colours.forEach((v,i)=>g.addColorStop(i/(colours.length-1),v));return g}

/** Volvo XC60: the thin console that floats in front of the dash, turned to the driver. */
export function*xc60Dash(parent,spec,{revs,redline,paint}={}){
 const cool=[.62,.95,.86],cabin=yield*cabinShell(parent,'xc60',{paint,seat:'hide',seatSide:'hide',cloth:'leather',strip:null,glow:[.045,.065,.06],bonnet:[.80,1.05,.10],
  tints:{charcoal:0x2c2d2f,cloth:0x4a3f36,leather:0x232324,pillar:0xa4a19a,headliner:0xbab7ae,trim:0x222326},dashTop:.915,dashFront:-.33});
 const {dash,m,look}=cabin,sheet=printSheet(look),alu=look.material(0x9da1a4,{layer:3,tiles:9,relief:.22,tone:.16,rough:.32,metal:.8});
 yield;const {front}=dashBody(cabin,{top:padTo(cabin.shell,[-.66,.922],[-.52,.922],[-.42,.916],[-.360,.900],[-.330,.876],[-.316,.850],[-.322,.838]),
  band:[.840,.796],strip:[.770,.040,alu,.0050],low:[.744,.56],lowMat:m.trim,crown:.020,airbag:[.60,.858,-.312],sheet,gap:[-.112,.136]});
 yield;binnacle(cabin,{w:.240,flat:2.9,mat:m.charcoal,sag:.030,list:[[.090,-.70],[.142,-.56],[.166,-.418],[.168,-.347],[.166,-.304],[.160,-.291],[.151,-.287],[.143,-.296],[.139,-.390]]});
 yield;for(const s of [-1,1])vent(dash,m,[s*.700,.822,front(.700,.822)],.076,.070,{turn:s*.10,edge:m.satin,slats:6,r:.010});
 yield;const s=stack(cabin,{x:.016,y:.700,z:-.236,w:.196,h:.330,r:.022,turn:-.13,lean:-.33,depth:.024,mat:alu,face:m.gloss});
 // The storage space behind the console stays dark.
 dash.box(m.black,[.016,.64,-.40],[.24,.34,.10],.02);
 yield;for(const u of [-1,1])vent(dash,m,s.p(u*.0500,.132,.002),.080,.046,{lean:-.33,turn:-.13,frame:alu,upright:2,ring:.004,slats:5,r:.008,wheel:false});
 yield;unit(dash,m,sheet,s,[16,72,164,62],c=>{
  c.fillStyle='#0a0b0d';c.fillRect(0,0,164,62);display(c,8,6,148,50,['#0f2b45','#081a2c'],'#e6f3ff',[['PRIEKULE FM',74,14,13],['100.6 MHz',74,29,9],['21,5°',18,42,9],['21,5°',130,42,9]]);
 },{glow:cool,scale:2.4});
 const legend=(c,t,x,y)=>text(c,t,x,y,4.6,'#e6e9e8');
 yield;unit(dash,m,sheet,s,[12,140,172,110],c=>{
  c.fillStyle=gradientOf(c,110,'#1d1f22','#15161a','#0f1012');c.fillRect(0,0,172,110);
  for(let i=0;i<12;i++)key(c,56+i%3*20.4,9+Math.floor(i/3)*16.4,19,14.6,'123456789*0#'[i],7);
  for(const [i,t] of ['FM','AM','CD','AUX'].entries())key(c,10,9+i*16.4,20,14.6,t,5);
  for(const [i,t] of ['MENU','OK','EXIT','TEL'].entries())key(c,142,9+i*16.4,20,14.6,t,4.8);
  // The little man that shows where the air goes.
  c.strokeStyle='#e8ecea';c.lineWidth=1.6;c.beginPath();c.arc(82,82,3,0,2*pi);c.moveTo(82,86);c.lineTo(80,96);c.lineTo(90,98);c.lineTo(92,106);c.stroke();
  for(const [i,t] of [icons.front,icons.rear,icons.snow,'AUTO'].entries())key(c,i<2?14+i*24:112+(i-2)*24,86,22,14,t,5);
 },{glow:cool,scale:2.6});
 for(const [u,v] of [[43,164],[43,197],[153,164],[153,197]])knob(dash,m,onFace(s.mm(u,v,.004),s.rot),s.rot,.0120,.014,{cap:m.trim,skirt:alu,angle:.3});
 yield;{const row=s.at(98,266)[1];keys(dash,m,sheet,s.p,s.rot,[[-.052,row,.038,.017,icons.seat],[0,row,.048,.017,icons.hazard],[.052,row,.038,.017,icons.seat]],cool)}
 yield;const deck=tunnel(cabin,{x:.014,w:.124,line:[[-.44,.55],[-.30,.548],[-.18,.548],[-.05,.555],[.12,.555],[.24,.545],[.40,.52],[1.02,.50]]});
 deck.lay(plate(.150,.200,.024,.008,.003),alu,0,-.060,.002);deck.lay(plate(.112,.150,.016,.006,.002),m.gloss,0,-.060,.0045);deck.cup(-.042,.115,.036);deck.cup(.042,.115,.036);deck.rest(.26,.64,.168,.625);
 yield;const shift=gearLever(dash.group,m,sheet,{at:deck.on(0,-.055,.008),gears:0,ring:alu,cap:m.leather});
 lightSwitch(dash,m,sheet,onFace([-.690,.706,front(-.690,.706)+.006],[-.25,.06,0]),[-.25,.06,0],cool,.024);
 yield;column(dash,m,{sheet,key:false});pedals(dash,m,{automatic:true});
 yield;const panel=instrumentPanel(dash.group,look,m,sheet,{name:'XC60',at:[driver,.874,-.324],limits:{revs,dial:spec.dial,red:redline},glow:cool,rings:alu,ringWidth:.0036,
  gauges:[['speed',-.090,-.002,.060],['rpm',.090,-.002,.060],['fuel',0,.030,.020,{face:['#0e1012','#0a0b0c']}]],needle:0xff5a2a,needleGlow:[1,.24,.05],
  style:{size:1.0,face:['#24282b','#0f1113'],ink:'#f3f6f5'},back:part=>part.add(plate(.420,.150,.05,.01),m.black,[0,-.010,0]),
  lcd:[0,-.026,.046,.044,(c,{gear,trip,abs,w,h})=>{c.fillStyle='#0b1518';c.fillRect(0,0,w,h);text(c,gear,w*.5,h*.36,h*.5,'#d9f3ea');text(c,trip+' km',w*.5,h*.80,h*.22,'#d9f3ea',w*.92);if(abs)text(c,'ABS',w*.84,h*.18,h*.15,'#ffb545')},5200],telltales:[0,-.060]});
 yield;const wheel=steeringWheel(dash.group,look,m,sheet,{name:'XC60 wheel',radius:.188,rests:[[.46,.013],[pi-.46,.013]],spokes:arms3(26,-18,30),
  pad:[[-56,48],[0,54],[56,48],[76,30],[78,-2],[62,-40],[36,-64],[0,-70],[-36,-64],[-62,-40],[-78,-2],[-76,30]],badge:'volvo',badgeSize:.028,badgeY:.000,horn:-.046,
  extra(w){for(const k of [-1,1])wheelKeys(w,m,sheet,[k*.114,.008,.0190],[-.05,k*-.10,0],.050,.040,k<0?[['+','CRUISE'],['−','0']]:[['▲','☎'],['▼','ENTER']],cool);
   w.add(plate(.036,.060,.012,.004),alu,[0,-.122,.0160]);w.add(plate(.022,.046,.008,.004),m.trim,[0,-.122,.0172])}});
 yield;return yield*complete(cabin,{name:'XC60',wheel,panel,shift});
}

/** Mercedes CLS (W219): a sweep of walnut from door to door, chrome, light leather. */
export function*clsDash(parent,spec,{revs,redline,paint}={}){
 const pale=[.95,.88,.72],cabin=yield*cabinShell(parent,'cls500',{paint,seat:'hide',seatSide:'hide',cloth:'hide',glow:[.06,.055,.045],bonnet:[.78,1.25,.12],
  tints:{charcoal:0x242325,cloth:0x9b8a70,leather:0x242326,pillar:0xaaa598,headliner:0xc0baab,carpet:0x2b2824,trim:0x212022},dashTop:.915,dashFront:-.33});
 const {dash,m,look}=cabin,sheet=printSheet(look),wood=look.material(0x5e3218,{layer:4,tiles:2.7,relief:.06,tone:.95,rough:.07});
 yield;const {front}=dashBody(cabin,{top:padTo(cabin.shell,[-.78,.930],[-.60,.930],[-.44,.924],[-.370,.910],[-.338,.888],[-.324,.862],[-.330,.850]),
  band:[.852,.826],strip:[.776,.086,wood,.0085],low:[.727,.55],lowMat:m.leather,crown:.018,airbag:[.60,.872,-.318],sheet,hood:[.225,.29,.12]});
 for(const k of [-1,1])for(const [a,b] of k<0?[[-.79,-.605]]:[[.15,.79]])tube(dash,m.chrome,Array.from({length:9},(_,i)=>{const x=a+(b-a)*i/8;return [x,.729-.018*x*x,front(x,.729)+.006]}),.0016,5,16);
 yield;binnacle(cabin,{w:.256,flat:3.1,mat:m.leather,sag:.034});
 yield;for(const s of [-1,1])vent(dash,m,[s*.690,.842,front(.690,.842)-.004],.105,.040,{turn:s*.10,edge:m.chrome,r:.012,frame:m.chrome,ring:.0028});
 yield;const s=stack(cabin,{x:.018,y:.700,z:-.256,w:.226,h:.300,r:.010,turn:-.03,lean:-.27,face:wood,mat:m.leather});
 yield;for(const u of [-1,1])vent(dash,m,s.p(u*.0555,.122,.002),.092,.040,{lean:-.27,turn:-.03,frame:m.chrome,upright:2,ring:.0028,edge:m.chrome,r:.012,wheel:false});
 yield;unit(dash,m,sheet,s,[13,62,200,100],c=>{
  c.fillStyle=gradientOf(c,100,'#2d2e30','#1f2022','#151618');c.fillRect(0,0,200,100);
  display(c,40,7,120,68,['#1b3a5c','#0b1c30'],'#eef4fa',[['COMAND',26,8,8],['Radio',60,26,11],['PRIEKULE FM  100.6',60,42,11],['Priekule',98,60,8]]);
  c.fillStyle='#6f93b8';c.fillRect(44,22,112,.6);
  for(const [i,t] of ['RADIO','CD','NAVI','TEL'].entries())key(c,6,8+i*17,28,15.4,t,5);for(const [i,t] of ['1 2','3 4','5 6','* 0 #'].entries())key(c,166,8+i*17,28,15.4,t,6);
  for(let i=0;i<5;i++)key(c,42+i*23.6,82,22.4,12,['◀','▶','MENU','ESC','♪'][i],5);
 },{glow:pale,scale:2.5});
 yield;for(const u of [27,199])knob(dash,m,onFace(s.mm(u,150,.004),s.rot),s.rot,.0110,.013,{cap:m.trim,skirt:m.chrome,angle:.2});
 yield;unit(dash,m,sheet,s,[13,170,200,50],c=>{
  c.fillStyle=gradientOf(c,50,'#2a2b2d','#1d1e20','#141517');c.fillRect(0,0,200,50);
  display(c,62,5,76,15,['#26210f','#171408'],'#ffe9b8',[['21,5°   AUTO   21,5°',38,8,7]]);for(let i=0;i<8;i++)key(c,40+i*15.2,27,14.2,14,[icons.front,'AUTO',icons.around,icons.fan,icons.fan,icons.snow,'OFF',icons.rear][i],4);
 },{glow:pale});
 yield;for(const u of [32,194])knob(dash,m,onFace(s.mm(u,195,.004),s.rot),s.rot,.0150,.014,{cap:m.trim,skirt:m.chrome,angle:u<90?-.2:.4});
 yield;{const row=s.at(113,234)[1];keys(dash,m,sheet,s.p,s.rot,[[-.075,row,.034,.016,icons.seat],[-.038,row,.034,.016,'ESP',.4],[0,row,.036,.018,icons.hazard],[.038,row,.034,.016,icons.lock],[.075,row,.034,.016,icons.seat]],pale)}
 yield;const deck=tunnel(cabin,{x:.016,w:.126,line:[[-.44,.61],[-.30,.60],[-.18,.575],[-.05,.566],[.12,.560],[.24,.550],[.40,.53],[1.02,.50]],mat:m.leather});
 deck.lay(plate(.196,.400,.030,.006,.003),wood,0,-.030,.002);deck.lay(plate(.062,.150,.014,.006,.002),m.gloss,0,-.090,.0045);tube(dash,m.chrome,[[-.036,-.170],[.036,-.170],[.036,-.010],[-.036,-.010]].map(([u,z])=>deck.on(u,z,.0055)),.0014,5,30,true);
 deck.lay(plate(.150,.090,.012,.008,.003),wood,0,.105,.006);deck.rest(.24,.66,.190,.630,m.hide);
 yield;const shift=gearLever(dash.group,m,sheet,{at:deck.on(0,-.080,.004),gears:0,cap:m.leather,ring:m.chrome});
 lightSwitch(dash,m,sheet,onFace([-.690,.692,front(-.690,.692)+.006],[-.25,.06,0]),[-.25,.06,0],pale,.026);
 yield;column(dash,m,{sheet,key:false});pedals(dash,m,{automatic:true,metal:true});
 yield;const panel=instrumentPanel(dash.group,look,m,sheet,{name:'CLS',at:[driver,.876,-.324],limits:{revs,dial:spec.dial,red:redline},glow:pale,rings:m.chrome,ringWidth:.0022,
  gauges:[['fuel',-.148,-.010,.0385],['speed',-.012,.000,.066],['rpm',.132,-.008,.050]],needle:0xf0401c,needleGlow:[1,.22,.06],
  style:{size:.98,face:['#2a2d31','#15171a'],ink:'#f5f4ee',every:20,numbers:.66},back:part=>part.add(plate(.450,.155,.055,.01),m.black,[0,-.010,0]),
  lcd:[-.012,-.040,.044,.018,(c,{gear,trip,w,h})=>{c.fillStyle='#17140c';c.fillRect(0,0,w,h);text(c,trip,w*.36,h*.54,h*.68,'#ffe9b8',w*.62);text(c,gear,w*.84,h*.54,h*.84,'#ffe9b8')},5600],telltales:[.068,.050]});
 yield;const wheel=steeringWheel(dash.group,look,m,sheet,{name:'CLS wheel',radius:.188,thick:[.0165,.0195],rests:[[.44,.012],[pi-.44,.012]],
  lower:[[-.42,.42,m.leather],[.42,pi-.42,wood],[pi-.42,pi+.42,m.leather],[pi+.42,2*pi-.42,wood]],
  spokes:[[-62,44],[62,44],[118,38],[174,26],[174,-20],[124,-24],[96,-46],[110,-92],[132,-126],[106,-146],[82,-116],[50,-70],[-50,-70],[-82,-116],[-106,-146],[-132,-126],[-110,-92],[-96,-46],[-124,-24],[-174,-20],[-174,26],[-118,38]],
  pad:[[-60,46],[0,54],[60,46],[80,26],[80,-8],[62,-48],[0,-72],[-62,-48],[-80,-8],[-80,26]],badge:'mercedes',badgeSize:.0265,badgeY:.000,horn:-.046,
  extra(w){for(const k of [-1,1]){wheelKeys(w,m,sheet,[k*.114,.008,.0190],[-.05,k*-.10,0],.048,.036,k<0?[['▲'],['▼']]:[['+','☎'],['−','♪']],pale);w.add(plate(.052,.004,.0015,.004),m.chrome,[k*.114,-.0155,.0195],[-.05,k*-.10,0])}}});
 yield;return yield*complete(cabin,{name:'CLS',wheel,panel,shift});
}

/** Volkswagen T5: a high seat, a flat dash with shelves, the lever on the console, a flat wheel. */
export function*t5Dash(parent,spec,{revs,redline,paint}={}){
 const blue=[.30,.48,1.0],red=[1.0,.11,.05],cabin=yield*cabinShell(parent,'t5',{paint,glow:[.05,.065,.13],bonnet:[.76,.55,.26],mirror:'black',
  tints:{charcoal:0x303236,trim:0x2a2c30,black:0x17181a,cloth:0x353a44,pillar:0x9b9d9f,headliner:0xb2b2ae,carpet:0x1b1c1e},dashTop:.915,dashFront:-.33});
 const {dash,m,look}=cabin,sheet=printSheet(look),silver=look.material(0x8e9296,{rough:.36,metal:.5});
 yield;const {front}=dashBody(cabin,{top:padTo(cabin.shell,[-.72,.898],[-.60,.912],[-.46,.918],[-.390,.914],[-.350,.900],[-.334,.878],[-.338,.866]),
  band:[.866,.790],bandMat:m.trim,low:[.786,.54],crown:.004,airbag:[.42,.832,-.302,-.26,'#7b7d80'],sheet,hood:[.225,.29,.10],end:.83});
 yield;binnacle(cabin,{w:.236,flat:3.6,mat:m.charcoal,sag:.022});
 // Cup holders in the top at both ends.
 yield;for(const x of [-.66,.52,.68]){dash.add(new T.TorusGeometry(.038,.004,6,30).rotateX(pi/2),m.black,[x,.9145,-.45]);dash.add(new T.CircleGeometry(.037,28).rotateX(-pi/2),m.rubber,[x,.9150,-.45])}
 yield;for(const s of [-1,1])vent(dash,m,[s*.715,.826,front(.715,.826)-.002],.100,.060,{turn:s*.10,slats:6});
 yield;const s=stack(cabin,{x:.018,y:.700,z:-.252,w:.216,h:.350,r:.010,lean:-.20,depth:.16,mat:m.trim});
 yield;for(const u of [-1,1])vent(dash,m,s.p(u*.0540,.140,.002),.088,.050,{lean:-.20,frame:m.black,upright:2,ring:.004,slats:6});
 const row=s.at(108,82)[1];
 yield;keys(dash,m,sheet,s.p,s.rot,[[-.081,row,.036,.018,icons.seat],[-.041,row,.036,.018,'ESP',.36],[0,row,.040,.020,icons.hazard],[.041,row,.036,.018,icons.rear],[.081,row,.036,.018,icons.lock]],red);
 yield;radio(dash,m,sheet,s,[17,100],{name:'R 100',body:['#303236','#232528','#17181a']});
 yield;heater(dash,m,sheet,s,[17,164],{h:62,ring:silver,glow:red});
 yield;unit(dash,m,sheet,s,[17,234,182,36],c=>{c.fillStyle='#1b1c1f';c.fillRect(0,0,182,36);c.fillStyle='#060607';c.beginPath();c.roundRect(6,5,170,24,5);c.fill()},{raise:.003});
 // The lever stands on a step of the console, high enough for the hand.
 dash.add(plate(.200,.130,.030,.05,.004),m.trim,[.018,.585,-.140],[-1.05,0,0]);dash.add(plate(.130,.105,.024,.01,.002),m.black,[.018,.588,-.1385],[-1.05,0,0]);
 yield;const shift=gearLever(dash.group,m,sheet,{at:[.018,.590,-.136],gears:gearsOf('t5'),left:false,shape:'ball',ring:silver,lift:.092,scale:1.0});
 dash.box(m.trim,[.018,.47,-.24],[.20,.26,.20],.03);
 lightSwitch(dash,m,sheet,onFace([-.700,.718,front(-.700,.718)+.006],[-.25,.06,0]),[-.25,.06,0],red,.029);
 yield;column(dash,m,{sheet});pedals(dash,m,{});
 yield;const panel=instrumentPanel(dash.group,look,m,sheet,{name:'T5',at:[driver,.872,-.324],limits:{revs,dial:spec.dial,red:redline},glow:blue,rings:silver,ringWidth:.0018,
  gauges:[['rpm',-.096,-.004,.057],['speed',.096,-.004,.057],['temp',-.0205,.036,.0195],['fuel',.0205,.036,.0195]],back:part=>part.add(plate(.420,.150,.03,.01),m.black,[0,-.012,0]),
  lcd:[0,-.026,.048,.040,(c,{gear,trip,abs,w,h})=>{c.fillStyle='#160302';c.fillRect(0,0,w,h);text(c,gear,w*.5,h*.35,h*.52,'#ff4a30');text(c,trip+' km',w*.5,h*.80,h*.25,'#ff4a30',w*.92);if(abs)text(c,'ABS',w*.84,h*.2,h*.17,'#ffb03a')},5200],telltales:[0,-.058]});
 yield;const wheel=steeringWheel(dash.group,look,m,sheet,{name:'T5 wheel',at:[driver,.838,-.055],lean:-.46,radius:.196,thick:[.0150,.0180],stitch:false,grip:m.trim,cast:m.trim,castDepth:.018,
  spokes:[[-60,46],[60,46],[118,36],[182,26],[182,-6],[130,-16],[98,-44],[106,-92],[128,-134],[104,-152],[78,-114],[48,-70],[-48,-70],[-78,-114],[-104,-152],[-128,-134],[-106,-92],[-98,-44],[-130,-16],[-182,-6],[-182,26],[-118,36]],
  pad:[[-64,46],[0,54],[64,46],[84,28],[84,-8],[64,-48],[0,-74],[-64,-48],[-84,-8],[-84,28]],padMat:m.charcoal,badge:'vw',badgeSize:.030,badgeY:-.002,horn:-.050});
 yield;return yield*complete(cabin,{name:'T5',wheel,panel,shift});
}
