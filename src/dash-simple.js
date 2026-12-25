// The plain dashboards: Golf 3, Hyundai Getz and the old red coupe.
import * as T from 'three';
import {cabinShell} from './cabin-shell.js';
import {binnacle,column,dashBody,driver,gearLever,handbrake,icons,instrumentPanel,keys,lightSwitch,onFace,pedals,plate,printSheet,roundVent,shaped,steeringWheel,sweep,text,tube,vent} from './cabin-parts.js';
import {display,heater,key,radio,stack,tunnel,unit} from './cabin-console.js';
import {complete,padTo} from './dash-vw.js';

const pi=Math.PI;
/** Golf 3: hard edges, black plastic, one flat hood that reaches over the dials, windows by hand. */
export function golf3Dash(parent,spec,{redline=4800,paint}={}){
 const green=[.24,.95,.34],cabin=cabinShell(parent,'golf3',{paint,crank:true,glow:[.02,.07,.03],mirror:'black',
  tints:{charcoal:0x26272a,trim:0x202124,cloth:0x34373d,pillar:0x86868a,headliner:0xa8a7a3},dashTop:.905,dashFront:-.33});
 const {dash,m,look}=cabin,sheet=printSheet(look);
 const {front}=dashBody(cabin,{top:padTo(cabin.shell,[-.62,.908],[-.50,.905],[-.42,.902],[-.360,.898],[-.334,.888],[-.324,.872],[-.328,.862]),
  band:[.866,.790],low:[.786,.56],crown:.010,bandMat:m.trim,airbag:[.55,.828,-.300],sheet,hood:[.235,.275,.12]});
 // A tray under the glass on the passenger's side.
 binnacle(cabin,{w:.262,flat:9,list:[[.080,-.66],[.128,-.53],[.150,-.40],[.153,-.345],[.151,-.306],[.147,-.294],[.139,-.290],[.132,-.298],[.129,-.390]],mat:m.charcoal,sag:.008});
 for(const s of [-1,1])vent(dash,m,[s*.690,.828,front(.690,.828)-.004],.125,.052,{turn:s*.08,slats:4,r:.003,frame:m.trim});
 const s=stack(cabin,{x:.012,y:.712,z:-.262,w:.208,h:.326,r:.004,mat:m.trim});
 for(const u of [-1,1])vent(dash,m,s.p(u*.0520,.132,.002),.088,.046,{lean:-.264,frame:m.black,upright:2,ring:.004,slats:4,r:.003});
 const row=s.at(104,76)[1];
 keys(dash,m,sheet,s.p,s.rot,[[-.080,row,.032,.020,icons.lamp],[-.044,row,.032,.020,icons.rear],[0,row,.042,.020,icons.hazard],[.044,row,.032,.020,'',.3],[.080,row,.032,.020,'',.3]],green);
 heater(dash,m,sheet,s,[13,94],{h:60,glow:green,ink:'#e2e6e0'});
 radio(dash,m,sheet,s,[13,162],{name:'stereo',ink:'#8dff9c',back:['#0b2412','#061509'],glow:green,shown:'PRIEKULE FM'});
 unit(dash,m,sheet,s,[13,226,182,42],c=>{c.fillStyle='#1b1c1e';c.fillRect(0,0,182,42);c.fillStyle='#0a0b0c';c.beginPath();c.roundRect(60,6,62,8,2);c.fill();text(c,'',91,30,6)},{raise:.004});
 const deck=tunnel(cabin,{line:[[-.44,.57],[-.30,.560],[-.18,.535],[-.05,.522],[.12,.512],[.24,.500],[.40,.480],[1.02,.470]],w:.108});
 deck.tray(0,-.225,.14,.10,{r:.008});deck.lay(plate(.112,.150,.010,.006,.0015),m.black,0,-.045,.002);deck.tray(0,.115,.12,.12,{r:.008});
 const shift=gearLever(dash.group,m,sheet,{at:deck.on(0,-.045,.004),gears:5,left:false,shape:'ball',cap:m.trim,ring:m.trim,lift:.105,scale:.98});
 const pull=handbrake(dash.group,m,deck.on(0,.300,.012),{length:.19,grip:m.trim,button:m.black});
 lightSwitch(dash,m,sheet,onFace([-.700,.718,front(-.700,.718)+.006],[-.25,.06,0]),[-.25,.06,0],green,.027);
 column(dash,m,{sheet,size:[.115,.080,.21]});pedals(dash,m,{});
 const panel=instrumentPanel(dash.group,look,m,sheet,{name:'Golf 3',at:[driver,.868,-.326],limits:{revs:spec.revs,dial:spec.dial,red:redline},glow:green,rings:null,
  gauges:[['rpm',-.108,-.006,.055],['speed',.108,-.006,.055],['temp',-.027,.020,.025],['fuel',.027,.020,.025]],needle:0xff5a2a,needleGlow:[1,.25,.06],
  style:{face:['#131415','#0e0f10'],size:1.04,ink:'#eef0ea'},
  back:part=>part.add(plate(.47,.140,.012,.01),m.black,[0,-.010,0]),
  lcd:[0,-.040,.060,.017,(c,{gear,trip,abs,w,h})=>{
   c.fillStyle='#a4ad95';if(!0)c.fillRect(0,0,w,h);text(c,trip,w*.36,h*.54,h*.72,'#15180f',w*.6);text(c,gear,w*.86,h*.54,h*.78,'#15180f');if(abs)text(c,'A',w*.70,h*.54,h*.5,'#15180f');
  },5200],telltales:[.052,-.040]});
 const wheel=steeringWheel(dash.group,look,m,sheet,{name:'Golf 3 wheel',radius:.190,thick:[.0145,.0165],grip:m.trim,stitch:false,cast:m.trim,castDepth:.020,
  spokes:[[-80,40],[80,40],[126,30],[176,14],[176,-14],[132,-16],[104,-48],[126,-96],[140,-122],[118,-142],[92,-112],[70,-62],[-70,-62],[-92,-112],[-118,-142],[-140,-122],[-126,-96],[-104,-48],[-132,-16],[-176,-14],[-176,14],[-126,30]],
  pad:[[-92,40],[-84,50],[0,54],[84,50],[92,40],[92,-34],[78,-66],[0,-72],[-78,-66],[-92,-34]],padMat:m.charcoal,padDepth:.046,badge:'vw',badgeSize:.026,badgeY:-.004,horn:-.050});
 return complete(cabin,{name:'Golf 3',wheel,panel,shift,brake:pull});
}

