// The plain dashboards: Golf 3 and Hyundai Getz.
import * as T from 'three';
import {cabinShell} from './cabin-shell.js';
import {binnacle,column,dashBody,driver,gearLever,handbrake,icons,instrumentPanel,keys,lightSwitch,onFace,pedals,plate,printSheet,roundVent,shaped,steeringWheel,text,vent} from './cabin-parts.js';
import {heater,radio,stack,tunnel,unit} from './cabin-console.js';
import {complete,padTo} from './dash-vw.js';

const pi=Math.PI;
/** Golf 3: hard edges, black plastic, one flat hood that reaches over the dials, windows by hand. */
export function*golf3Dash(parent,spec,{redline=4800,paint,kind='golf3'}={}){
 const green=[.24,.95,.34],cabin=yield*cabinShell(parent,kind,{paint,crank:true,glow:[.02,.07,.03],mirror:'black',
  tints:{charcoal:0x26272a,trim:0x202124,cloth:0x34373d,pillar:0x86868a,headliner:0xa8a7a3},dashTop:.905,dashFront:-.33});
 const {dash,m,look}=cabin,sheet=printSheet(look);
 yield;const {front}=dashBody(cabin,{top:padTo(cabin.shell,[-.62,.908],[-.50,.905],[-.42,.902],[-.360,.898],[-.334,.888],[-.324,.872],[-.328,.862]),
  band:[.866,.790],low:[.786,.56],crown:.010,bandMat:m.trim,airbag:[.55,.828,-.300],sheet,hood:[.235,.275,.12]});
 // A tray under the glass on the passenger's side.
 yield;binnacle(cabin,{w:.262,flat:9,list:[[.080,-.66],[.128,-.53],[.150,-.40],[.153,-.345],[.151,-.306],[.147,-.294],[.139,-.290],[.132,-.298],[.129,-.390]],mat:m.charcoal,sag:.008});
 yield;for(const s of [-1,1])vent(dash,m,[s*.690,.828,front(.690,.828)-.004],.125,.052,{turn:s*.08,slats:4,r:.003,frame:m.trim});
 yield;const s=stack(cabin,{x:.012,y:.712,z:-.262,w:.208,h:.326,r:.004,mat:m.trim});
 yield;for(const u of [-1,1])vent(dash,m,s.p(u*.0520,.132,.002),.088,.046,{lean:-.264,frame:m.black,upright:2,ring:.004,slats:4,r:.003});
 const row=s.at(104,76)[1];
 yield;keys(dash,m,sheet,s.p,s.rot,[[-.080,row,.032,.020,icons.lamp],[-.044,row,.032,.020,icons.rear],[0,row,.042,.020,icons.hazard],[.044,row,.032,.020,'',.3],[.080,row,.032,.020,'',.3]],green);
 yield;heater(dash,m,sheet,s,[13,94],{h:60,glow:green,ink:'#e2e6e0'});
 yield;radio(dash,m,sheet,s,[13,162],{name:'stereo',ink:'#8dff9c',back:['#0b2412','#061509'],glow:green,shown:'PRIEKULE FM'});
 yield;unit(dash,m,sheet,s,[13,226,182,42],c=>{c.fillStyle='#1b1c1e';c.fillRect(0,0,182,42);c.fillStyle='#0a0b0c';c.beginPath();c.roundRect(60,6,62,8,2);c.fill();text(c,'',91,30,6)},{raise:.004});
 yield;const deck=tunnel(cabin,{line:[[-.44,.57],[-.30,.560],[-.18,.535],[-.05,.522],[.12,.512],[.24,.500],[.40,.480],[1.02,.470]],w:.108});
 deck.tray(0,-.225,.14,.10,{r:.008});deck.lay(plate(.112,.150,.010,.006,.0015),m.black,0,-.045,.002);deck.tray(0,.115,.12,.12,{r:.008});
 yield;const shift=gearLever(dash.group,m,sheet,{at:deck.on(0,-.045,.004),gears:5,left:false,shape:'ball',cap:m.trim,ring:m.trim,lift:.105,scale:.98});
 yield;const pull=handbrake(dash.group,m,deck.on(0,.300,.012),{length:.19,grip:m.trim,button:m.black});
 lightSwitch(dash,m,sheet,onFace([-.700,.718,front(-.700,.718)+.006],[-.25,.06,0]),[-.25,.06,0],green,.027);
 yield;column(dash,m,{sheet,size:[.115,.080,.21]});pedals(dash,m,{});
 yield;const panel=instrumentPanel(dash.group,look,m,sheet,{name:'Golf 3',at:[driver,.868,-.326],limits:{revs:spec.revs,dial:spec.dial,red:redline},glow:green,rings:null,
  gauges:[['rpm',-.108,-.006,.055],['speed',.108,-.006,.055],['temp',-.027,.020,.025],['fuel',.027,.020,.025]],needle:0xff5a2a,needleGlow:[1,.25,.06],
  style:{face:['#131415','#0e0f10'],size:1.04,ink:'#eef0ea'},
  back:part=>part.add(plate(.47,.140,.012,.01),m.black,[0,-.010,0]),
  lcd:[0,-.040,.060,.017,(c,{gear,trip,abs,w,h})=>{
   c.fillStyle='#a4ad95';if(!0)c.fillRect(0,0,w,h);text(c,trip,w*.36,h*.54,h*.72,'#15180f',w*.6);text(c,gear,w*.86,h*.54,h*.78,'#15180f');if(abs)text(c,'A',w*.70,h*.54,h*.5,'#15180f');
  },5200],telltales:[.052,-.040]});
 yield;const wheel=steeringWheel(dash.group,look,m,sheet,{name:'Golf 3 wheel',radius:.190,thick:[.0145,.0165],grip:m.trim,stitch:false,cast:m.trim,castDepth:.020,
  spokes:[[-80,40],[80,40],[126,30],[176,14],[176,-14],[132,-16],[104,-48],[126,-96],[140,-122],[118,-142],[92,-112],[70,-62],[-70,-62],[-92,-112],[-118,-142],[-140,-122],[-126,-96],[-104,-48],[-132,-16],[-176,-14],[-176,14],[-126,30]],
  pad:[[-92,40],[-84,50],[0,54],[84,50],[92,40],[92,-34],[78,-66],[0,-72],[-78,-66],[-92,-34]],padMat:m.charcoal,padDepth:.046,badge:'vw',badgeSize:.026,badgeY:-.004,horn:-.050});
 yield;return yield*complete(cabin,{name:'Golf 3',wheel,panel,shift,brake:pull});
}

