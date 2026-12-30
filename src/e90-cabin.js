import * as T from 'three';
import {assembly,glowing,paintedLabel,plain} from './car.js';
import {currentGear,navigation,amberAtNight,bmwSpill} from './bmw-instruments.js';
import {cabinFinish,cabinMaterials} from './cabin-finish.js';
import {followWheel} from './cabin-parts.js';
import {light} from './device.js';
import {curve} from './dynamics.js';
import {LITRES} from './tuning.js';

// The driver's place of the E90. Dashboard, wheel, seats and doors are the ones of the converted
// model; the dials, the screen, the vents and the front of the radio are drawn here.
const pi=Math.PI,white='#fdf7ea',amber='#ff8a3a';
const AXIS=[-.371,.849,-.338],TILT=.295; // steering wheel: centre and lean
const DIAL=[-.375,.930,-.5475],LEAN=.175;

// The windows are those of the Touring: windscreen [y,z below, y,z above], waistline and roof rail [y, half width].
const shell={screen:[1.005,-.965,1.369,-.259],belt:[.935,.845],rail:[1.335,.645],roof:1.40,post:.42,rear:1.1,dash:[.96,-.50],glow:bmwSpill,cluster:[-.375,.93,-.52]};

function text(c,s,x,y,size,color=white,width=1000){
 c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.font='bold '+size+'px Arial, sans-serif';c.fillText(s,x,y,width);
}
/** Dial of 0..top. All needles of the game sweep 2.34 rad to either side. */
function face(top,step,small,unit,red){
 return glowing(paintedLabel(512,512,c=>{
  c.translate(256,256);
  const g=c.createRadialGradient(0,30,0,0,0,256);g.addColorStop(0,'#16171a');g.addColorStop(.8,'#0d0e10');g.addColorStop(1,'#030304');
  c.fillStyle=g;c.fillRect(-256,-256,512,512);
  const angle=v=>(2*v/top-1)*2.34;
  if(red){c.beginPath();c.arc(0,0,228,angle(red)-pi/2,angle(top)-pi/2);c.strokeStyle='#d8301c';c.lineWidth=20;c.stroke()}
  for(let i=0;i<=Math.round(top/small);i++){
   const v=i*small,major=Math.abs(v/step-Math.round(v/step))<1e-6;
   c.save();c.rotate(angle(v));c.fillStyle=white;c.fillRect(major?-3.5:-1.6,-240,major?7:3.2,major?34:20);c.restore();
   if(major)text(c,step<1?v:step>5?v:Math.round(v),Math.sin(angle(v))*176,-Math.cos(angle(v))*176,step>5?33:46);
  }
  text(c,unit,0,-66,22);
 }));
}

