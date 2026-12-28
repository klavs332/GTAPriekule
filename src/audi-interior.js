// Driver's place of the Audi S4 B5 with the red display between its dials and brushed aluminium. The Passat
// B5.5 has the same dash with its own wheel, trim, gear knob and blue lighting, the TT round vents in solid
// metal rings, the Škoda white lighting and its own wheel. Same units and axes as the E46 cabin in bmw-interior.js.
import * as T from 'three';
import {assembly} from './car.js';
import {cabinShell} from './cabin-shell.js';
import {binnacle,column,dashBody,driver,gearLever,gearsOf,handbrake,instrumentPanel,knob,lightSwitch,onFace,pedals,plate,printSheet,roundVent,steeringWheel,text,vent} from './cabin-parts.js';
import {tunnel} from './cabin-console.js';
import {complete,padTo} from './dash-vw.js';
import {navigation} from './bmw-instruments.js';
import {audi80} from './spec-audi80.js';
import {passat} from './spec-passat.js';
import {a4} from './spec-a4.js';
import {s4} from './spec-s4.js';
import {fabia} from './spec-fabia.js';
import {superb} from './spec-superb.js';
import {tt} from './spec-tt.js';

const pi=Math.PI,white='#f6f5f0',red='#ff3522';
const looks={
 a4:{name:'A4',engine:a4.engine,glow:[1,.095,.035],dials:[1,.95,.89],well:[.10,.018,.01],tints:{charcoal:0x242429,cloth:0x39383e,pillar:0x818188,headliner:0x98989b}},
 s4:{name:'S4',engine:s4.engine,glow:[1,.10,.05],dials:[1,.13,.06],well:[.09,.02,.012],tints:{charcoal:0x26272a,cloth:0x2d2e31,pillar:0x8f9194,headliner:0xa9aaab}},
 audi80:{name:'80',engine:audi80.engine,glow:[1,.10,.05],dials:[1,.13,.06],well:[.09,.02,.012],tints:{charcoal:0x26272a,cloth:0x36373a,pillar:0x8f9194,headliner:0xa9aaab}},
 passat:{name:'Passat',maker:'vw',engine:passat.engine,glow:[1,.11,.05],dials:[.30,.48,1],well:[.05,.065,.13],tints:{charcoal:0x2b2c2f,cloth:0x4a4742,pillar:0xa49f94,headliner:0xb6b1a5}},
 fabia:{name:'Fabia',maker:'skoda',engine:fabia.engine,glow:[.24,1,.32],dials:[.52,1,.56],well:[.035,.08,.04],tints:{charcoal:0x26282a,cloth:0x424650,pillar:0x999899,headliner:0xb6b5b4}},
 superb:{name:'Superb',maker:'skoda',engine:superb.engine,glow:[.80,.92,1],dials:[.85,.95,1],well:[.06,.07,.08],tints:{charcoal:0x242527,cloth:0x323437,pillar:0x9a9b9b,headliner:0xaeafae}},
 tt:{name:'TT',engine:tt.engine,glow:[1,.10,.05],dials:[1,.13,.06],well:[.09,.02,.012],round:true,tints:{charcoal:0x232427,cloth:0x2a2a2c,pillar:0x36373a,headliner:0x3f4043}}
};
function slab(c,x,y,w,h,r,...colors){
 const g=c.createLinearGradient(0,y,0,y+h);
 colors.forEach((v,i)=>g.addColorStop(colors.length>1?i/(colors.length-1):0,v));
 c.fillStyle=g;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
/** The red slanted block and the letters, on the wheel and the gear knob. */
const badge=letters=>c=>{
 c.fillStyle='#0b0c0e';c.fillRect(0,0,192,72);
 c.transform(1,0,-.3,1,20,0);
 slab(c,12,10,46,52,2,'#ef2a2a','#a30d16');
 c.textAlign='left';c.font='900 66px Arial';c.textBaseline='middle';c.fillStyle='#e8ecee';c.fillText(letters,68,38,96);
};

// Fascia of the centre stack in millimetres from its upper left corner: switches,
// navigation unit, climate panel. The live screen and the knobs lie on top of it.
const unitSize={w:206,h:236};
function fascia(c){
 const key=(x,y,w,h,t,size=5,col=white)=>{
  slab(c,x,y,w,h,1.6,'#050506');slab(c,x+.5,y+.4,w-1,h-.9,1.3,'#4b4d50','#2b2d30','#1d1f21','#131416');
  if(t)text(c,t,x+w/2,y+h/2+.3,size,col,w-2);
 };
 slab(c,0,0,unitSize.w,unitSize.h,0,'#17181a','#101113','#0c0d0e');
 // Switch row: heated seats at both ends, the red triangle in the middle.
 for(const [i,t] of ['','ESP','','⇡⇡⇡',''].entries())key(8+i*38.4,5,36.4,18,t,6);
 c.strokeStyle='#ff3a2c';c.lineWidth=1.5;c.beginPath();c.moveTo(103,8.6);c.lineTo(109.5,19);c.lineTo(96.5,19);c.closePath();c.stroke();
 c.strokeStyle=white;c.lineWidth=.9;
 for(const x of [26,179.8]){c.beginPath();c.moveTo(x-4,9);c.lineTo(x-2,16);c.lineTo(x+5,16);for(let i=0;i<3;i++){c.moveTo(x+i*2.5-.5,14);c.lineTo(x+i*2.5+.5,9.5)}c.stroke()}
 // Navigation unit, 182 x 111 mm.
 slab(c,9,28,188,114,2.5,'#050506');slab(c,10,29,186,112,2.2,'#3c3e41','#27292b','#1d1f21','#17181a');
 slab(c,41,34,124,71,1.5,'#020203');
 for(const [i,t] of ['FM','AM','CD','CC'].entries())key(14,35+i*17.4,23,15.6,t,6);
 for(const [i,t] of ['NAV','INFO','TMC','ATP'].entries())key(169,35+i*17.4,23,15.6,t,6);
 for(let i=0;i<6;i++)key(45+i*19.6,117,18,13,i+1,6.5);
 // Climate panel with the red figures of the period.
 slab(c,9,149,188,58,2.5,'#050506');slab(c,10,150,186,56,2.2,'#333538','#222427','#17181a');
 slab(c,56,155,94,21,1.4,'#1d0403','#2b0604','#160302');
 text(c,'21,5°',80,166,13,red,44);text(c,'21,5°',127,166,13,red,44);
 for(let i=0;i<7;i++){c.fillStyle=i<4?red:'#64160f';c.fillRect(98.5+i*1.5,170-i*.9,1,1.5+i*.9)}
 for(const [i,t] of ['AUTO','▲','▼','ECON'].entries())key(56+i*23.8,181,22.4,18,t,6)
 for(const [i,t] of ['−','+'].entries()){key(15,155+i*22,36,20,t,12);key(155,155+i*22,36,20,t,12)}
 // Lid of the ashtray with its grip.
 slab(c,9,213,188,20,2,'#26282a','#1b1d1f','#101113');slab(c,82,220,42,5,2,'#050506','#303234');
}

function centreStack(parent,m,sheet,metal,look){
 const {black,trim}=m,frame=assembly(parent),{box,add,group}=frame,mm=.001,W=unitSize.w*mm,H=unitSize.h*mm;
 group.position.set(.052,.688,-.258);group.rotation.set(-.26,-.1,0,'YXZ');
 add(plate(W+.034,H+.030,.008,.12,.004),trim,[0,-.006,-.0035]);
 // The metal surround runs down both sides and across the top.
 for(const s of [-1,1])add(plate(.011,H+.016,.004,.010,.002),metal,[s*(W/2+.0068),0,.0030]);
 add(plate(W+.025,.010,.004,.010,.002),metal,[0,H/2+.0060,.0026]);
 add(sheet.plane(W,H,sheet.cell(unitSize.w,unitSize.h,2.8,fascia),look.glow),sheet.material,[0,0,0]);
 const at=(x,y,z=0)=>[(x-unitSize.w/2)*mm,(unitSize.h/2-y)*mm,z],{display,update,toggle}=navigation();
 add(new T.PlaneGeometry(.120,.0675),display,at(103,69.5,.001));
 for(const x of [25.5,180.5])knob(frame,m,onFace(at(x,121,.0005),[0,0,0]),[0,0,0],.0105,.015,{cap:trim,angle:x<99?-.6:.4});
 for(const y of [28,142,149,207])box(black,at(103,y,.0005),[.188,.0016,.003]);
 frame.finish();
 return {update,monitor:{screen:group.children.find(o=>o.material===display),toggle}};
}

/** Four interlocked rings, `r` the radius of one. */
function rings(part,mat,r,y,z){for(let i=0;i<4;i++)part.add(new T.TorusGeometry(r,r*.13,7,32),mat,[(i-1.5)*r*1.52,y,z+(i%2)*r*.06])}

export const a4Interior=(parent,spec,options)=>interior(parent,spec,'a4',options);
export const s4Interior=(parent,spec,options)=>interior(parent,spec,'s4',options);
export const audi80Interior=(parent,spec,options)=>interior(parent,spec,'audi80',options);
export const ttInterior=(parent,spec,options)=>interior(parent,spec,'tt',options);
export const fabiaInterior=(parent,spec,options)=>interior(parent,spec,'fabia',options);
export const superbInterior=(parent,spec,options)=>interior(parent,spec,'superb',options);
export const passatInterior=(parent,spec,options)=>interior(parent,spec,'passat',options);
function*interior(parent,spec,kind,{paint}={}){
 const l=looks[kind],family=!!l.maker,cabin=yield*cabinShell(parent,kind,{paint,seat:family?'cloth':'hide',seatSide:family?'cloth':'hide',cloth:family?'cloth':'leather',glow:l.well,tints:l.tints,dashTop:.912,dashFront:-.335});
 const {dash,m,look}=cabin,sheet=printSheet(look),word=family?null:sheet.cell(192,72,1,badge(l.name));
 yield;const metal=kind==='passat'?look.material(0x4e3020,{layer:4,tiles:3.2,relief:.07,tone:.95,rough:.11}):look.material(0x9a9ea2,{layer:3,tiles:12,relief:.26,tone:.18,rough:.28,metal:.85});
 yield;const {front}=dashBody(cabin,{top:padTo(cabin.shell,[-.64,.912],[-.50,.916],[-.41,.914],[-.352,.906],[-.326,.893],[-.316,.876],[-.322,.864]),
  bow:x=>-.10*Math.max(0,Math.abs(x)-.33)**2+.02*x,at:[-.272,.27,.70],band:[.866,.806],strip:[.780,.034,metal,.0050],low:[.759,.56],lowMat:m.leather,gap:[-.066,.172],airbag:[.56,.834,-.302],sheet});
 yield;for(const s of [-1,1])if(l.round)roundVent(dash,m,[s*.690,.830,front(s*.690,.830)+.002],.032,{turn:s*.12,ring:metal,width:.20,bolts:8});
  else vent(dash,m,[s*.690,.834,front(s*.690,.834)-.003],.122,.044,{turn:s*.12,edge:m.satin});
 yield;if(l.round)for(const x of [-.014,.052,.118])roundVent(dash,m,[x,.840,-.283+.1*(x-.052)],.0255,{turn:-.1,ring:metal,width:.20,bolts:8});
 else for(const x of [-.0060,.1100])vent(dash,m,[x,.840,-.292+.1*(x-.052)],.094,.042,{turn:-.1,upright:2,ring:.004,frame:m.black,edge:m.satin,wheel:false});
 yield;binnacle(cabin,{w:.243,flat:l.round?2.6:4.6});
 yield;const unit=centreStack(dash.group,m,sheet,metal,l);
 yield;const deck=tunnel(cabin,{x:.014,w:.120,line:[[-.44,.60],[-.30,.592],[-.18,.566],[-.05,.557],[.12,.548],[.24,.535],[.40,.51],[1.02,.49]]});
 deck.tray(.006,-.212,.150,.055);
 deck.lay(plate(.198,.300,.020,.006,.002),metal,0,-.030,.0015);deck.lay(plate(.126,.184,.020,.006,.002),m.black,0,-.055,.0040);
 deck.cup(-.040,.090,.033);deck.lay(plate(.066,.050,.006,.006,.002),m.trim,.045,.090,.0042);deck.rest(.26,.62,.160,.608);
 yield;if(l.round)for(const s of [-1,1])for(const z of [-.155,.095])deck.lay(new T.CylinderGeometry(.0045,.0045,.002,6).rotateX(pi/2),m.trim,s*.088,z,.004); // bolts in the metal
 yield;const shift=gearLever(dash.group,m,sheet,{at:deck.on(0,-.055,.006),gears:gearsOf(kind),left:!family,shape:'pear',ring:metal,emblem:word&&((part,lift)=>part.add(sheet.plane(.020,.0075,word),sheet.material,[0,lift+.050,.0302]))});
 yield;const pull=handbrake(dash.group,m,deck.on(-.050,.262,.014),{length:.18});
 lightSwitch(dash,m,sheet,onFace([-.688,.706,front(-.688,.706)+.006],[-.25,.06,0]),[-.25,.06,0],l.glow,.029);
 yield;column(dash,m,{sheet});pedals(dash,m,{metal:!family});
 yield;const panel=instrumentPanel(dash.group,look,m,sheet,{name:l.name,at:[driver,.873,-.324],limits:{revs:spec.revs,dial:spec.dial,red:l.engine.limiter.cut},glow:l.dials,rings:l.round?m.chrome:m.satin,ringWidth:l.round?.0032:.0015,
  gauges:[['rpm',-.081,.002,.055],['speed',.081,.002,.055],['temp',-.166,-.034,.0255],['fuel',.166,-.034,.0255]],style:{size:1.02,face:['#17181b','#0b0c0d']},
  back:part=>part.add(plate(.440,.158,.040,.01),m.black,[0,-.004,0]),
  // The driver information display stands upright between the dials.
  lcd:[0,-.004,.041,.073,(c,{gear,trip,abs,w,h})=>{
   c.fillStyle='#1c0403';c.fillRect(0,0,w,h);const k=w/168;c.scale(k,k);text(c,l.name,84,34,34,red,140);c.fillStyle='#a11d13';c.fillRect(14,60,140,3);
   text(c,gear,84,133,112,red);c.fillRect(14,196,140,3);if(abs)text(c,'ABS',84,248,52,'#ff7a4a');else{text(c,trip,84,230,42,red,144);text(c,'km',84,270,30,red)}
  },4100],telltales:[0,-.062]});
 const arms=family?[[-60,46],[60,46],[118,36],[172,24],[172,-14],[126,-22],[98,-46],[112,-90],[132,-122],[108,-142],[84,-112],[50,-68],[-50,-68],[-84,-112],[-108,-142],[-132,-122],[-112,-90],[-98,-46],[-126,-22],[-172,-14],[-172,24],[-118,36]]
  :[[-60,50],[60,50],[112,32],[172,18],[172,-26],[122,-28],[86,-44],[52,-82],[29,-122],[25,-172],[-25,-172],[-29,-122],[-52,-82],[-86,-44],[-122,-28],[-172,-26],[-172,18],[-112,32]];
 const pad=family?[[-60,46],[0,55],[60,46],[78,28],[78,-6],[60,-46],[0,-72],[-60,-46],[-78,-6],[-78,28]]:Array.from({length:16},(_,i)=>[(l.round?64:80)*Math.sin(i*pi/8),-5+(l.round?64:76)*Math.cos(i*pi/8)]);
 yield;const wheel=steeringWheel(dash.group,look,m,sheet,{name:l.name+' wheel',radius:l.round?.182:.184,thick:[.0165,.0200],rests:[[.47,.013],[pi-.47,.013]],spokes:arms,cast:l.round?metal:m.trim,pad,badge:l.maker,badgeSize:.0255,badgeY:0,horn:-.050,
  extra(w,z){
   if(!family){rings(w,m.chrome,.0135,.002,z+.0012);if(!l.round){w.box(m.black,[0,-.132,.0140],[.034,.0155,.004],.001);w.add(sheet.plane(.031,.0116,word),sheet.material,[0,-.132,.0163])}}
  }});
 yield;return yield*complete(cabin,{name:l.name,wheel,panel,shift,brake:pull,monitor:unit.monitor,extra:[(dt,car,sky,radar)=>unit.update(dt,car,sky,radar)]});
}