/** Hyundai Getz: two greys, a silver console, oval vents and a high lever. */
export function getzDash(parent,spec,{redline,paint}={}){
 const amber=[.55,1.0,.45],cabin=cabinShell(parent,'getz',{paint,glow:[.035,.07,.03],
  tints:{charcoal:0x35373a,black:0x1b1c1e,trim:0x3c3e42,cloth:0x3c4250,pillar:0xa2a19b,headliner:0xb8b6ae,carpet:0x202124,leather:0x242528},dashTop:.905,dashFront:-.33});
 const {dash,m,look}=cabin,sheet=printSheet(look),silver=look.material(0x9a9da0,{rough:.38,metal:.55});
 const {front}=dashBody(cabin,{top:padTo(cabin.shell,[-.64,.904],[-.50,.916],[-.42,.916],[-.366,.906],[-.338,.886],[-.330,.866],[-.337,.856]),
  band:[.858,.785],bandMat:m.trim,low:[.781,.56],crown:.022,airbag:[.55,.815,-.302,-.26,'#85878a'],sheet,strip:[.780,.010,silver]});
 binnacle(cabin,{w:.222,flat:2.7,list:[[.080,-.68],[.135,-.545],[.160,-.41],[.164,-.345],[.162,-.304],[.157,-.291],[.148,-.287],[.140,-.296],[.136,-.390]],mat:m.charcoal,sag:.030});
 for(const s of [-1,1])roundVent(dash,m,[s*.690,.822,front(.690,.822)+.002],.036,{turn:s*.10,ring:silver,width:.12});
 const s=stack(cabin,{x:.012,y:.704,z:-.258,w:.214,h:.330,r:.030,mat:m.trim,face:silver,lean:-.30});
 for(const u of [-1,1])vent(dash,m,s.p(u*.0545,.126,.002),.080,.050,{lean:-.30,frame:m.black,upright:2,ring:.005,r:.018,slats:5,turn:0,wheel:false});
 const row=s.at(107,76)[1];
 keys(dash,m,sheet,s.p,s.rot,[[-.050,row,.036,.018,icons.rear],[0,row,.046,.022,icons.hazard],[.050,row,.036,.018,icons.lock]],amber);
 radio(dash,m,sheet,s,[16,96],{name:'CD MP3',ink:'#ffbe5c',back:['#2c1a06','#1a0f03'],glow:amber});
 heater(dash,m,sheet,s,[16,164],{h:66,glow:amber,ring:m.chrome,body:['#232427','#1a1b1d','#141516'],r:.0205});
 unit(dash,m,sheet,s,[34,244,146,34],c=>{c.fillStyle='#17181a';c.fillRect(0,0,146,34);c.fillStyle='#050506';c.beginPath();c.roundRect(12,5,122,20,5);c.fill()},{raise:.003});
 const deck=tunnel(cabin,{line:[[-.44,.60],[-.30,.590],[-.20,.572],[-.05,.560],[.12,.535],[.24,.505],[.40,.480],[1.02,.460]],w:.106});
 deck.lay(plate(.124,.160,.030,.006,.002),silver,0,-.055,.002);deck.cup(-.040,.105,.034);deck.cup(.040,.105,.034);
 const shift=gearLever(dash.group,m,sheet,{at:deck.on(0,-.055,.004),gears:5,left:false,shape:'pear',cap:m.leather,ring:silver,lift:.100,scale:.98});
 const pull=handbrake(dash.group,m,deck.on(0,.290,.012),{length:.19,grip:m.trim,button:m.black});
 lightSwitch(dash,m,sheet,onFace([-.705,.712,front(-.705,.712)+.006],[-.25,.06,0]),[-.25,.06,0],amber,.021);
 column(dash,m,{sheet});pedals(dash,m,{});
 const panel=instrumentPanel(dash.group,look,m,sheet,{name:'Getz',at:[driver,.872,-.324],limits:{revs:spec.revs,dial:spec.dial,red:redline},glow:amber,rings:silver,ringWidth:.0018,
  gauges:[['rpm',-.112,-.012,.047],['speed',0,.002,.060],['fuel',.092,.016,.025],['temp',.142,-.020,.025]],needle:0xff6a1f,needleGlow:[1,.35,.05],
  style:{face:['#1b1d20','#101113'],numbers:.66,size:1.0},
  back:part=>part.add(plate(.392,.145,.05,.01),m.black,[0,-.012,0]),
  lcd:[.0,-.040,.034,.012,(c,{gear,trip,w,h})=>{c.fillStyle='#1c1206';c.fillRect(0,0,w,h);text(c,trip,w*.36,h*.54,h*.78,'#ffbe5c',w*.62);text(c,gear,w*.84,h*.54,h*.86,'#ffbe5c')},7600],telltales:[.092,-.045]});
 const wheel=steeringWheel(dash.group,look,m,sheet,{name:'Getz wheel',radius:.185,thick:[.0150,.0175],rests:[[.42,.010],[pi-.42,.010]],stitch:false,grip:m.leather,cast:m.trim,castDepth:.018,
  spokes:[[-60,46],[60,46],[118,40],[172,30],[172,2],[128,-4],[96,-36],[90,-84],[104,-142],[74,-160],[56,-108],[40,-70],[-40,-70],[-56,-108],[-74,-160],[-104,-142],[-90,-84],[-96,-36],[-128,-4],[-172,2],[-172,30],[-118,40]],
  pad:[[-60,48],[0,55],[60,48],[80,30],[78,-10],[56,-50],[0,-68],[-56,-50],[-78,-10],[-80,30]],padMat:m.trim,badge:'hyundai',badgeSize:.028,badgeRatio:.62,badgeY:.006,horn:-.040});
 return complete(cabin,{name:'Getz',wheel,panel,shift,brake:pull});
}

