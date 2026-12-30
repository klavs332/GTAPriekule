// The driver's place of an E90 or E91 from before 2008 with every option: the wide screen under its own arch, vents and start
// button in the silver trim, climate control over the disc drives, iDrive, keys on the wheel and dials in chrome rings.
// Drawn after photographs of real cars, for e90-cabin.js.
import * as T from 'three';
import {assembly,glowing,paintedLabel,plain} from './car.js';
import {amberAtNight,currentGear} from './bmw-instruments.js';
import {knob,onFace,printSheet,shaped,tube} from './cabin-parts.js';
import {curve} from './dynamics.js';
import {LITRES} from './tuning.js';

const pi=Math.PI,white='#f6f3ec';
function text(c,s,x,y,size,color=white,width=1000,style='bold'){
 c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.font=style+' '+size+'px Arial, sans-serif';c.fillText(s,x,y,width);
}
function key(c,x,y,w,h,t='',size=5,r=1.4){
 c.fillStyle='#050506';c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
 const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#4b4c50');g.addColorStop(.2,'#2c2d30');g.addColorStop(1,'#1b1c1e');
 c.fillStyle=g;c.beginPath();c.roundRect(x+.5,y+.4,w-1,h-1,r);c.fill();if(t)text(c,t,x+w/2,y+h/2+.2,size,'#efeae0',w-2);
}

/** The screen stands in a recess right above the silver trim, under a low arch that flows into the dashboard on both sides.
 * The opening in the dashboard itself is cut in tools/e90_cabin.mjs. */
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

const LEAN=-.706; // of the openings for the vents in the silver trim
/** Rounded outline around (x,y), as a shape or as a hole. */
function outline(Kind,x,y,w,h,r){
 const o=new Kind(),a=w/2,b=h/2;
 o.moveTo(x-a+r,y-b);o.lineTo(x+a-r,y-b);o.absarc(x+a-r,y-b+r,r,-pi/2,0);o.lineTo(x+a,y+b-r);o.absarc(x+a-r,y+b-r,r,0,pi/2);
 o.lineTo(x-a+r,y+b);o.absarc(x-a+r,y+b-r,r,pi/2,pi);o.lineTo(x-a,y-b+r);o.absarc(x-a+r,y-b+r,r,pi,pi*1.5);return o;
}
/** A black insert that fills one opening of the trim: `vents` [middle,width] with real slats, thumb wheels at `wheels`. */
function insert({add,box},m,at,turn,w,vents,wheels,holes=[]){
 const rot=[LEAN,turn,0,'YXZ'],p=onFace(at,rot),H=.0600,h=.0475,face=outline(T.Shape,0,0,w,H,.0045);
 for(const [x,wide] of [...vents,...holes])face.holes.push(outline(T.Path,x,0,wide,h,.002));
 for(const x of wheels)face.holes.push(outline(T.Path,x,0,.0085,.030,.001));
 add(shaped(face,.012,.0009),m.black,p(0,0,.0022),rot);
 add(new T.PlaneGeometry(w-.002,H-.002),m.throat,p(0,0,-.030),rot);
 for(const y of [-1,1])box(m.throat,p(0,y*(h/2+.0015),-.018),[w-.003,.001,.026],0,rot);
 for(const [x,wide] of vents){
  for(const s of [-1,1])box(m.throat,p(x+s*(wide/2+.0006),0,-.018),[.001,h,.026],0,rot);
  // Upright vanes stand deeper than the slats.
  for(let i=0;i<4;i++)box(m.throat,p(x+(i-1.5)*wide/4,0,-.020),[.0012,h,.008],0,rot);
  for(let i=0;i<5;i++)box(m.trim,p(x,(i-2)*h/5.05,-.0055),[wide-.0006,.0022,.0125],0,[LEAN+.16,turn,0,'YXZ']);
  box(m.satin,p(x,0,.0014),[.026,.0036,.0030],.0009,rot);
 }
 for(const x of wheels){
  add(new T.CylinderGeometry(.0150,.0150,.0070,26).rotateZ(pi/2),m.trim,p(x,0,-.0112),rot);
  for(let i=-3;i<=3;i++){const a=i*.21;box(m.black,p(x,Math.sin(a)*.0150,-.0112+Math.cos(a)*.0150),[.0070,.0010,.0010],0,rot)}
  for(const y of [-1,1])box(m.satin,p(x,y*.0192,.0024),[y>0?.0040:.0016,.0009,.0004],0,rot);
 }
 return {p,rot};
}