/** Two dials with the display between them. `glow` the colour of the display. */
export function cluster(parent,m,spec,{at=DIAL,lean=LEAN,scale=1,red=4.9,step=20,small=10,glow=amber,whiteLCD=false,letter='D',back='#140b06',name='E90 dials',economy=null}={}){
 const base=assembly(parent),{group,add,rod}=base,needle=glowing(plain(0xff5a22)),faces=[];
 group.position.set(...at);group.rotation.x=-lean;group.scale.setScalar(scale);group.name=name;
 const gauge=(x,label)=>{
  faces.push(label);
  add(new T.CircleGeometry(.0615,56),label,[x,0,.0035]);add(new T.TorusGeometry(.0625,economy?.0022:.0016,7,56),economy?m.chrome:m.satin,[x,0,.004]);
  const p=assembly(group);p.group.position.set(x,0,.0035);
  p.strip(needle,[[-.0017,-.012,.005],[-.0006,.055,.005]],[[.0017,-.012,.005],[.0006,.055,.005]]);
  p.rod(m.black,[0,0,.002],[0,0,.009],.0095,22);return p.finish();
 };
 const speed=gauge(-.088,face(spec.dial,step,small,'km/h')),rpm=gauge(.088,face(spec.revs/1000,1,.25,'1/min × 1000',red));
 // Fuel gauge at the foot of the speedometer and the display between the dials.
 const tank=glowing(paintedLabel(160,64,c=>{
  c.fillStyle='#0b0c0e';c.fillRect(0,0,160,64);text(c,'0',14,44,24);text(c,'1',146,44,24);
  for(let i=0;i<=4;i++){c.fillStyle=i?white:'#e23a20';c.fillRect(12+i*33,8,5,i%2?12:20)}
 }));
 faces.push(tank);add(new T.PlaneGeometry(.040,.016),tank,[-.088,-.040,.0042]);
 const hand=assembly(group);hand.group.position.set(-.088,-.040,.005);hand.box(needle,[0,0,0],[.0012,.014,.0006]);const fuel=hand.finish();
 // The better instruments also show what the engine drinks, litres for 100 km, at the foot of the rev counter.
 let drinks=null,thirst=0;
 if(economy){
  const label=glowing(paintedLabel(160,64,c=>{
   c.fillStyle='#0b0c0e';c.fillRect(0,0,160,64);['0','10','20'].forEach((t,i)=>text(c,t,16+i*64,34,22));text(c,'l/100km',80,55,15);
   for(let i=0;i<=4;i++){c.fillStyle=white;c.fillRect(12+i*33,4,5,i%2?10:16)}
  }));
  faces.push(label);add(new T.PlaneGeometry(.044,.0176),label,[.088,-.040,.0042]);
  const h=assembly(group);h.group.position.set(.088,-.040,.005);h.box(needle,[0,0,0],[.0012,.014,.0006]);drinks=h.finish();
 }
 const lcd=glowing(paintedLabel(160,256,()=>{}));add(new T.PlaneGeometry(.040,.064),lcd,[0,-.018,.0035]);
 rod(m.black,[0,-.018,.0015],[0,-.018,.003],.001,6);
 base.finish();let last='';
 return {needles:[rpm,speed],update(car,night){
  for(const f of faces)amberAtNight(f,night);
  if(whiteLCD)amberAtNight(lcd,night);
  needle.color.setRGB(1,.35-.12*night,.13-.08*night);
  fuel.position.x=-.088-.0165+.033*T.MathUtils.clamp(car.fuelFraction??1,0,1);
  if(drinks){
   const e=car.engine,v=Math.abs(car.speed)*3.6,litres=e?.7+Math.max(0,e.load||0)*curve(economy,e.rpm)*e.rpm/9549.3*LITRES:0;
   thirst+=(T.MathUtils.clamp(v<4?0:litres/v*100,0,20)-thirst)*.12;drinks.position.x=.088-.0182+.0363*thirst/20;
  }
  const n=currentGear(car),gear=n===0?'P':n<0?'R':letter+n,trip=car.km.toFixed(1).replace('.',','),key=trip+gear+car.abs;
  if(!lcd.map||key===last)return;last=key;
  const c=lcd.map.image.getContext('2d');c.fillStyle=back;c.fillRect(0,0,160,256);
  text(c,gear,80,70,74,glow);text(c,trip,80,162,40,glow,150);text(c,'km',80,200,26,glow);if(car.abs)text(c,'ABS',80,234,28,'#ffb545');
  lcd.map.needsUpdate=true;
 }};
}

