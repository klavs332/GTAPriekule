// The driver's place of an E90 or E91 from before 2008 with every option: the wide screen under its own arch, vents and start
// button in the silver trim, climate control over the disc drives, iDrive, keys on the wheel and dials in chrome rings.
// Drawn after photographs of real cars, for e90-cabin.js.
import * as T from 'three';
import {assembly,glowing,paintedLabel,plain} from './car.js';
import {amberAtNight,currentGear} from './bmw-instruments.js';
import {knob} from './cabin-parts.js';
import {curve} from './dynamics.js';
import {LITRES} from './tuning.js';

const pi=Math.PI,white='#f6f3ec';
const FACE=-.735; // lean of the silver trim
function text(c,s,x,y,size,color=white,width=1000,style='bold'){
 c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.font=style+' '+size+'px Arial, sans-serif';c.fillText(s,x,y,width);
}
function key(c,x,y,w,h,t='',size=5,r=1.4){
 c.fillStyle='#050506';c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
 const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#4b4c50');g.addColorStop(.2,'#2c2d30');g.addColorStop(1,'#1b1c1e');
 c.fillStyle=g;c.beginPath();c.roundRect(x+.5,y+.4,w-1,h-1,r);c.fill();if(t)text(c,t,x+w/2,y+h/2+.2,size,'#efeae0',w-2);
}

/** The screen stands in a recess right above the silver trim, under a low arch that flows into the dashboard on both sides.
 * The opening in the dashboard itself is cut in tools/e91pfl.mjs. */
export function fullScreen({add,box},m,display){
 const LOW=.887,HALF=.165,WIDE=.275,LEFT=-.208,HIGH=.060; // on the left the rev counter is close
 const rise=x=>Math.max(0,1-Math.abs(x/(x<0?LEFT:WIDE))**2.4)**1.6;
 const line=(points,v)=>{let i=1;while(i<points.length-1&&points[i][0]<v)i++;const [a,b]=points[i-1],[c,d]=points[i];return b+(d-b)*T.MathUtils.clamp((v-a)/(c-a),0,1)};
 const slope=y=>line([[.887,-.4545],[.905,-.474],[.92,-.4895],[.95,-.4985],[1.02,-.508]],y); // the face of the dashboard, a little in front
 const top=x=>.957+HIGH*rise(x),roof=x=>{
  const u=Math.abs(x),e=T.MathUtils.clamp((u-.130)/(HALF-.130),0,1);return u>=HALF?LOW:LOW+(top(x)-.011-LOW)*Math.sqrt(1-e*e);
 };
 const right=[0,.03,.06,.09,.115,.130,.140,.148,.154,.159,.1625,.1643,HALF,.18,.20,.22,.24,.26,WIDE],xs=[LEFT,-.196,-.18,...right.slice(1,13).reverse().map(x=>-x),...right];
 const sheet=(rows,mat)=>{
  const n=rows[0].length,g=new T.BufferGeometry(),index=[];
  for(let j=1;j<rows.length;j++)for(let i=1;i<n;i++){const a=(j-1)*n+i,b=a+n;index.push(a-1,a,b,a-1,b,b-1)}
  g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3));g.setIndex(index);g.computeVertexNormals();add(g,mat);
 };
 // The face around the opening rolls over into the arch, and that runs out towards the windscreen.
 const face=[0,.2,.4,.6,.8,1].map(t=>xs.map(x=>{const y=T.MathUtils.lerp(roof(x),top(x)-.004,t);return [x,y,slope(y)]}));
 const back=[[-.512,1],[-.522,1.01],[-.56,.98],[-.60,.86],[-.65,.60],[-.70,.30],[-.74,.08],[-.77,0]].map(([z,k])=>xs.map(x=>{
  const base=line([[-.77,.975],[-.68,.974],[-.64,.972],[-.60,.968],[-.56,.963],[-.512,.957]],z);return [x,base+HIGH*k*rise(x)-(x===LEFT||x===WIDE?.004:0),z];
 }));
 sheet([...face,...back],m.charcoal);
 // The dark box behind it.
 const inner=xs.filter(x=>Math.abs(x)<=HALF),deep=-.552,ring=[...inner.map(x=>[x,roof(x)]),[HALF*.5,LOW],[0,LOW],[-HALF*.5,LOW],[-HALF,LOW]];
 sheet([ring.map(([x,y])=>[x,y,deep]),ring.map(([x,y])=>[x,y,slope(y)-.0005])],m.black);
 add(new T.ShapeGeometry(new T.Shape(ring.map(p=>new T.Vector2(...p)))),m.black,[0,0,deep]);
 const lean=[-.12,0,0];
 box(m.black,[0,.935,-.5405],[.226,.092,.006],.002,lean);
 add(new T.PlaneGeometry(.214,.082),display,[0,.935,-.5369],lean);
}