/** Hyundai Getz: two greys, a silver console, oval vents and a high lever. */
export function*getzDash(parent,spec,{redline,paint,civic=false,badge}={}){
 const amber=badge==='gc8'?[.95,.16,.09]:badge==='gsx'?[.5,.9,1]:civic?[1,.44,.12]:[.55,1.0,.45],cabin=yield*cabinShell(parent,civic?'civic':'getz',{paint,glow:[.035,.07,.03],
  tints:{charcoal:0x35373a,black:0x1b1c1e,trim:0x3c3e42,cloth:0x3c4250,pillar:0xa2a19b,headliner:0xb8b6ae,carpet:0x202124,leather:0x242528},dashTop:.905,dashFront:-.33});
 const {dash,m,look}=cabin,sheet=printSheet(look),silver=look.material(0x9a9da0,{rough:.38,metal:.55});
 yield;const {front}=dashBody(cabin,{top:padTo(cabin.shell,[-.64,.904],[-.50,.916],[-.42,.916],[-.366,.906],[-.338,.886],[-.330,.866],[-.337,.856]),
  band:[.858,.785],bandMat:m.trim,low:[.781,.56],crown:.022,airbag:[.55,.815,-.302,-.26,'#85878a'],sheet,strip:[.780,.010,silver]});
 yield;binnacle(cabin,{w:.222,flat:2.7,list:[[.080,-.68],[.135,-.545],[.160,-.41],[.164,-.345],[.162,-.304],[.157,-.291],[.148,-.287],[.140,-.296],[.136,-.390]],mat:m.charcoal,sag:.030});
 yield;for(const s of [-1,1])roundVent(dash,m,[s*.690,.822,front(.690,.822)+.002],.036,{turn:s*.10,ring:silver,width:.12});
 yield;const s=stack(cabin,{x:.012,y:.704,z:-.258,w:.214,h:.330,r:.030,mat:m.trim,face:silver,lean:-.30});
 yield;for(const u of [-1,1])vent(dash,m,s.p(u*.0545,.126,.002),.080,.050,{lean:-.30,frame:m.black,upright:2,ring:.005,r:.018,slats:5,turn:0,wheel:false});
 const row=s.at(107,76)[1];
 yield;keys(dash,m,sheet,s.p,s.rot,[[-.050,row,.036,.018,icons.rear],[0,row,.046,.022,icons.hazard],[.050,row,.036,.018,icons.lock]],amber);
 yield;radio(dash,m,sheet,s,[16,96],{name:'CD MP3',ink:'#ffbe5c',back:['#2c1a06','#1a0f03'],glow:amber});
 yield;heater(dash,m,sheet,s,[16,164],{h:66,glow:amber,ring:m.chrome,body:['#232427','#1a1b1d','#141516'],r:.0205});
 yield;unit(dash,m,sheet,s,[34,244,146,34],c=>{c.fillStyle='#17181a';c.fillRect(0,0,146,34);c.fillStyle='#050506';c.beginPath();c.roundRect(12,5,122,20,5);c.fill()},{raise:.003});
 yield;const deck=tunnel(cabin,{line:[[-.44,.60],[-.30,.590],[-.20,.572],[-.05,.560],[.12,.535],[.24,.505],[.40,.480],[1.02,.460]],w:.106});
 deck.lay(plate(.124,.160,.030,.006,.002),silver,0,-.055,.002);deck.cup(-.040,.105,.034);deck.cup(.040,.105,.034);
 yield;const shift=gearLever(dash.group,m,sheet,{at:deck.on(0,-.055,.004),gears:5,left:false,shape:'pear',cap:m.leather,ring:silver,lift:.100,scale:.98});
 yield;const pull=handbrake(dash.group,m,deck.on(0,.290,.012),{length:.19,grip:m.trim,button:m.black});
 lightSwitch(dash,m,sheet,onFace([-.705,.712,front(-.705,.712)+.006],[-.25,.06,0]),[-.25,.06,0],amber,.021);
 yield;column(dash,m,{sheet});pedals(dash,m,{});
 yield;const panel=instrumentPanel(dash.group,look,m,sheet,{name:civic?'Civic':'Getz',at:[driver,.872,-.324],limits:{revs:spec.revs,dial:spec.dial,red:redline},glow:amber,rings:silver,ringWidth:.0018,
  gauges:[['rpm',-.112,-.012,.047],['speed',0,.002,.060],['fuel',.092,.016,.025],['temp',.142,-.020,.025]],needle:0xff6a1f,needleGlow:[1,.35,.05],
  style:{face:['#1b1d20','#101113'],numbers:.66,size:1.0},
  back:part=>part.add(plate(.392,.145,.05,.01),m.black,[0,-.012,0]),
  lcd:[.0,-.040,.034,.012,(c,{gear,trip,w,h})=>{c.fillStyle='#1c1206';c.fillRect(0,0,w,h);text(c,trip,w*.36,h*.54,h*.78,'#ffbe5c',w*.62);text(c,gear,w*.84,h*.54,h*.86,'#ffbe5c')},7600],telltales:[.092,-.045]});
 yield;const wheel=steeringWheel(dash.group,look,m,sheet,{name:civic?'Civic wheel':'Getz wheel',radius:.185,thick:[.0150,.0175],rests:[[.42,.010],[pi-.42,.010]],stitch:false,grip:m.leather,cast:m.trim,castDepth:.018,
  spokes:[[-60,46],[60,46],[118,40],[172,30],[172,2],[128,-4],[96,-36],[90,-84],[104,-142],[74,-160],[56,-108],[40,-70],[-40,-70],[-56,-108],[-74,-160],[-104,-142],[-90,-84],[-96,-36],[-128,-4],[-172,2],[-172,30],[-118,40]],
  pad:[[-60,48],[0,55],[60,48],[80,30],[78,-10],[56,-50],[0,-68],[-56,-50],[-78,-10],[-80,30]],padMat:m.trim,badge:badge||(civic?'honda':'hyundai'),badgeSize:.028,badgeRatio:.62,badgeY:.006,horn:-.040});
 yield;return yield*complete(cabin,{name:civic?'Civic':'Getz',wheel,panel,shift,brake:pull});
}
