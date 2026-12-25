import * as T from 'three';
import {assembly,glowing,paintedLabel,plain} from './car.js';
import {bmw} from './spec-bmw.js';

const pi=Math.PI;
const white='#fff9ed',orange='#ff8839';
function gradient(c,y,h,...colors){
 const g=c.createLinearGradient(0,y,0,y+h);
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
 return g;
}
function rect(c,x,y,w,h,r,color){
 c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
function text(c,s,x,y,size,color=white,width=1000){
 c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
 c.font='bold '+size+'px Arial, sans-serif';c.fillText(s,x,y,width);
}
export function currentGear({engine:e,speed}){
 if(!e||e.free||(!e.manual&&Math.abs(speed)*3.6<.3))return 0;
 return e.gear<0?-1:e.gear+1;
}

function face(kind,spec){
 const small=kind==='fuel'||kind==='temp',rpm=kind==='rpm';
 const count=small?8:rpm?spec.revs/200:spec.dial/5,step=small?4:rpm?5:4;
 const sweep=small?1.18:2.34,angle=i=>(2*i/count-1)*sweep;
 return glowing(paintedLabel(384,384,c=>{
  c.translate(192,192);
  const shade=c.createRadialGradient(0,40,0,0,0,193);
  shade.addColorStop(0,'#1b1c20');shade.addColorStop(.85,'#111215');shade.addColorStop(1,'#030406');
  c.fillStyle=shade;c.fillRect(-192,-192,384,384);
  function arc(from,to,color,r=168,w=24){
   c.beginPath();c.arc(0,0,r,angle(from)-pi/2,angle(to)-pi/2);
   c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  if(rpm)arc((spec.redline??bmw.engine.limiter.cut)/200,count,'#db321c');
  if(kind==='temp'){arc(0,1.3,'#227ed0');arc(6.7,8,'#e63219')}
  if(kind==='fuel')arc(0,1,'#dd4622');
  for(let i=0;i<=count;i++){
   const major=i%step===0,a=angle(i),r=small?110:121;
   c.save();c.rotate(a);c.fillStyle=white;
   const w=major?(small?9:5):2.4;
   c.fillRect(-w/2,-180,w,major?28:15);c.restore();
   if(!major||kind==='temp')continue;
   const n=small?['0','½','1'][i/4]:rpm?i/5:i*5;
   text(c,n,r*Math.sin(a),-r*Math.cos(a),small?40:rpm?36:24,white,small||rpm?80:38);
  }
  if(small){
   c.strokeStyle=c.fillStyle=white;c.lineWidth=9;
   if(kind==='temp'){
    c.fillRect(-18,-105,10,46);c.beginPath();c.arc(-13,-55,13,0,pi*2);c.fill();
    for(let i=0;i<3;i++)c.fillRect(-8,-100+i*14,17,5);
    c.beginPath();for(let x=-42;x<=42;x++)c.lineTo(x,-27+5*Math.sin(.23*x));c.stroke();
   }else{
    c.strokeRect(-36,-74,43,61);c.fillRect(-35,-45,42,30);
    c.beginPath();c.moveTo(6,-53);c.bezierCurveTo(43,-50,17,-16,38,-17);
    c.lineTo(38,-64);c.lineTo(24,-80);c.stroke();
   }
  }else{
   text(c,rpm?'1/min':'km/h',0,-60,rpm?14:19);
   if(rpm){
    text(c,'× 1000',0,-44,14);
    text(c,'L/100 km',0,106,12);
    for(let i=0;i<=10;i++){
     const a=(i-5)*.136;
     c.save();c.translate(0,210);c.rotate(a);
     c.fillStyle=white;c.fillRect(-1.6,-85,3.2,i%5?7:13);c.restore();
     if(i%5===0)text(c,i*2,106*Math.sin(a),210-94*Math.cos(a),15);
    }
   }
  }
  c.fillStyle=gradient(c,-190,290,'#8395ab37','#8096b414','#41536500');
  c.fillRect(-192,-192,384,384);
 }));
}

// Both big needles use the same zero and sweep as the rest of the garage.
export function instruments(parent,m,spec){
 const cluster=assembly(parent),{group,add,box,rod}=cluster;
 group.position.set(-.355,.873,-.324);group.rotation.x=-.205;
 const {black,trim,satin,edge}=m,shadow=plain(0x08090c),needle=glowing(plain(0xfff9ee));
 const faces=[];
 const outline=new T.Shape();
 outline.moveTo(-.221,-.084);outline.lineTo(-.221,-.023);
 outline.bezierCurveTo(-.218,.059,-.142,.079,0,.079);
 outline.bezierCurveTo(.142,.079,.218,.059,.221,-.023);
 outline.lineTo(.221,-.084);outline.closePath();
 add(new T.ShapeGeometry(outline,24),shadow,[0,0,.0001]);
 function gauge(kind,x,y,r){
  const small=r<.05,dial=face(kind,spec),point=[x,y,0];
  faces.push(dial);
  rod(black,[x,y,-.005],[x,y,.002],r+.006,48);
  add(new T.CircleGeometry(r,56),dial,[x,y,.0022]);
  add(new T.TorusGeometry(r+.0015,.0013,7,56),satin,[x,y,.003]);
  add(new T.TorusGeometry(r,.0009,5,48),edge,[x,y,.003]);
  const pointer=assembly(group);
  pointer.group.position.set(...point);
  pointer.group.name='E46 '+kind;
  const w=small?.0013:.0016;
  pointer.strip(needle,[[-w,-r*.19,.006],[-.00055,r*.91,.006]],[[w,-r*.19,.006],[.00055,r*.91,.006]]);
  pointer.rod(trim,[0,0,.006],[0,0,.009],r*.126,20);
  pointer.rod(black,[0,0,.009],[0,0,.010],r*.102,20);
  return pointer.finish();
 }
 const speed=gauge('speed',-.063,0,.056),rpm=gauge('rpm',.063,0,.056);
 const fuel=gauge('fuel',-.155,-.028,.028);
 gauge('temp',.155,-.028,.028);
 for(const x of [-.119,.119])rod(trim,[x,-.058,0],[x,-.058,.026],.0045,12);
 const lcd=glowing(paintedLabel(320,64,()=>{}));
 box(black,[0,-.055,.004],[.097,.024,.009],.004);
 add(new T.PlaneGeometry(.093,.019),lcd,[0,-.055,.009]);
 cluster.finish();
 let last='';
 function update(car,night){
  for(const f of faces)f.color.setRGB(1,1-.795*night,1-.945*night);
  needle.color.setRGB(1,1-.87*night,1-.978*night);
  fuel.rotation.z=1.18-2.36*T.MathUtils.clamp(car.fuelFraction??1,0,1);
  const n=currentGear(car),gear=n===0?'N':n<0?'R':String(n);
  const trip=car.km.toFixed(1).replace('.',',')+' km',key=trip+gear+car.abs;
  if(!lcd.map||key===last)return;
  last=key;
  const c=lcd.map.image.getContext('2d');
  c.fillStyle='#241409';c.fillRect(0,0,320,64);
  text(c,trip,100,34,41,orange,180);text(c,gear,278,34,51,orange);
  if(car.abs)text(c,'ABS',211,34,24,'#ffb545');
  lcd.map.needsUpdate=true;
 }
 return {needles:[rpm,speed],update};
}

// Reuse the game's rotating radar with its live route, destination and cars.
// Only this small LCD and the trip counter need new pixels while driving.
export function navigation(){
 const display=glowing(paintedLabel(384,216,()=>{}));
 let elapsed=Infinity,computer=false;
 function toggle(){computer=!computer;elapsed=Infinity}
 function update(dt,car,sky,radar){
  elapsed+=dt;
  if(!display.map||elapsed<.1)return;
  elapsed=0;
  const c=display.map.image.getContext('2d');
  c.fillStyle='#152641';c.fillRect(0,0,384,216);
  const time=String(Math.floor(sky.hour)).padStart(2,'0')+':'+String(Math.floor(sky.hour%1*60)).padStart(2,'0');
  const speed=Math.round(Math.abs(car.speed)*3.6);
  if(computer){
   c.fillStyle=gradient(c,0,38,'#4e6794','#283c62','#172848');c.fillRect(0,0,384,39);
   text(c,'BC',39,22,22,'#ffbb51');text(c,'Brauciens',175,22,29);text(c,time,333,22,26);
   const lines=[['Ātrums',speed+' km/h'],['Brauciens',car.km.toFixed(2).replace('.',',')+' km'],
    ['Apgriezieni',Math.round(car.engine?.rpm??0)+' /min'],['Bākā',Math.round((car.fuelFraction??1)*100)+' %']];
   for(const [i,[title,value]] of lines.entries()){
    if(i%2===0)rect(c,0,40+i*44,384,44,0,'#2b4160');
    text(c,title,93,62+i*44,27,white,177);text(c,value,285,62+i*44,29,'#ffc075',180);
   }
   c.fillStyle='#9daec0';c.fillRect(0,38,384,2);
  }else{
   if(radar){
    // Perspective view of the same map. Widen the sampled area toward the
    // horizon. The car remains on the centreline, in front of the camera.
    const w=radar.width,rows=84;
    // The radar's centre (our marker) lands at 62.6% of the map height.
    const row=t=>w*(.075+1.04*t/(1+.85*t));
    for(let i=0;i<rows;i++){
     const t=i/rows,width=w*.96/(1+.85*t),y=row(t);
     c.drawImage(radar,(w-width)/2,y,width,row((i+1)/rows)-y,0,16+i*2,384,2);
    }
    c.globalCompositeOperation='multiply';
    c.fillStyle='#ffdf86';c.fillRect(0,16,384,168);
    c.globalCompositeOperation='screen';
    c.fillStyle=gradient(c,16,168,'#427e74','#143f33','#142418');c.fillRect(0,16,384,168);
    c.globalCompositeOperation='source-over';
    c.fillStyle=gradient(c,0,30,'#126073','#88cddb','#8dbba900');c.fillRect(0,0,384,30);
   }
   rect(c,4,4,43,43,4,'#132b41d9');
   const heading=['Z','ZA','A','DA','D','DR','R','ZR'][(Math.round(car.dir*4/pi)%8+8)%8];
   text(c,heading,25,27,25,'#efffff',38);
   c.fillStyle='#131815';c.fillRect(0,184,384,32);
   text(c,time,47,202,23);text(c,'GPS',186,202,23,'#8ee28a');
   text(c,speed+' km/h',317,202,23);
  }
  c.fillStyle=gradient(c,0,90,'#0a1116a0','#93e7fb17','#95d2c400');c.fillRect(0,0,384,90);
  display.color.setScalar(1-.48*sky.night);
  display.map.needsUpdate=true;
 }
 return {display,update,toggle};
}

// Front of the widescreen unit and the relocated climate panel. Coordinates
// are millimetres from the upper left corner, shared with the 3D knobs.
function consoleFace(c){
 c.scale(4,4);
 const row=(x,y,w,h,t,size=5,col='#e9e9e6')=>{
  rect(c,x,y,w,h,1.9,'#07080a');
  rect(c,x+.55,y+.45,w-1.1,h-1,1.5,gradient(c,y,h,'#8e8d8a','#454548','#28292d','#17181b'));
  text(c,t,x+w/2,y+h/2+.5,size,col,w-3);
 };
 rect(c,0,0,284,248,3,'#0b0b0d');
 rect(c,1,1,282,143,4,gradient(c,0,145,'#696967','#353537','#212327','#1c1c1e'));
 rect(c,2,2,280,50,2,gradient(c,0,52,'#484749','#393a3c','#292a2c'));
 for(const x of [3,235])rect(c,x,50,46,3,1,gradient(c,50,3,'#191a1d','#a3a29f','#4a4b4b'));
 rect(c,44,14,196,119,4,gradient(c,14,119,'#151616','#1b1c20','#5a5a58'));
 rect(c,46,16,192,115,3,gradient(c,16,115,'#050608','#1c1e22','#999997'));
 rect(c,52,22,180,103,1,'#030507');
 row(10,23,31,12,'INFO  ▥');row(10,36,31,12,'FM    AM');
 row(10,57,31,15,'AVOTS');
 for(let i=0;i<3;i++)row(10,74+i*11,31,10.7,(i+1)+'          '+(i+4),4.8);
 row(243,23,31,12,'▲');row(243,36,31,12,'☎');
 for(const [i,t] of ['◀      ▶','◁▷    ◷','TONIS','IZVĒLNE'].entries())row(243,57+i*13,31,12.7,t,5);
 for(const x of [25,259])rect(c,x-13,111,26,26,13,'#0a0a0d');
 for(let i=0;i<3;i++)rect(c,249+i*8,13,5,3,1,'#1c1e20');
 // Climate control has a narrow orange LCD, two sensor grilles, four
 // keys below it, and two vertical banks for airflow and demisting.
 rect(c,0,145,284,11,1,gradient(c,145,11,'#494949','#1d1d1e','#101113'));
 rect(c,0,157,284,63,2,gradient(c,157,63,'#18191b','#333437','#1e1f21'));
 // Small physical symbols on the heater keys. Draw them as paths so they
 // survive font substitution on phones.
 c.strokeStyle='#eeeae5';c.lineWidth=.85;
 function line(...points){
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.stroke();
 }
 function fan(x,y,r){
  c.save();c.translate(x,y);
  c.fillStyle='#e2e4e6';
  for(let j=0;j<4;j++){
   c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-r*.64,-r*.6,-.2*r,-r,.25*r,-r);
   c.bezierCurveTo(.8*r,-r,.1*r,-r*.45,0,0);c.fill();c.rotate(pi/2);
  }
  c.restore();
 }
 for(const i of [0,1,2]){
  const y=172+16.5*i;
  row(12,y-8,34,16,'');row(238,y-8,34,16,'');
  c.fillStyle=white;c.beginPath();c.arc(32,y-4,1.3,0,2*pi);c.fill();
  line([32,y-2],[31,y+1],[27,y+1],[26,y+5]);
  line([34,y-2],[33,y+3],[29,y+3]);
  const dy=3*(i-1);
  line([20,y],[25,y+dy]);line([22.5,y+dy-.95],[25,y+dy],[23,y+dy+1.6]);
  if(i===1){
   for(let j=0;j<3;j++){
    const a=pi*j/3;line([255-4*Math.cos(a),y-4*Math.sin(a)],[255+4*Math.cos(a),y+4*Math.sin(a)]);
   }
  }else{
   if(i===0)line([251,y+3],[248,y-3],[255,y-4],[262,y-3],[259,y+3],[251,y+3]);
   else c.strokeRect(249,y-4,12,8);
   for(let x=252;x<=258;x+=3)line([x,y+3],[x+.6,y+.5],[x-.6,y-1],[x,y-3]);
  }
 }
 for(let i=0;i<5;i++)for(const x of [61,195])rect(c,x,165+i*3.4,28,2,.8,'#08080b');
 rect(c,93,163,98,21,1,'#0b0b0d');rect(c,94,164,96,19,1,gradient(c,164,19,'#351306','#852408','#481405'));
 text(c,'21.5 °C',118,174,11,orange);
 for(let i=0;i<12;i++)rect(c,146+i*3.35,179-i*.75,2.4,1+i*.75,.2,i<8?orange:'#a74114');
 for(const [i,t] of ['AUTO','','','A   ↻'].entries())row(54+i*44,190,43,20,t,7);
 text(c,'▼',109,201,7,'#5d9ae3');text(c,'▲',130,201,7,'#f14d34');
 fan(152,200,3.8);fan(174,200,5.5);
 rect(c,57,193,6,2,.7,'#8dff6e');rect(c,241,182,5,2,.5,'#8dff6e');
 rect(c,0,221,284,27,1,'#191a1b');
 rect(c,8,224,268,21,3,'#08090c');
 for(const [i,t] of ['','DSC','▱','','','',''].entries())row(10+37.8*i,226,37.5,17,t,6);
 for(const x of [29,255]){
  line([x-6,230],[x-3,238],[x+5,238]);
  for(let j=-1;j<=1;j++)line([x+j*2.7,236],[x+j*2.7+.6,233],[x+j*2.7,230]);
 }
 // Recesses under the dash and around the two rotary controls.
 c.fillStyle=gradient(c,0,24,'#050506df','#10111439','#15151700');c.fillRect(0,0,284,24);
 c.fillStyle=gradient(c,145,30,'#07070af3','#08080967','#08080b00');c.fillRect(0,145,284,30);
 for(const x of [25,259]){
  const shade=c.createRadialGradient(x,127,7,x,127,17);
  shade.addColorStop(0,'#000000');shade.addColorStop(1,'#00000000');
  rect(c,x-18,109,36,36,16,shade);
 }
 rect(c,7,114,3,2,1,'#ff912a');

}

export function centreStack(parent,m){
 const {black,trim,edge,charcoal}=m,frame=assembly(parent),{box,add,rod,group}=frame;
 group.position.set(.061,.688,-.26);
 group.scale.set(.9,.9,.9);
 group.rotation.set(-.3,-.084,0,'YXZ');
 box(black,[0,0,-.035],[.292,.253,.066],.008);
 box(trim,[0,0,-.009],[.291,.253,.017],.006);
 // Chamfered bezel, the lower ledge and two strips between the key banks.
 box(black,[0,.126,.0004],[.282,.004,.006],.0018);
 box(charcoal,[0,-.019,.001],[.28,.004,.006],.0015);
 for(const s of [-1,1]){
  box(trim,[s*.143,0,-.001],[.004,.243,.007],.0019);
  box(edge,[s*.118,.073,.001],[.042,.002,.003],.001);
  box(black,[s*.092,.0505,.001],[.004,.103,.005],.0019);
 }
 const fascia=glowing(paintedLabel(1136,992,consoleFace));
 add(new T.PlaneGeometry(.284,.248),fascia,[0,0,0]);
 const {display,update,toggle}=navigation();
 add(new T.PlaneGeometry(.176,.099),display,[0,.0505,.001]);
 for(const x of [-.117,.117]){
  rod(black,[x,0,.001],[x,0,.009],.0125,28);
  add(new T.TorusGeometry(.0115,.00055,5,28),edge,[x,0,.009]);
  add(new T.CylinderGeometry(.009,.011,.014,28),trim,[x,0,.015],[pi/2,0,0]);
  rod(charcoal,[x,0,.021],[x,0,.023],.0084,28);
 }
 frame.finish();
 return {update(dt,car,sky,radar){
  fascia.color.setRGB(1,1-.36*sky.night,1-.56*sky.night);
  update(dt,car,sky,radar);
 },monitor:{screen:group.children.find(mesh=>mesh.material===display),toggle}};
}