/** Climate control, the two disc drives and the heated seats, millimetres from the upper left corner. */
export function fullPanel(c){
 c.scale(4,4);c.fillStyle='#1d1e20';c.fillRect(0,0,260,220);
 const slot=(x,y,w)=>{c.fillStyle='#030304';c.beginPath();c.roundRect(x,y,w,5,2);c.fill();c.fillStyle='#3a3b3e';c.fillRect(x+2,y+5,w-4,.8)};
 const module=(y,h)=>{c.fillStyle='#08090a';c.beginPath();c.roundRect(16,y,228,h,4);c.fill();c.fillStyle='#26272a';c.beginPath();c.roundRect(17,y+1,226,h-2,3.4);c.fill()};
 module(8,68);
 for(const [i,t] of ['↗','→','↘'].entries())key(c,21,16+i*18,20,15,t,9);
 for(const [i,t] of ['▽','✱','♨'].entries())key(c,219,16+i*18,20,15,t,9);
 slot(96,15,68);
 for(const [i,t] of ['AUTO','−','+','⟳'].entries())key(c,96+i*17.2,32,16.2,19,t,i?9:5);
 c.fillStyle='#070708';for(let i=0;i<4;i++)c.fillRect(110,58+i*3.4,40,1.6);
 for(const [x,a,b] of [[70,'MAX','✱'],[190,'REST','♨']]){
  c.lineWidth=2;for(const [from,to,col] of [[.62,1.0,'#2f6fd0'],[0,.38,'#d23a24']]){c.beginPath();c.arc(x,42,23.5,(1.0-to)*pi*1.0-pi,(1.0-from)*pi-pi);c.strokeStyle=col;c.stroke()}
  c.fillStyle='#050506';c.beginPath();c.arc(x,42,21.5,0,2*pi);c.fill();text(c,a,x,38,7);text(c,b,x,48,8);
 }
 module(84,72);
 slot(56,93,120);key(c,190,90,26,11,'▲',7);
 key(c,188,111,34,14,'◀    ▶',6);c.fillStyle='#050506';c.beginPath();c.arc(52,118,9,0,2*pi);c.fill();c.fillStyle='#38393c';c.beginPath();c.arc(52,118,7.4,0,2*pi);c.fill();
 text(c,'BMW  NAVIGATION PROFESSIONAL',110,117,4.4,'#d9d6cf',88);text(c,'DVD',171,117,6,'#d9d6cf');
 slot(56,138,120);key(c,184,135,26,11,'▲',7);
 module(166,30);
 for(const x of [44,192]){key(c,x,175,24,14,'♨',9);for(let i=0;i<3;i++){c.fillStyle=i?'#4a2716':'#ff8a2a';c.fillRect(x+5+i*5.4,170.6,3.6,1.6)}}
 key(c,72,175,116,14);
}

const vent=()=>paintedLabel(384,256,c=>{
 c.fillStyle='#060607';c.fillRect(0,0,384,256);
 for(let i=0;i<6;i++){const y=14+i*39,g=c.createLinearGradient(0,y,0,y+27);g.addColorStop(0,'#66686c');g.addColorStop(.22,'#2e2f32');g.addColorStop(1,'#0a0a0b');c.fillStyle=g;c.fillRect(14,y,356,27)}
 c.fillStyle='#141517';for(let i=1;i<5;i++)c.fillRect(14+i*71,10,4,236);
 c.fillStyle='#c3c7ca';c.beginPath();c.roundRect(140,138,104,12,5);c.fill();
});