/** The four small keys on either side of the wheel, [picture, column, row]. Drawn in millimetres around the middle of a key. */
const signs={
 up:c=>{c.beginPath();c.moveTo(-2.6,1.5);c.lineTo(0,-1.7);c.lineTo(2.6,1.5);c.stroke()},
 down:c=>{c.beginPath();c.moveTo(-2.6,-1.5);c.lineTo(0,1.7);c.lineTo(2.6,-1.5);c.stroke()},
 plus:c=>{c.beginPath();c.moveTo(-2.3,0);c.lineTo(2.3,0);c.moveTo(0,-2.3);c.lineTo(0,2.3);c.stroke()},
 minus:c=>{c.beginPath();c.moveTo(-2.3,0);c.lineTo(2.3,0);c.stroke()},
 radio:c=>text(c,'R/T',0,.2,4.6,'#d5d3cd',14,''),
 phone:c=>{c.lineWidth=1.5;c.beginPath();c.arc(0,3.1,4.2,pi*1.22,pi*1.78);c.stroke();c.lineWidth=2.3;c.beginPath();c.moveTo(-3.3,.4);c.lineTo(-2.7,1.5);c.moveTo(3.3,.4);c.lineTo(2.7,1.5);c.stroke()},
 voice:c=>{c.beginPath();c.arc(-2.4,0,1.5,0,2*pi);c.stroke();for(const r of [2.6,4.6]){c.beginPath();c.arc(-1.4,0,r,-.62,.62);c.stroke()}},
 star:c=>{c.beginPath();for(const a of [0,1,2]){const x=2.4*Math.cos(a*pi/3+pi/2),y=2.4*Math.sin(a*pi/3+pi/2);c.moveTo(-x,-y);c.lineTo(x,y)}c.stroke()}
};
function wheelKeys(turn,m,look){
 const keys=assembly(turn),sheet=printSheet(look,512,256);
 for(const [s,rows] of [[-1,[['up','radio'],['down','phone']]],[1,[['plus','voice'],['minus','star']]]]){
  // The spoke falls away towards the hub and the upper edge.
  const rot=[-.125,s*-.075,0,'YXZ'],p=onFace([s*.1130,.0265,.0893],rot);
  keys.add(shaped(outline(T.Shape,0,0,.0370,.0274,.0038),.004,.0008),m.black,p(0,0,.0009),rot);
  rows.forEach((row,j)=>row.forEach((name,i)=>{
   const x=(i-.5)*.0177,y=(.5-j)*.0129;
   keys.add(shaped(outline(T.Shape,0,0,.0167,.0119,.0026),.0040,.0009),m.trim,p(x,y,.0030),rot);
   const cell=sheet.cell(16,10,22,c=>{c.translate(8,5);c.strokeStyle=c.fillStyle='#d5d3cd';c.lineWidth=.8;c.lineCap=c.lineJoin='round';signs[name](c)});
   keys.add(sheet.plane(.0125,.0078,cell,look.glow),sheet.clear,p(x,y,.00315),rot);
  }));
 }
 keys.finish();
}