// Radio and climate control on the sloping middle panel, millimetres from its upper left corner.
function radio(c){
 c.scale(4,4);
 const key=(x,y,w,h,t='',size=5)=>{
  c.fillStyle='#050506';c.beginPath();c.roundRect(x,y,w,h,1.6);c.fill();
  const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#55565a');g.addColorStop(.2,'#303134');g.addColorStop(1,'#1a1b1d');
  c.fillStyle=g;c.beginPath();c.roundRect(x+.5,y+.4,w-1,h-1,1.3);c.fill();if(t)text(c,t,x+w/2,y+h/2,size,'#efeae0',w-2);
 };
 const knob=(x,y,r)=>{
  c.fillStyle='#070708';c.beginPath();c.arc(x,y,r+1.6,0,2*pi);c.fill();
  const g=c.createLinearGradient(0,y-r,0,y+r);g.addColorStop(0,'#8c8e92');g.addColorStop(.3,'#3a3b3e');g.addColorStop(1,'#1b1c1e');
  c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,2*pi);c.fill();
 };
 c.fillStyle='#131416';c.fillRect(0,0,260,220);
 // CD slot, six stations, volume.
 c.fillStyle='#020203';c.beginPath();c.roundRect(58,12,144,5,2);c.fill();
 key(20,9,30,11,'▲');key(210,9,30,11,'AM FM');
 for(let i=0;i<6;i++)key(54+i*25.6,25,24,12,String(i+1),6.5);
 knob(36,38,10);key(210,27,30,20,'IZV.',7);key(54,41,74,12,'◀');key(131,41,75,12,'▶');
 // Climate: two temperature wheels, the display and the row of keys.
 c.fillStyle='#08080a';c.beginPath();c.roundRect(24,66,212,64,5);c.fill();
 knob(52,98,17);knob(208,98,17);text(c,'21,5',52,98,8);text(c,'21,5',208,98,8);
 c.fillStyle='#2a1206';c.fillRect(80,76,100,20);text(c,'AUTO',100,87,8,amber);for(let i=0;i<8;i++){c.fillStyle=i<4?amber:'#6b3212';c.fillRect(126+i*6,91-i*1.4,4,2+i*1.4)}
 for(const [i,t] of ['A/C','MAX','OFF','▽'].entries())key(80+i*25.4,102,24,14,t,6);
 for(const [i,t] of ['DTC','','♨','♨','','P⊿'].entries())key(48+i*28,142,26,13,t,6);
}
const vent=()=>paintedLabel(512,128,c=>{
 c.fillStyle='#070708';c.fillRect(0,0,512,128);
 for(let i=0;i<6;i++){const y=12+i*20,g=c.createLinearGradient(0,y,0,y+12);g.addColorStop(0,'#5a5c60');g.addColorStop(.3,'#2b2c2f');g.addColorStop(1,'#0b0b0c');c.fillStyle=g;c.fillRect(8,y,496,12)}
 c.fillStyle='#17181a';for(let i=1;i<6;i++)c.fillRect(8+i*83,8,4,112);c.fillRect(250,0,12,128);
 c.fillStyle='#a7abb0';c.fillRect(120,58,26,8);c.fillRect(366,58,26,8);
});

/** Every mirror of `lens` shows the whole picture, whatever its outline. */
export function wholePicture(lens){
 const {position:p}=lens.attributes,uv=new Float32Array(p.count*2);
 for(const at of [-1,0,1]){
  const mine=i=>(Math.abs(p.getX(i))<.3?0:Math.sign(p.getX(i)))===at,box=new T.Box2(),q=new T.Vector2();
  for(let i=0;i<p.count;i++)if(mine(i))box.expandByPoint(q.set(p.getX(i),p.getY(i)));
  for(let i=0;i<p.count;i++)if(mine(i)){const u=(p.getX(i)-box.min.x)/(box.max.x-box.min.x);uv[i*2]=at>0?1-u:u;uv[i*2+1]=(p.getY(i)-box.min.y)/(box.max.y-box.min.y)}
 }
 lens.setAttribute('uv',new T.BufferAttribute(uv,2));lens.deleteAttribute('cavity');
 return lens;
}
/** Until a camera shows the road behind, for the viewer of single cars. */
export const mirrorGlass=()=>glowing(paintedLabel(64,32,c=>{const g=c.createLinearGradient(0,0,0,32);g.addColorStop(0,'#6d92ae');g.addColorStop(.5,'#dbe7ec');g.addColorStop(.56,'#5e6b4d');g.addColorStop(1,'#4b4f50');c.fillStyle=g;c.fillRect(0,0,64,32)}));
/** The windscreen from inside: the dashboard mirrored in it and a little dust. `half`: its width to one side, below and above. */
export function windscreen(look,shell,color,half=[.80,.60]){
 const [y0,z0,y1,z1]=shell.screen,pane=new T.Mesh(new T.PlaneGeometry(1,1,14,6),look.windscreen(color)),q=pane.geometry.attributes.position;
 for(let j=0;j<=6;j++)for(let i=0;i<=14;i++){const k=1-j/6,y=T.MathUtils.lerp(y0,y1,k);q.setXYZ(j*15+i,(i/7-1)*(T.MathUtils.lerp(half[0],half[1],k)),y,T.MathUtils.lerp(z0,z1,k)+.012)}
 pane.geometry.computeVertexNormals();pane.name='Vējstikls';pane.renderOrder=6;pane.raycast=()=>{};return pane;
}
/** All mirrors sample the same rear camera, the left and the right one different parts of it. */
export function connectMirrors(glasses,texture){
 const mirror=glasses.material;
 const {position,uv}=glasses.geometry.attributes;
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),left=x<0;
  if(Math.abs(x)<.3){uv.setX(i,.96-.92*uv.getX(i));continue}
  uv.setX(i,(left?1:.56)-(left?uv.getX(i):1-uv.getX(i))*.56);
 }
 uv.needsUpdate=true;mirror.map?.dispose();mirror.map=texture;mirror.color.setRGB(.894,.941,1);
 // The picture already has the colours of the screen (see world.js), so they are not converted once more.
 mirror.customProgramCacheKey=()=>'spogulis';
 mirror.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>','')};
 mirror.needsUpdate=true;
}