/** Everything that stands on the silver trim, the console and the wheel. */
export function fullOptions(dash,turn,m){
 const {add,rod,box}=dash,up=[Math.cos(FACE),Math.sin(FACE)];
 // A place on the trim: `x`, metres above its middle line and in front of it.
 const at=(x,v,off)=>[x,.842+v*up[0]-off*up[1],-.4145+v*up[1]+off*up[0]],rot=[FACE,0,0],slats=vent();
 for(const [x,w,back] of [[-.056,.100,0],[.092,.100,0],[-.63,.096,.006],[.63,.096,.010]]){
  const p=(v,off)=>{const q=at(x,v,off);q[2]-=back;return q};
  box(m.black,p(0,.002),[w,.062,.012],.004,rot);add(new T.PlaneGeometry(w-.007,.054),slats,p(0,.0085),rot);
 }
 const middle=glowing(paintedLabel(176,248,c=>{
  c.scale(4,4);c.fillStyle='#101113';c.fillRect(0,0,44,62);
  key(c,3,4,38,17);c.strokeStyle='#e2331f';c.lineWidth=1.6;c.beginPath();c.moveTo(22,7.5);c.lineTo(28,17);c.lineTo(16,17);c.closePath();c.stroke();
  key(c,3,24,18,13,'🔒',7);key(c,23,24,18,13,'DTC',6);
  c.fillStyle='#050506';c.fillRect(10,43,24,10);for(let i=0;i<8;i++){c.fillStyle='#55575b';c.fillRect(11+i*2.9,44,1.6,8)}
  c.fillStyle='#2f6fd0';c.fillRect(4,45,4,6);c.fillStyle='#d23a24';c.fillRect(36,45,4,6);
 }));
 box(m.black,at(.018,0,.001),[.048,.062,.012],.002,rot);add(new T.PlaneGeometry(.044,.060),middle,at(.018,0,.0076),rot);
 const start=glowing(paintedLabel(192,192,c=>{
  c.fillStyle='#0d0e10';c.fillRect(0,0,192,192);text(c,'START',96,62,36);text(c,'STOP',96,102,36);text(c,'ENGINE',96,138,25);
 }));
 rod(m.chrome,at(-.133,0,-.004),at(-.133,0,.006),.0195,34);add(new T.CircleGeometry(.0165,34),start,at(-.133,0,.0064),rot);
 for(const x of [-.060,.060])knob(dash,m,(a,b,c)=>[x+a,.677+.063+b,-.3885-.0039+c],[-.062,0,0],.0175,.017,{ribs:26});

 // Silver around the lever, open for the boot and cut away for the handbrake.
 const top=new T.Shape([[-.086,.345],[.086,.345],[.086,-.125],[-.036,-.125],[-.036,.075],[-.086,.095]].map(p=>new T.Vector2(...p))),hole=new T.Path();
 hole.absellipse(0,.165,.052,.074,0,2*pi,true);top.holes.push(hole);
 add(new T.ExtrudeGeometry(top,{depth:.003,bevelEnabled:true,bevelSize:.0015,bevelThickness:.001,bevelSegments:1,curveSegments:20}).rotateX(-pi/2),m.edge,[0,.5305,0]);
 box(m.black,[0,.5350,-.298],[.128,.002,.066],.0008);
 const lid=new T.Shape([[-.0605,.2685],[.0605,.2685],[.0605,.3275],[-.0605,.3275]].map(p=>new T.Vector2(...p)));
 add(new T.ExtrudeGeometry(lid,{depth:.002,bevelEnabled:false}).rotateX(-pi/2),m.edge,[0,.5345,0]);
 // The knob of the lever, silver with the gates on top.
 const gates=glowing(paintedLabel(128,128,c=>{
  c.fillStyle='#0a0b0c';c.fillRect(0,0,128,128);c.strokeStyle='#eceae4';c.lineWidth=4;c.beginPath();
  for(const x of [28,52,76,100]){c.moveTo(x,46);c.lineTo(x,x<40?64:82)}c.moveTo(28,64);c.lineTo(100,64);c.stroke();
  ['R','1','3','5'].forEach((t,i)=>text(c,t,28+i*24,31,20));['2','4','6'].forEach((t,i)=>text(c,t,52+i*24,97,20));
 }));
 const stick=(points,mat)=>add(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),28),mat,[.001,.640,-.180],[.12,0,0]);
 stick([[.017,-.055],[.0175,-.01],[.021,.03],[.0265,.050],[.028,.060],[.0255,.067],[.0215,.0685]],m.satin);
 add(new T.CircleGeometry(.0220,30).rotateX(-pi/2),gates,[.001,.7086,-.1717],[.12,0,0]);

 // iDrive controller behind the lever.
 const c0=[.042,.5345,.055];
 rod(m.black,c0,[c0[0],c0[1]+.004,c0[2]],.032,30);rod(m.satin,[c0[0],c0[1]+.004,c0[2]],[c0[0],c0[1]+.021,c0[2]],.0245,36);
 rod(m.black,[c0[0],c0[1]+.009,c0[2]],[c0[0],c0[1]+.012,c0[2]],.0252,36);rod(m.chrome,[c0[0],c0[1]+.021,c0[2]],[c0[0],c0[1]+.0225,c0[2]],.0205,36);
 const menu=glowing(paintedLabel(160,64,c=>{c.fillStyle='#111214';c.fillRect(0,0,160,64);text(c,'MENU',80,34,34)}));
 box(m.black,[c0[0],c0[1]+.002,c0[2]+.045],[.034,.006,.013],.002);add(new T.PlaneGeometry(.030,.010).rotateX(-pi/2),menu,[c0[0],c0[1]+.0056,c0[2]+.045]);

 const keys=assembly(turn),panel=rows=>glowing(paintedLabel(240,150,c=>{
  c.scale(4,4);c.fillStyle='#060607';c.fillRect(0,0,60,37.5);rows.forEach((row,j)=>row.forEach((t,i)=>key(c,i*30+1,j*18.7+1,28,17,t,9,3)));
 }));
 for(const [s,rows] of [[-1,[['▲','R/T'],['▼','☎']]],[1,[['+','◇'],['−','✱']]]]){
  keys.box(m.black,[s*.111,.026,.0925],[.054,.036,.010],.004,[0,s*-.06,0]);
  keys.add(new T.PlaneGeometry(.048,.030),panel(rows),[s*.111,.026,.0980],[0,s*-.06,0]);
 }
 keys.finish();
 // Behind the edges of the doors, so the paint of the outside does not show.
 for(const s of [-1,1])box(m.black,[s*.795,.50,.12],[.006,.44,1.7]);
}