/** The lever: a leather gaiter in its own opening and a slim silver knob with the six gates on top, or the leather grip of the automatic gearbox. */
function lever({add,box},m,open,automatic){
 // The gaiter rises from the edge of the opening and gathers in folds under the knob.
 const n=72,rows=[],edge=open.getSpacedPoints(n).slice(0,n),neck=[.001,.592,-.176];
 const steps=[[0,.5342],[.05,.5330],[.16,.5345],[.32,.5385],[.48,.5450],[.62,.5540],[.75,.5655],[.87,.5790],[.96,.5890],[1,.5935]];
 for(const [k,y] of steps)rows.push(edge.map((q,i)=>{
  const a=Math.atan2(-q.y-neck[2],q.x),fold=Math.sin(pi*k)**1.2,r=.0135+.0016*Math.cos(a*7);
  const tx=neck[0]+r*Math.cos(a),tz=neck[2]+r*Math.sin(a),e=T.MathUtils.lerp(k,k**.62,.75),wave=fold*(.0042*Math.cos(a*4+k*1.6)+.0022*Math.cos(a*9-k*3));
  return [T.MathUtils.lerp(q.x,tx,e)+wave*Math.cos(a)*.7,y+wave,T.MathUtils.lerp(-q.y,tz,e)+wave*Math.sin(a)*.7];
 }));
 const g=new T.BufferGeometry(),index=[];
 for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;index.push(a,b,b+n,a,b+n,a+n)}
 g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3));g.setIndex(index);g.computeVertexNormals();
 add(g,m.leather);
 // The knob, from the ring over the gaiter up to the rim around the gates. Sections are ovals, flat towards the driver.
 const rot=[.20,0,0],p=onFace([.001,.640,-.1665],rot),k=40,oval=(y,a,b,back=0)=>Array.from({length:k},(_,i)=>{const t=2*pi*i/k;return [a*Math.cos(t),y,b*Math.sin(t)+back]});
 const skin=(list,mat)=>{
  const g=new T.BufferGeometry(),ix=[];for(let j=1;j<list.length;j++)for(let i=0;i<k;i++){const a=(j-1)*k+i,b=(j-1)*k+(i+1)%k;ix.push(a,b+k,b,a,a+k,b+k)}
  g.setAttribute('position',new T.Float32BufferAttribute(list.flat(2),3));g.setIndex(ix);g.computeVertexNormals();add(g,mat,p(0,0),rot);
 };
 if(automatic){
  // The grip leans towards the driver at its head, has a silver front with the button in it and stands in a silver collar.
  skin([oval(-.0540,.0150,.0150),oval(-.0480,.0176,.0176),oval(-.0400,.0172,.0174),oval(-.0385,.0140,.0142)],m.satin);
  skin([[-.0530,.0125,.0128],[-.0440,.0135,.0140],[-.0250,.0142,.0158],[-.0050,.0156,.0186],[.0130,.0178,.0220],[.0290,.0196,.0248],[.0410,.0200,.0255],[.0490,.0188,.0240],[.0545,.0156,.0202],[.0575,.0104,.0138],[.0586,.0010,.0012]].map(([y,a,b])=>oval(y,a,b,.0010+.05*Math.max(0,y))),m.leather);
  box(m.satin,p(0,.0565,.0035),[.0150,.0050,.0290],.0022,[rot[0]+.06,0,0]);box(m.black,p(-.0185,.0330,.0010),[.0040,.0120,.0150],.0016,rot);
  // The positions are printed beside it, on the side of the driver.
  const places=glowing(paintedLabel(96,480,c=>{
   c.fillStyle='#0b0c0e';c.fillRect(0,0,96,480);['P','R','N','D'].forEach((t,i)=>text(c,t,48,56+i*92,62,white,90,''));text(c,'M/S',48,430,40,white,90,'');
  }));
  add(new T.PlaneGeometry(.0130,.0650).rotateX(-pi/2),places,[-.0755,.5357,-.176]);box(m.black,[-.0755,.5345,-.176],[.0150,.0020,.0670],.0006);
  return;
 }
 const profile=[[-.0530,.0128,.0128],[-.0520,.0140,.0140],[-.0440,.0138,.0140],[-.0300,.0131,.0136],[-.0140,.0132,.0138],[.0020,.0146,.0152],[.0160,.0172,.0176],[.0290,.0204,.0204],[.0400,.0230,.0228],[.0480,.0241,.0238],[.0540,.0240,.0237],[.0580,.0228,.0225],[.0598,.0208,.0206],[.0596,.0196,.0194]];
 skin(profile.map(q=>oval(...q)),m.knob);
 skin([oval(-.0600,.0165,.0165),oval(-.0550,.0174,.0174),oval(-.0480,.0168,.0168),oval(-.0465,.0140,.0142)],m.black);
 const gates=glowing(paintedLabel(256,256,c=>{
  c.scale(2,2);c.fillStyle='#08090a';c.fillRect(0,0,128,128);c.strokeStyle='#e6e4de';c.lineWidth=3;c.lineCap=c.lineJoin='round';c.beginPath();
  for(const x of [28,52,76,100]){c.moveTo(x,46);c.lineTo(x,x<40?64:82)}c.moveTo(28,64);c.lineTo(100,64);c.stroke();
  ['R','1','3','5'].forEach((t,i)=>text(c,t,28+i*24,33,17,white,30,''));['2','4','6'].forEach((t,i)=>text(c,t,52+i*24,97,17,white,30,''));
 }));
 add(new T.CircleGeometry(.0198,40).rotateX(-pi/2),gates,p(0,.0592),rot);
}