/** The red coupe: wood, chrome rings, a thin wheel with three drilled spokes, tan leather. */
export function classicDash(parent,spec,{revs=8000,dial=220,redline=6880,paint}={}){
 const warm=[1.0,.72,.36],cabin=cabinShell(parent,'classic',{paint,crank:true,mirror:'chrome',seat:'hide',seatSide:'hide',cloth:'hide',glow:[.09,.06,.025],speaker:false,
  tints:{charcoal:0x232120,black:0x141312,trim:0x1f1d1c,leather:0x211d1b,pillar:0x9a9384,headliner:0xb3ab99,carpet:0x2a211b,thread:0xb99d76,cloth:0x6e4429,satin:0xa9acae},
  dashTop:.905,dashFront:-.33});
 const {dash,m,look}=cabin,sheet=printSheet(look),wood=look.material(0x6b3a1c,{layer:4,tiles:3.4,relief:.08,tone:.95,rough:.10});
 // The seats and the doors share a tan hide.
 const {front}=dashBody(cabin,{top:padTo(cabin.shell,[-.62,.900],[-.50,.902],[-.40,.900],[-.345,.892],[-.318,.876],[-.308,.858],[-.313,.848]),mat:m.leather,
  band:[.850,.842],strip:[.792,.092,wood,.0060],low:[.742,.57],crown:.012,sheet,hood:[.225,.268,.115]});
 binnacle(cabin,{w:.236,flat:3.4,mat:m.leather,sag:.012});
 for(const s of [-1,1])roundVent(dash,m,[s*.690,.792,front(.690,.792)+.010],.030,{turn:s*.08,ring:m.chrome,width:.14});
 const s=stack(cabin,{x:.012,y:.700,z:-.256,w:.206,h:.262,r:.006,mat:m.leather,face:wood,lean:-.264});
 // Three small dials, the radio with two knobs, slides for the heater.
 for(const [i,label] of ['bar','°C','V'].entries()){
  const u=(i-1)*.063,at=s.p(u,.088,.002),cell=sheet.cell(100,100,2.4,c=>{
   c.fillStyle='#101010';c.fillRect(0,0,100,100);c.translate(50,50);
   for(let k=0;k<=8;k++){c.save();c.rotate((k/4-1)*1.1);c.fillStyle='#efe8d8';c.fillRect(-1,-44,k%4?1.6:3,k%4?7:12);c.restore()}
   text(c,label,0,16,15,'#efe8d8');c.save();c.rotate([.15,-.1,.32][i]);c.fillStyle='#ff5a2a';c.fillRect(-1.3,-38,2.6,46);c.restore();c.fillStyle='#1c1c1c';c.beginPath();c.arc(0,0,7,0,2*pi);c.fill();
  });
  dash.add(sheet.fit(new T.CircleGeometry(.0245,28),cell,warm),sheet.material,at,s.rot);dash.add(new T.TorusGeometry(.0258,.0026,8,32),m.chrome,at,s.rot);
 }
 radio(dash,m,sheet,s,[12,82],{name:'STEREO',ink:'#ffcf7a',back:['#2b1c08','#1b1104'],glow:warm,cap:m.chrome,body:['#1d1c1b','#141312','#0e0d0d']});
 heater(dash,m,sheet,s,[12,144],{h:56,glow:warm,ring:m.chrome,cap:m.trim,r:.0165,body:['#1c1b1a','#151413','#100f0f']});
 const row=s.at(103,222)[1];
 keys(dash,m,sheet,s.p,s.rot,[[-.060,row,.034,.020,icons.lamp],[-.020,row,.034,.020,icons.rear],[.020,row,.034,.020,icons.hazard],[.060,row,.034,.020,icons.fan]],warm);
 const deck=tunnel(cabin,{line:[[-.44,.58],[-.30,.570],[-.18,.548],[-.05,.540],[.12,.532],[.24,.515],[.40,.495],[1.02,.480]],w:.104,mat:m.leather});
 deck.lay(plate(.118,.190,.016,.006,.002),wood,0,-.055,.002);deck.tray(0,.125,.11,.09,{rim:m.chrome,r:.012});
 const shift=gearLever(dash.group,m,sheet,{at:deck.on(0,-.055,.004),gears:5,left:false,shape:'pear',cap:wood,ring:m.chrome,lift:.095,scale:.95});
 const pull=handbrake(dash.group,m,deck.on(0,.300,.012),{length:.20,button:m.chrome});
 column(dash,m,{sheet,size:[.10,.075,.20]});pedals(dash,m,{metal:true});
 const panel=instrumentPanel(dash.group,look,m,sheet,{name:'Classic',at:[driver,.872,-.322],limits:{revs,dial,red:redline},glow:warm,rings:m.chrome,ringWidth:.0036,
  gauges:[['rpm',-.071,.000,.057],['speed',.071,.000,.057],['temp',-.163,-.026,.026],['fuel',.163,-.026,.026]],needle:0xff4a22,needleGlow:[1,.25,.06],
  style:{face:['#171615','#0d0c0c'],ink:'#f3ecdc',numbers:.60},
  back:part=>part.add(plate(.440,.150,.06,.01),wood,[0,-.010,-.002]),
  lcd:[0,-.050,.040,.012,(c,{gear,trip,w,h})=>{c.fillStyle='#14110d';c.fillRect(0,0,w,h);text(c,trip,w*.36,h*.54,h*.80,'#f3e6c8',w*.64);text(c,gear,w*.86,h*.54,h*.86,'#ffb45a')},6400],telltales:[0,.046]});
 const wheel=steeringWheel(dash.group,look,m,sheet,{name:'Classic wheel',radius:.189,thick:[.0132,.0142],grip:wood,stitch:false,padDepth:.022,padMat:m.leather,
  spokes:null,pad:Array.from({length:12},(_,i)=>[34*Math.cos(i*pi/6),34*Math.sin(i*pi/6)]),badge:'priekule',badgeSize:.022,
  extra(w,z){
   // Three flat arms of polished metal with holes that grow towards the rim.
   for(const a of [0,pi,-pi/2]){
    const arm=new T.Shape();arm.moveTo(.026,-.017);arm.lineTo(.180,-.0125);arm.lineTo(.180,.0125);arm.lineTo(.026,.017);arm.closePath();
    for(const [x,r] of [[.066,.0088],[.096,.0080],[.124,.0070],[.149,.0060]]){const h=new T.Path();h.absarc(x,0,r,0,2*pi,true);arm.holes.push(h)}
    const g=shaped(arm,.0045,.0008),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+.020*(1-Math.min(1,Math.max(0,(p.getX(i)-.03)/.13))));g.computeVertexNormals();
    w.add(g,m.satin,[0,0,.004],[0,0,a]);
   }
   w.add(new T.TorusGeometry(.036,.0032,8,36),m.chrome,[0,0,.024]);
  }});
 return complete(cabin,{name:'Sarkanais',wheel,panel,shift,brake:pull});
}