/** One large dial with a small one at its foot. The big needles of the game sweep 2.34 rad to either side. */
function face({top,step,small,unit,red},foot){
 return glowing(paintedLabel(640,640,c=>{
  c.translate(320,320);
  const g=c.createRadialGradient(0,40,0,0,0,320);g.addColorStop(0,'#2c2f35');g.addColorStop(.85,'#1f2227');g.addColorStop(1,'#0c0d10');
  c.fillStyle=g;c.fillRect(-320,-320,640,640);
  const angle=v=>(2*v/top-1)*2.34;
  if(red){c.beginPath();c.arc(0,0,287,angle(red)-pi/2,angle(top)-pi/2);c.strokeStyle='#d8301c';c.lineWidth=20;c.stroke()}
  for(let i=0;i<=Math.round(top/small);i++){
   const v=i*small,major=Math.abs(v/step-Math.round(v/step))<1e-6,half=Math.abs(v/step*2-Math.round(v/step*2))<1e-6;
   c.save();c.rotate(angle(v));c.fillStyle=white;c.fillRect(major?-3.5:-1.5,-300,major?7:3,major?36:half?27:19);c.restore();
   if(major)text(c,Math.round(v),Math.sin(angle(v))*(step>5?228:232),-Math.cos(angle(v))*(step>5?228:232),step>5?37:52,white,99,'');
  }
  text(c,unit,0,-104,25,white,200,'');
  // The small scale opens downwards around its own needle.
  c.translate(0,128);
  for(let i=0;i<=8;i++){const a=(i/4-1)*1.15;c.save();c.rotate(-a);c.fillStyle=foot.red&&i===0?'#e23a20':white;c.fillRect(-1.8,i%4?100:92,3.6,i%4?12:20);c.restore()}
  foot.marks.forEach((t,i)=>{const a=(i-1)*1.15;text(c,t,Math.sin(a)*(i===1?0:132),Math.cos(a)*(i===1?136:122)+(i===1?0:18),26,white,60,'')});
  text(c,foot.unit,0,58,20,white,90,'');
  if(foot.pump){c.fillStyle=white;c.fillRect(-11,44,15,23);c.fillStyle='#1f2227';c.fillRect(-8,48,9,7);c.strokeStyle=white;c.lineWidth=2.5;c.beginPath();c.moveTo(4,56);c.lineTo(9,56);c.lineTo(9,65);c.lineTo(13,65);c.lineTo(13,51);c.lineTo(8,45);c.stroke()}
 }));
}
/** Same shape as cluster() in e90-cabin.js. `torque` of the engine gives the consumption. */
export function fullDials(parent,m,spec,{at,lean,torque}){
 const base=assembly(parent),{group,add}=base,needle=glowing(plain(0xf4f1ea)),faces=[],R=.0655,X=.0905;
 group.position.set(...at);group.rotation.x=-lean;group.name='E90 dials';
 const hand=(x,y,long,wide,hub)=>{
  const p=assembly(group);p.group.position.set(x,y,.0035);
  p.strip(needle,[[-wide,-long*.16,.005],[-wide*.4,long,.005]],[[wide,-long*.16,.005],[wide*.4,long,.005]]);
  p.rod(m.black,[0,0,.002],[0,0,.0085],hub,26);p.rod(m.trim,[0,0,.0085],[0,0,.0092],hub*.82,26);return p.finish();
 };
 const gauge=(x,scale,foot)=>{
  const label=face(scale,foot);faces.push(label);
  add(new T.CircleGeometry(R,64),label,[x,0,.0035]);add(new T.TorusGeometry(R+.0008,.0026,10,64),m.chrome,[x,0,.004]);
  return [hand(x,0,.057,.0013,.0092),hand(x,-R*.4,.021,.0009,.0062)];
 };
 const [speed,fuel]=gauge(-X,{top:spec.dial,step:20,small:10,unit:'km/h'},{marks:['0','½','1'],unit:'',pump:true});
 const [rpm,drinks]=gauge(X,{top:spec.revs/1000,step:1,small:.125,unit:'1/min × 1000',red:4.75},{marks:['0','10','20'],unit:'l/100km'});
 const lcd=glowing(paintedLabel(160,336,()=>{}));add(new T.PlaneGeometry(.0400,.084),lcd,[0,-.012,.0035]);
 base.finish();let last='',thirst=0;
 return {needles:[rpm,speed],update(car,night,hour=12){
  for(const f of faces)amberAtNight(f,night);
  needle.color.setRGB(1,1-.75*night,1-.95*night);
  const low=share=>pi-1.15+2.3*share; // from the left end through the bottom to the right one
  fuel.rotation.z=low(T.MathUtils.clamp(car.fuelFraction??1,0,1));
  const e=car.engine,v=Math.abs(car.speed)*3.6,litres=e?.7+Math.max(0,e.load||0)*curve(torque,e.rpm)*e.rpm/9549.3*LITRES:0;
  thirst+=(T.MathUtils.clamp(v<4?0:litres/v*100,0,20)-thirst)*.12;drinks.rotation.z=low(thirst/20);
  const n=currentGear(car),gear=n===0?'N':n<0?'R':String(n),trip=car.km.toFixed(1).replace('.',','),time=String(Math.floor(hour)%24).padStart(2,'0')+':'+String(Math.floor(hour%1*60)).padStart(2,'0');
  const now=[trip,gear,car.abs,Math.round(v),time].join();if(!lcd.map||now===last)return;last=now;
  const c=lcd.map.image.getContext('2d'),glow='#ffd9c4';c.fillStyle='#0b0c0e';c.fillRect(0,0,160,336);
  for(const [y,h] of [[8,104],[124,204]]){const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#a81a12');g.addColorStop(1,'#7c0f0b');c.fillStyle=g;c.beginPath();c.roundRect(4,y,152,h,7);c.fill()}
  text(c,time,80,40,42,glow,140,'');text(c,car.abs?'ABS':'330d',80,84,30,glow,140,'');
  text(c,gear,80,166,62,glow);text(c,Math.round(v)+' km/h',80,232,38,glow,144,'');c.fillStyle=glow;c.fillRect(16,262,128,2);text(c,trip+' km',80,294,34,glow,144,'');
  lcd.map.needsUpdate=true;
 }};
}