/** Everything that stands on the silver trim, the console and the wheel. */
/** `saloon`: with a shelf behind the rear seats in place of a load bay. `automatic`: the lever of that gearbox. */
export function fullOptions(dash,turn,m,look,{saloon,automatic}={}){
 const {add,rod,box}=dash;m={...m,throat:look.material(0x050506,{rough:.9}),
  // Matt, so it does not mirror the dark footwell.
  knob:look.material(0xa4a8ab,{rough:.52,metal:.22})};
 // A dark joint between the trim and the upper half.
 tube(dash,m.black,[[-.700,.4470],[-.610,.4430],[-.506,.4400],[-.326,.4350],[-.177,.4335],[0,.4330],[.181,.4345],[.331,.4370],[.510,.4420],[.610,.4460],[.704,.4505]].map(([x,z])=>[x,.8640,-z]),.0042,6,44);
 // The openings and their lean are those of the trim itself, see the holes in its panel in data/cars/e90.bin.
 const {p,rot}=insert(dash,m,[0,.8355,-.4090],0,.330,[[-.080,.103],[.080,.103]],[-.1455,.1455],[[0,.046]]);
 insert(dash,m,[-.6255,.8355,-.4207],-.045,.1335,[[.0085,.098]],[-.0525]);insert(dash,m,[.6310,.8355,-.4227],.045,.1335,[[-.0085,.098]],[.0525]);
 const middle=glowing(paintedLabel(176,186,c=>{
  c.scale(4,4);c.fillStyle='#0c0d0f';c.fillRect(0,0,44,46.5);
  key(c,3,2.5,38,14);c.strokeStyle='#e2331f';c.lineWidth=1.4;c.beginPath();c.moveTo(22,5);c.lineTo(27,13.4);c.lineTo(17,13.4);c.closePath();c.stroke();
  key(c,3,18.5,18,11);key(c,23,18.5,18,11,'DTC',5);
  // The lock of the doors.
  c.strokeStyle=c.fillStyle='#efeae0';c.lineWidth=1;c.fillRect(9.4,23.6,5.2,3.8);c.beginPath();c.arc(12,23.4,1.7,pi,0);c.stroke();
  key(c,11,33.5,22,9);for(let i=0;i<7;i++){c.fillStyle='#55575b';c.fillRect(13.2+i*2.7,35,1.2,6)}
  c.fillStyle='#2f6fd0';c.fillRect(4.5,36,3.6,4);c.fillStyle='#d23a24';c.fillRect(35.9,36,3.6,4);
 }));
 add(new T.PlaneGeometry(.0470,.0480),middle,p(0,0,.0004),rot);
 const start=glowing(paintedLabel(192,192,c=>{
  c.fillStyle='#0d0e10';c.fillRect(0,0,192,192);text(c,'START',96,62,33,white,150,'');text(c,'STOP',96,100,33,white,150,'');text(c,'ENGINE',96,134,23,white,150,'');
 }));
 const button=onFace([-.187,.8355,-.4075],rot);
 rod(m.chrome,button(0,0,-.004),button(0,0,.0035),.0195,40);rod(m.black,button(0,0,.0030),button(0,0,.0040),.0175,40);
 rod(m.black,button(0,0,.0030),button(0,0,.0052),.0160,40);add(new T.CircleGeometry(.0156,40),start,button(0,0,.0055),rot);
 for(const x of [-.060,.060])knob(dash,m,(a,b,c)=>[x+a,.677+.063+b,-.3885-.0039+c],[-.062,0,0],.0175,.017,{ribs:26});

 // Silver around the lever, open for the gaiter and cut away for the handbrake.
 const top=new T.Shape([[-.086,.345],[.086,.345],[.086,-.125],[-.036,-.125],[-.036,.075],[-.086,.095]].map(p=>new T.Vector2(...p)));
 const gate=Kind=>{ // wide in front, narrow behind, with round corners
  const o=new Kind(),q=[[-.066,.250],[.066,.250],[.045,.098],[-.045,.098]],r=.013;
  const near=(a,b,d)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [a[0]+(b[0]-a[0])*d/l,a[1]+(b[1]-a[1])*d/l]};
  q.forEach((c,i)=>{const from=near(c,q[(i+3)%4],r),to=near(c,q[(i+1)%4],r);o[i?'lineTo':'moveTo'](...from);o.quadraticCurveTo(...c,...to)});o.closePath();return o;
 };
 top.holes.push(gate(T.Path));
 add(new T.ExtrudeGeometry(top,{depth:.003,bevelEnabled:true,bevelSize:.0015,bevelThickness:.001,bevelSegments:1,curveSegments:20}).rotateX(-pi/2),m.edge,[0,.5305,0]);
 box(m.black,[0,.5350,-.298],[.128,.002,.066],.0008);
 const lid=new T.Shape([[-.0605,.2685],[.0605,.2685],[.0605,.3275],[-.0605,.3275]].map(p=>new T.Vector2(...p)));
 add(new T.ExtrudeGeometry(lid,{depth:.002,bevelEnabled:false}).rotateX(-pi/2),m.edge,[0,.5345,0]);
 lever(dash,m,gate(T.Shape),automatic);

 // iDrive controller behind the lever.
 const c0=[.042,.5345,.055];
 rod(m.black,c0,[c0[0],c0[1]+.004,c0[2]],.032,30);rod(m.satin,[c0[0],c0[1]+.004,c0[2]],[c0[0],c0[1]+.021,c0[2]],.0245,36);
 rod(m.black,[c0[0],c0[1]+.009,c0[2]],[c0[0],c0[1]+.012,c0[2]],.0252,36);rod(m.chrome,[c0[0],c0[1]+.021,c0[2]],[c0[0],c0[1]+.0225,c0[2]],.0205,36);
 const menu=glowing(paintedLabel(160,64,c=>{c.fillStyle='#111214';c.fillRect(0,0,160,64);text(c,'MENU',80,34,34)}));
 box(m.black,[c0[0],c0[1]+.002,c0[2]+.045],[.034,.006,.013],.002);add(new T.PlaneGeometry(.030,.010).rotateX(-pi/2),menu,[c0[0],c0[1]+.0056,c0[2]+.045]);

 wheelKeys(turn,m,look);
 // The body has no inside of its own. Dark panels stand behind the linings, so neither paint nor lamps show through their gaps:
 // both flanks, the end of the footwells and the load bay behind the rear seat.
 const skirt=(rows,mat)=>{
  const n=rows[0].length,g=new T.BufferGeometry(),ix=[];for(let j=1;j<rows.length;j++)for(let i=1;i<n;i++){const a=(j-1)*n+i,b=a+n;ix.push(a-1,a,b,a-1,b,b-1)}
  g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3));g.setIndex(ix);g.computeVertexNormals();add(g,mat);
 };
 const along=[[-.98,.80],[1.16,.80]];
 for(const s of [-1,1])skirt([.19,.60,.930].map(y=>along.map(([z,x])=>[s*x,y,z])),m.black);
 // The lining of the load bay goes on where that of the rear doors ends.
 const bay=[[.19,.745],[.64,.752],[.72,.750],[.76,.741],[.80,.7235],[.84,.7210],[.88,.7225],[.92,.729],[.945,.735],[.965,.741],[.978,.750],[.982,.763],[.975,.800]];
 // The daylight of cabin-finish.js is worked out up to z 1.18. Behind that everything counts as lit, so it is darker by itself.
 const far=look.material(0x0f1011,{rough:.8}),wall=(s,list)=>bay.map(([y,x])=>list.map(([z,narrow])=>[s*(x-narrow),y,z]));
 if(saloon){
  for(const s of [-1,1])skirt(wall(s,[[.985,0],[1.175,.001]]),m.leather);
  for(const s of [-1,1])skirt(wall(s,[[1.175,.001],[1.45,.05],[1.80,.12]]),far);
  box(m.black,[0,.52,-.985],[1.62,.68,.01]);box(far,[0,.925,1.535],[1.44,.012,.53],.004);box(far,[0,.56,1.80],[1.42,.75,.01]);return;
 }
 for(const s of [-1,1])for(const [list,mat] of [[[[.985,0],[1.165,.001]],m.leather],[[[1.165,.001],[1.45,.004],[1.80,.020],[2.13,.050]],far]])skirt(wall(s,list),mat);
 box(m.black,[0,.52,-.985],[1.62,.68,.01]);box(far,[0,.575,2.12],[1.42,.77,.01]);box(far,[0,.60,1.68],[1.44,.01,.90]);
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
/** Same shape as cluster() in e90-cabin.js. `torque` of the engine gives the consumption, `model` stands under the clock. */
export function fullDials(parent,m,spec,{at,lean,torque,model='330d',automatic}){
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
  const n=currentGear(car),gear=n<0?'R':automatic?n?'D'+n:'P':n?String(n):'N',trip=car.km.toFixed(1).replace('.',','),time=String(Math.floor(hour)%24).padStart(2,'0')+':'+String(Math.floor(hour%1*60)).padStart(2,'0');
  const now=[trip,gear,car.abs,Math.round(v),time].join();if(!lcd.map||now===last)return;last=now;
  const c=lcd.map.image.getContext('2d'),glow='#ffd9c4';c.fillStyle='#0b0c0e';c.fillRect(0,0,160,336);
  for(const [y,h] of [[8,104],[124,204]]){const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#a81a12');g.addColorStop(1,'#7c0f0b');c.fillStyle=g;c.beginPath();c.roundRect(4,y,152,h,7);c.fill()}
  text(c,time,80,40,42,glow,140,'');text(c,car.abs?'ABS':model,80,84,30,glow,140,'');
  text(c,gear,80,166,62,glow);text(c,Math.round(v)+' km/h',80,232,38,glow,144,'');c.fillStyle=glow;c.fillRect(16,262,128,2);text(c,trip+' km',80,294,34,glow,144,'');
  lcd.map.needsUpdate=true;
 }};
}