// iDrive controller behind the lever, the start button and the keys on the wheel.
function options(dash,turn,m){
 const {add,rod,box}=dash,at=[.045,.528,.055];
 box(m.satin,[at[0],at[1]+.001,at[2]],[.086,.004,.104],.002);
 rod(m.black,[at[0],at[1],at[2]],[at[0],at[1]+.006,at[2]],.030,30);rod(m.satin,[at[0],at[1]+.006,at[2]],[at[0],at[1]+.019,at[2]],.0245,34);rod(m.trim,[at[0],at[1]+.019,at[2]],[at[0],at[1]+.0205,at[2]],.0205,34);
 const menu=glowing(paintedLabel(160,64,c=>{c.fillStyle='#111214';c.fillRect(0,0,160,64);text(c,'MENU',80,34,34)}));
 box(m.black,[at[0],at[1]+.005,at[2]+.042],[.034,.006,.013],.002);add(new T.PlaneGeometry(.030,.010).rotateX(-pi/2),menu,[at[0],at[1]+.0086,at[2]+.042]);
 // The start button sits in the trim to the right of the wheel.
 const start=glowing(paintedLabel(192,192,c=>{
  c.fillStyle='#0d0e10';c.fillRect(0,0,192,192);c.strokeStyle='#7d8186';c.lineWidth=5;c.beginPath();c.arc(96,96,88,0,2*pi);c.stroke();
  text(c,'START',96,64,34);text(c,'STOP',96,102,34);text(c,'ENGINE',96,138,24);
 }));
 rod(m.chrome,[-.098,.838,-.413],[-.098,.843,-.400],.0185,34);add(new T.CircleGeometry(.0165,34),start,[-.098,.8432,-.3995],[-.37,0,0]);
 const keys=assembly(turn),panel=(rows)=>glowing(paintedLabel(240,150,c=>{
  c.fillStyle='#060607';c.fillRect(0,0,240,150);
  rows.forEach((row,j)=>row.forEach((t,i)=>{
   const g=c.createLinearGradient(0,j*75,0,j*75+75);g.addColorStop(0,'#404145');g.addColorStop(1,'#17181a');c.fillStyle=g;
   c.beginPath();c.roundRect(i*120+4,j*75+4,112,67,14);c.fill();text(c,t,i*120+60,j*75+39,36,'#efeae0',104);
  }));
 }));
 for(const [s,rows] of [[-1,[['▲','R/T'],['▼','☎']]],[1,[['+','◇'],['−','✱']]]]){
  keys.box(m.black,[s*.111,.026,.0925],[.054,.036,.010],.004,[0,s*-.06,0]);
  keys.add(new T.PlaneGeometry(.048,.030),panel(rows),[s*.111,.026,.0980],[0,s*-.06,0]);
  // Silver spokes, as on the sports wheel.
  keys.box(m.satin,[s*.112,.0005,.0945],[.058,.006,.007],.002,[0,s*-.04,0]);
 }
 keys.finish();
 // Behind the edges of the doors, so the paint of the outside does not show.
 for(const s of [-1,1])box(m.black,[s*.795,.50,.12],[.006,.44,1.7]);
}

