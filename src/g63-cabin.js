// The driver's place of the Brabus G 63: an upright dashboard under a flat screen, one wide pane of glass with the
// dials on its left and the map on its right, round turbine vents, carbon and red leather. All of it is drawn here.
import * as T from 'three';
import {cabinShell} from './cabin-shell.js';
import {assembly} from './car.js';
import {column,dashBody,driver,icons,instrumentPanel,keys,knob,lightSwitch,onFace,pedals,plate,printSheet,roundVent,steeringWheel,text,tube,wheelKeys} from './cabin-parts.js';
import {display,key,stack,tunnel,unit} from './cabin-console.js';
import {complete,padTo} from './dash-vw.js';
import {navigation} from './bmw-instruments.js';

const pi=Math.PI,cool=[.80,.90,1],red=[1,.10,.05];
export function*g63Dash(parent,spec,{paint}={}){
 const cabin=yield*cabinShell(parent,'g63',{paint,seat:'hide',seatSide:'leather',cloth:'hide',glow:[.075,.02,.02],
  tints:{charcoal:0x1d1e20,cloth:0x54090f,leather:0x202123,pillar:0x2b2c2e,headliner:0x303133,carpet:0x141416,trim:0x1d1e20,thread:0xb3202b}});
 const {dash,m,look}=cabin,sheet=printSheet(look);
 const carbon=look.material(0x1c1e21,{layer:2,tiles:26,relief:.05,tone:.85,rough:.10}),alu=look.material(0xa2a6aa,{layer:3,tiles:11,relief:.22,tone:.16,rough:.28,metal:.88});
 yield;const {front}=dashBody(cabin,{top:padTo(cabin.shell,[-.50,.902],[-.43,.902],[-.372,.896],[-.340,.882],[-.328,.862],[-.334,.848]),hood:null,crown:.004,bow:x=>-.03*x*x,
  band:[.850,.790],bandMat:m.leather,strip:[.768,.052,carbon,.0055],low:[.736,.55],lowMat:m.hide,airbag:[.62,.868,-.322,-.26,'#6d6f72'],sheet,gap:[-.120,.150],end:.84});
 // The pane stands in front of the pad, a little proud of it.
 const Y=.886,Z=-.312,lean=-.13,middle=.022,pane=[(driver+middle)/2-.004,Y,Z-.006];
 dash.add(plate(.735,.158,.020,.026,.004),m.black,[pane[0],Y-.001,Z-.010],[lean,0,0]);
 dash.add(plate(.722,.146,.016,.008,.002),m.gloss,[pane[0],Y,Z-.002],[lean,0,0]);
 // Vents: one at each end of the dash, two in the middle under the glass.
 yield;for(const s of [-1,1])roundVent(dash,m,[s*.735,.818,front(s*.735,.818)+.010],.038,{turn:s*.10,ring:alu,width:.16,slats:4});
 yield;for(const x of [-.050,.092])roundVent(dash,m,[x,.762,front(x,.762)+.030],.034,{lean:-.10,ring:alu,width:.16,slats:4});
 dash.add(plate(.300,.096,.016,.050,.004),carbon,[.021,.762,-.292],[-.10,0,0]);
 // The passenger holds on to a bar.
 tube(dash,m.leather,[[.300,.800,-.300],[.312,.804,-.262],[.36,.806,-.246],[.50,.806,-.246],[.64,.806,-.252],[.688,.804,-.270],[.700,.800,-.312]],.0125,12,26);
 yield;for(const x of [.325,.675])tube(dash,alu,[[x-.006,.8055,-.254],[x+.006,.8055,-.254]],.0142,14,3);
 // Climate and the switches of the three locks.
 yield;const s=stack(cabin,{x:.021,y:.632,z:-.238,w:.262,h:.150,r:.010,lean:-.42,depth:.14,mat:m.leather,face:carbon});
 yield;unit(dash,m,sheet,s,[13,10,236,46],c=>{
  const g=c.createLinearGradient(0,0,0,46);g.addColorStop(0,'#26282b');g.addColorStop(1,'#121315');c.fillStyle=g;c.fillRect(0,0,236,46);
  display(c,84,6,68,18,['#0d1420','#070b12'],'#e8f1fb',[['21,5°  AUTO  21,5°',34,9.5,7]]);
  for(let i=0;i<4;i++)key(c,6+i*19,6,18,15,[icons.front,'AUTO',icons.fan,icons.snow][i],4.4);for(let i=0;i<4;i++)key(c,155+i*19,6,18,15,[icons.fan,'A/C',icons.rear,'SYNC'][i],4.4);
  for(let i=0;i<8;i++)key(c,6+i*28.2,27,26.6,14,[icons.seat,'ESP','LOW',icons.hazard,icons.lock,'P','CAM',icons.seat][i],4.4);
 },{glow:cool,scale:2.4});
 for(const [i,n] of ['1','2','3'].entries()){
  const u=(i-1)*.066,v=s.at(0,92)[1];keys(dash,m,sheet,s.p,s.rot,[[u,v,.054,.030,c=>{c.strokeRect(-46,-30,92,60);c.font='bold 52px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(n,0,3)}]],red);
 }
 yield;const deck=tunnel(cabin,{x:.014,w:.138,line:[[-.44,.60],[-.30,.592],[-.18,.575],[-.05,.572],[.12,.568],[.24,.556],[.40,.535],[1.02,.50]],mat:m.leather});
 deck.lay(plate(.214,.330,.022,.008,.003),carbon,0,-.030,.002);tube(dash,alu,[[-.104,-.190],[.104,-.190],[.104,.130],[-.104,.130]].map(([u,z])=>deck.on(u,z,.0055)),.0016,5,30,true);
 deck.lay(plate(.090,.105,.016,.018,.006),m.leather,0,-.080,.006);deck.lay(plate(.066,.080,.010,.004,.0015),m.gloss,0,-.080,.0165); // touch pad and hand rest
 for(const k of [-1,1])knob(dash,m,onFace(deck.on(k*.074,-.080,.006),[-pi/2,0,0]),[-pi/2,0,0],.0135,.014,{cap:m.trim,skirt:alu,angle:k*.4});
 deck.cup(-.042,.070,.036);deck.cup(.042,.070,.036);deck.rest(.18,.62,.196,.655,m.hide);
 // The badge with the number of the car.
 const word=sheet.cell(240,60,1.4,c=>{c.fillStyle='#0c0d0f';c.fillRect(0,0,240,60);c.strokeStyle='#b9bec3';c.lineWidth=2;c.strokeRect(5,5,230,50);text(c,'BRABUS',120,24,27,'#e9edf0',200);text(c,'800 WIDESTAR',120,45,12,'#e02a30',200)});
 {const at=[.232,.768,front(.232,.768)+.0085];dash.add(sheet.plane(.092,.023,word),sheet.material,at,[-.262,0,0])}
 lightSwitch(dash,m,sheet,onFace([-.720,.700,front(-.720,.700)+.006],[-.25,.06,0]),[-.25,.06,0],cool,.026);
 yield;column(dash,m,{sheet,key:false});pedals(dash,m,{automatic:true,metal:true});
 {const at=onFace([-.150,.768,front(-.150,.768)+.008],[-.262,0,0]);knob(dash,m,at,[-.262,0,0],.0135,.006,{cap:alu,skirt:m.black,ribs:0,angle:3.1})}
 // Dials on the left half of the glass.
 yield;const panel=instrumentPanel(dash.group,look,m,sheet,{name:'G63',at:[driver,Y,Z+.002],lean,limits:{revs:spec.revs,dial:spec.dial,red:spec.redline},glow:cool,rings:null,
  gauges:[['speed',-.094,.000,.058],['rpm',.094,.000,.058],['fuel',-.018,-.047,.0145],['temp',.018,-.047,.0145]],needle:0xf02a20,needleGlow:[1,.10,.05],
  style:{size:.98,face:['#15181d','#07080a'],ink:'#f4f7fa',every:40,numbers:.70},
  lcd:[0,.014,.066,.060,(c,{gear,trip,abs,w,h})=>{
   c.fillStyle='#050608';c.fillRect(0,0,w,h);text(c,'BRABUS',w*.5,h*.13,h*.13,'#e8262e',w*.9);text(c,gear==='N'||gear==='R'?gear:'D'+gear,w*.5,h*.48,h*.42,'#f2f6fa');
   text(c,trip+' km',w*.5,h*.86,h*.15,'#aeb8c2',w*.9);if(abs)text(c,'ABS',w*.86,h*.32,h*.11,'#ffb545');
  },4800],telltales:[0,.056]});
 // Map on the right half.
 yield;const nav=navigation(),screen=assembly(dash.group);screen.group.position.set(middle,Y,Z+.0035);screen.group.rotation.x=lean;
 screen.add(new T.PlaneGeometry(.222,.125),nav.display,[0,0,0]);screen.finish();
 yield;const wheel=steeringWheel(dash.group,look,m,sheet,{name:'G63 wheel',radius:.186,thick:[.0172,.0205],rests:[[.44,.013],[pi-.44,.013]],
  lower:[[-.55,.95,m.leather],[.95,pi-.95,carbon],[pi-.95,pi+.55,m.leather],[pi+.55,2*pi-.55,carbon]],cast:alu,
  spokes:[[-60,44],[60,44],[118,34],[174,22],[174,-20],[124,-24],[86,-46],[56,-84],[38,-122],[36,-174],[-36,-174],[-38,-122],[-56,-84],[-86,-46],[-124,-24],[-174,-20],[-174,22],[-118,34]],
  pad:Array.from({length:18},(_,i)=>[72*Math.sin(i*pi/9),-6+66*Math.cos(i*pi/9)]),badge:'brabus',badgeSize:.0245,badgeY:-.002,horn:-.052,
  extra(w){for(const k of [-1,1])wheelKeys(w,m,sheet,[k*.114,.004,.0190],[-.05,k*-.10,0],.050,.034,k<0?[['▲','OK'],['▼','☎']]:[['+','RES'],['−','♪']],cool)}});
 yield;return yield*complete(cabin,{name:'G63',wheel,panel,monitor:{screen:screen.group.children.find(o=>o.material===nav.display),toggle:nav.toggle},extra:[(dt,car,sky,radar)=>nav.update(dt,car,sky,radar)]});
}