/** Takes the panels of the model by role from `inside`. */
/** `full`: every option there was before the facelift. Its value is {torque}, for the gauge that shows the consumption. */
export function e90Cabin(parent,{inside,paint,spec,emblem,medal,full=null}){
 const lens=wholePicture(inside('lens').toNonIndexed());
 const look=cabinFinish(shell),m=cabinMaterials(look,{charcoal:0x2b2c2e,leather:0x252527,black:0x1c1d1f,trim:0x242527,pillar:full?0x3a3a3c:0x98989a,satin:0x94989c,...(full&&{cloth:0x47291f})}),dash=assembly(parent),{group}=dash;
 const mirror=mirrorGlass();
 dash.add(lens,mirror);
 const put=(role,mat,to=group)=>{const o=new T.Mesh(inside(role),mat);o.name='E90 '+role;to.add(o);return o};
 put('dash',m.charcoal);put('inlay',m.satin);put('door',m.leather);put('leather',full?m.hide:m.leather);put('carpet',m.black);put('lining',m.pillar);put('frame',m.black);put('housing',paint);
 const wheel=new T.Group();group.add(wheel);wheel.position.set(...AXIS);wheel.rotation.x=-TILT;wheel.name='E90 wheel';
 const turn=new T.Group();wheel.add(turn);
 put('steer',m.leather,turn).geometry.translate(...AXIS.map(v=>-v)).rotateX(TILT);
 // In the round recess of the airbag.
 const badge=new T.Mesh(medal(.0245,40),emblem);badge.position.set(0,.0245,.106);turn.add(badge);
 const {box,add,rod}=dash;
 // Screen in its own hood on top of the dashboard, as in cars with navigation.
 const nav=navigation(!!full),at=[0,1.008,-.545],[wide,high]=full?[.209,.084]:[.178,.082];
 box(m.charcoal,[at[0],at[1]-.002,at[2]-.05],[wide+.048,high+.022,.10],.022,[-.10,0,0]);
 box(m.black,at,[wide+.018,high+.014,.008],.004,[-.10,0,0]);
 add(new T.PlaneGeometry(wide,high),nav.display,[at[0],at[1]+.0005,at[2]+.0048],[-.10,0,0]);
 const slats=vent();
 add(new T.PlaneGeometry(.25,.036),slats,[0,.9335,-.4925],[-.218,0,0]);
 for(const s of [-1,1])add(new T.PlaneGeometry(.12,.036),slats,[s*.655,.9335,-.4985],[-.218,s*-.05,0]);
 const front=glowing(paintedLabel(1040,880,radio)),panel=new T.Shape();
 panel.moveTo(-.112,-.105);panel.lineTo(.112,-.105);panel.lineTo(.13,.105);panel.lineTo(-.13,.105);panel.closePath();
 const sheet=new T.ShapeGeometry(panel),q=sheet.attributes;for(let i=0;i<q.position.count;i++)q.uv.setXY(i,q.position.getX(i)/.26+.5,q.position.getY(i)/.21+.5);
 add(sheet,front,[0,.677,-.3885],[-.062,0,0]);
 for(const x of [-.078,.078])rod(m.trim,[x,.681,-.39],[x,.682,-.374],.0165,28);
 if(full)options(dash,turn,m);
 const dials=cluster(group,m,spec,full?{economy:full.torque,letter:'',scale:1.03}:{});
 dash.finish();group.name='E90';group.userData.cabin=true;
 const glasses=group.children.find(o=>o.material===mirror),screen=group.children.find(o=>o.material===nav.display);
 if(!light)group.add(windscreen(look,shell,m.charcoal.color));
 look.settle(group,o=>o===glasses);
 return {group,wheel:turn,needles:dials.needles,connectMirrors:texture=>connectMirrors(glasses,texture),monitor:{screen,toggle:nav.toggle},eye:new T.Vector3(-.371,1.165,.33),tilt:.13,
  instruments(dt,car,sky,radar){dials.update(car,sky.night);followWheel(turn,car);amberAtNight(front,sky.night);nav.update(dt,car,sky,radar)}};
}
