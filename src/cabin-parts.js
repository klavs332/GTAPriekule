// Pieces that the dashboards of all cars are put together from: bent panels, vents, knobs, dials,
// stalks, pedals, levers and steering wheels. Metres; -Z is ahead, the driver sits at x -.355.
import * as T from 'three';
import {assembly,paintedLabel} from './car.js';
import {pick} from './device.js';
import {specs} from './specs.js';

const pi=Math.PI;
export const driver=-.355,smooth=T.MathUtils.smoothstep,mix=T.MathUtils.lerp;
/** Rounder shapes for stronger computers. */
export const fineness=pick(.40,.48,.68,1.5);
/** Edges of the smallest parts are only rounded where there is time for them. */
export const soft=r=>fineness>1?r:0;
export const segments=(n,least=3)=>Math.max(least,Math.round(n*fineness));

/** Sweeps a section across the cabin. Shared vertices keep the highlights smooth. */
export function sweep(dash,material,a,b,n,section){
 const rows=section(a).length,grid=new T.PlaneGeometry(1,1,n,rows-1),p=grid.attributes.position;
 for(let i=0;i<=n;i++){
  const column=section(a+(b-a)*i/n);
  for(let j=0;j<rows;j++)p.setXYZ(j*(n+1)+i,...column[j]);
 }
 grid.computeVertexNormals();dash.add(grid,material);
}
/** More points along a section: round where the outline bends, but true to the given points. */
export function rounded(points,n=segments(3,2)){
 const out=[],k=points[0].length;
 for(let i=0;i<points.length-1;i++){
  const [a,b,c,d]=[points[Math.max(0,i-1)],points[i],points[i+1],points[Math.min(points.length-1,i+2)]];
  for(let s=0;s<n;s++){
   const t=s/n,t2=t*t,t3=t2*t;
   out.push(Array.from({length:k},(_,j)=>{
    // Tangents are held back at sharp steps, so nothing swings over.
    const u=b[j]-a[j],v=c[j]-b[j],w=d[j]-c[j],m0=u*v<=0?0:2*u*v/(u+v),m1=v*w<=0?0:2*v*w/(v+w);
    return (2*t3-3*t2+1)*b[j]+(t3-2*t2+t)*m0+(3*t2-2*t3)*c[j]+(t3-t2)*m1;
   }));
  }
 }
 out.push(points.at(-1));return out;
}
/** A smooth tube through the points. */
export function tube(dash,mat,points,r,sides=8,steps=points.length*4,closed=false){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed,'centripetal');
 dash.add(new T.TubeGeometry(curve,segments(steps,4),r,segments(sides,5),closed),mat);
}
/** Turns points about the middle and then moves them, for groups of parts on a leaning face. */
export function onFace(at,rot){
 const e=new T.Euler(...rot),p=new T.Vector3();
 return (u,v,d=0)=>{p.set(u,v,d).applyEuler(e);return [at[0]+p.x,at[1]+p.y,at[2]+p.z]};
}
/** A flat plate with rounded corners and edges, facing +Z. `depth` goes back from the face. */
export function plate(w,h,r,depth,bevel=Math.min(r,.0015)){
 const x=w/2-bevel,y=h/2-bevel,q=Math.max(.0002,r-bevel),s=new T.Shape();
 s.moveTo(-x+q,-y);s.lineTo(x-q,-y);s.absarc(x-q,-y+q,q,-pi/2,0);s.lineTo(x,y-q);s.absarc(x-q,y-q,q,0,pi/2);
 s.lineTo(-x+q,y);s.absarc(-x+q,y-q,q,pi/2,pi);s.lineTo(-x,-y+q);s.absarc(-x+q,-y+q,q,pi,pi*1.5);
 return shaped(s,depth,bevel);
}
/** Any outline as a plate, with its front at z 0. */
export function shaped(shape,depth,bevel=.0015){
 const g=new T.ExtrudeGeometry(shape,{depth:Math.max(.0001,depth-2*bevel),bevelSize:bevel,bevelThickness:bevel,bevelSegments:segments(2,1),curveSegments:segments(5,3)});
 return g.translate(0,0,-depth+bevel);
}

/** One picture for all the print of a cabin, so that it is drawn in one go. */
export function printSheet(look,w=pick(512,768,1024,2048),h=w){
 const canvas=typeof document==='undefined'?null:document.createElement('canvas');
 let map=null,c=null;
 if(canvas){canvas.width=w;canvas.height=h;c=canvas.getContext('2d');map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=pick(2,4,8,16)}
 const material=look.material(0xffffff,{map,rough:.42,transparent:false}),clear=look.material(0xffffff,{map,rough:.6,alphaTest:.35});
 let x=0,y=0,row=0;
 /** Draws a cell of `u` by `v` units, `scale` pixels each, and gives its place. */
 function cell(u,v,scale,draw){
  scale*=w/2048;
  const cw=Math.ceil(u*scale),ch=Math.ceil(v*scale);
  if(x+cw+2>w){x=0;y+=row+3;row=0}
  if(c){c.save();c.beginPath();c.rect(x+1,y+1,cw,ch);c.clip();c.translate(x+1,y+1);c.scale(cw/u,ch/v);draw(c);c.restore()}
  const at=[(x+1.5)/w,1-(y+ch+.5)/h,(x+cw+.5)/w,1-(y+1.5)/h];
  x+=cw+3;row=Math.max(row,ch);return at;
 }
 /** Fits a flat shape to a cell and gives its print a colour after dark. */
 function fit(g,[a,b,c2,d],glow=[0,0,0]){
  g.computeBoundingBox();const {min,max}=g.boundingBox,p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++)uv.setXY(i,a+(c2-a)*(p.getX(i)-min.x)/(max.x-min.x),b+(d-b)*(p.getY(i)-min.y)/(max.y-min.y));
  const n=g.index?g.toNonIndexed():g,count=n.attributes.position.count,tint=new Float32Array(count*3);
  for(let i=0;i<count;i++)tint.set(glow,i*3);
  n.setAttribute('glow',new T.BufferAttribute(tint,3));return n;
 }
 return {material,clear,cell,fit,
  /** A flat rectangle with that cell. */
  plane:(w,h,at,glow,sx=1,sy=1)=>fit(new T.PlaneGeometry(w,h,sx,sy),at,glow)};
}
export function text(c,s,x,y,size,color='#f2f2ee',width=1000,font='bold'){
 c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
 c.font=font+' '+size+'px Arial, sans-serif';c.fillText(s,x,y,width);
}
export function gradient(c,y,h,...colors){
 const g=c.createLinearGradient(0,y,0,y+h);
 colors.forEach((v,i)=>g.addColorStop(colors.length>1?i/(colors.length-1):0,v));
 return g;
}

// --- vents, knobs, keys ---------------------------------------------------
/** A vent with a frame, a dark throat, slats and a thumb wheel. */
export function vent(dash,m,at,w,h,{turn=0,lean=-.24,frame=m.trim,slats=5,rows=slats,edge=m.edge,upright=3,r=.006,wheel=true,ring=.007}={}){
 const rot=[lean,turn,0,'YXZ'],p=onFace(at,rot),{box,add}=dash;
 // The frame: four sides around the opening.
 const outer=new T.Shape(),o=ring,W=w/2+o,H=h/2+o,q=r+o;
 outer.moveTo(-W+q,-H);outer.lineTo(W-q,-H);outer.absarc(W-q,-H+q,q,-pi/2,0);outer.lineTo(W,H-q);outer.absarc(W-q,H-q,q,0,pi/2);outer.lineTo(-W+q,H);outer.absarc(-W+q,H-q,q,pi/2,pi);outer.lineTo(-W,-H+q);outer.absarc(-W+q,-H+q,q,pi,pi*1.5);
 const hole=new T.Path(),a=w/2,b=h/2;
 hole.moveTo(-a+r,-b);hole.absarc(-a+r,-b+r,r,-pi/2,-pi,true);hole.absarc(-a+r,b-r,r,pi,pi/2,true);hole.absarc(a-r,b-r,r,pi/2,0,true);hole.absarc(a-r,-b+r,r,0,-pi/2,true);
 outer.holes.push(hole);
 add(shaped(outer,.016,.0014),frame,p(0,0,.004),rot);
 box(m.black,p(0,0,-.024),[w,h,.004],0,rot);
 for(const s of [-1,1]){box(m.black,p(s*(w/2+.001),0,-.012),[.003,h,.028],0,rot);box(m.black,p(0,s*(h/2+.001),-.012),[w,.003,.028],0,rot)}
 for(let i=0;i<upright;i++)box(m.trim,p((i-(upright-1)/2)*w/(upright+.2),0,-.012),[.0018,h,.016],0,rot);
 // Slats lean downwards; the bright edge is where they catch the light.
 const tilt=new T.Euler(lean-.32,turn,0,'YXZ'),slat=[tilt.x,tilt.y,0,'YXZ'];
 for(let i=0;i<rows;i++){
  const y=(i-(rows-1)/2)*h/(rows+.15);
  box(m.trim,p(0,y,-.002),[w-.001,.0026,.013],soft(.0011),slat);
 }
 box(m.black,p(0,h*.02,.0045),[.020,.011,.009],.003,rot);box(edge,p(0,h*.02,.0095),[.014,.0016,.0012],0,rot);
 if(wheel){
  const x=w/2+ring+.007;dash.add(new T.CylinderGeometry(.013,.013,.0055,segments(20,10)).rotateZ(pi/2),m.black,p(x,0,-.006),rot);
  for(let i=-2;i<=2;i++)box(m.edge,p(x,i*.0045,.0066),[.0052,.0011,.001],0,rot);
 }
}
/** A round vent whose whole insert turns. */
export function roundVent(dash,m,at,r,{turn=0,lean=-.24,ring=m.chrome,slats=5,width=.17,bolts=0}={}){
 const rot=[lean,turn,0,'YXZ'],p=onFace(at,rot),n=segments(36,14);
 dash.add(new T.CylinderGeometry(r*.98,r*.9,.03,n).rotateX(pi/2),m.black,p(0,0,-.016),rot);
 for(let i=0;i<slats;i++){
  const y=(i-(slats-1)/2)*r*1.7/slats,w=2*Math.sqrt(Math.max(0,.80*r*r-y*y));
  dash.box(m.trim,p(0,y,.003),[w,.0030,.012],soft(.0012),[lean-.3,turn,0,'YXZ']);
 }
 dash.box(m.trim,p(0,0,.002),[.003,r*1.75,.010],soft(.001),rot);
 dash.add(new T.TorusGeometry(r,r*width,segments(12,6),n),ring,p(0,0,.005),rot);
 dash.add(new T.CylinderGeometry(r*.19,r*.21,.008,segments(20,10)).rotateX(pi/2),ring,p(0,0,.0095),rot);
 for(let i=0;i<bolts;i++){const a=(i+.5)*2*pi/bolts;dash.add(new T.CylinderGeometry(r*.045,r*.045,.002,6).rotateX(pi/2),m.trim,p(r*Math.cos(a),r*Math.sin(a),.005+r*width),rot)}
}
/** A turning knob with grips around it and a pointer. */
export function knob(dash,m,p,rot,r,h,{cap=m.trim,skirt=m.black,mark=m.edge,angle=0,ribs=pick(0,0,18,26)}={}){
 const n=segments(30,12);
 dash.add(new T.CylinderGeometry(r*1.22,r*1.28,h*.22,n).rotateX(pi/2),skirt,p(0,0,h*.11),rot);
 const profile=[[r,0],[r*.97,h*.78],[r*.92,h*.93],[r*.80,h],[0,h]].map(([a,b])=>new T.Vector2(a,b));
 dash.add(new T.LatheGeometry(profile,n).rotateX(pi/2),cap,p(0,0,0),rot);
 for(let i=0;i<ribs;i++){
  const a=i*2*pi/ribs;dash.box(cap,p(r*.985*Math.cos(a),r*.985*Math.sin(a),h*.46),[r*.05,r*.07,h*.72],0,[rot[0],rot[1],a,rot[3]||'XYZ']);
 }
 dash.box(mark,p(Math.sin(angle)*r*.62,Math.cos(angle)*r*.62,h+.0003),[r*.09,r*.5,.0008],0,[rot[0],rot[1],-angle,rot[3]||'XYZ']);
}

// --- dials ----------------------------------------------------------------
export function currentGear({engine:e,speed}){
 if(!e||e.free||(!e.manual&&Math.abs(speed)*3.6<.3))return 0;
 return e.gear<0?-1:e.gear+1;
}
/** Forward gears of a car, for the picture on its lever. */
export const gearsOf=kind=>specs[kind]?.gearbox.ratios.length??5;
/** Both big needles use the same zero and sweep in the whole garage, see finishCar in cars.js. */
export const BIG=2.34;
const angleOf=(i,count,by)=>(2*i/count-1)*by;
/**
 * Paints one dial into a circle of radius 100 around the middle of the cell.
 * style: ink, red, face [centre, edge], font size, ticks [long, short, wide, thin], inner (print beside the scale).
 */
export function paintDial(c,kind,{revs,dial,red},style={}){
 const {ink='#f3f3ee',hot='#e5301d',face=['#17181a','#0b0c0d'],size=1,ticks=[17,10,3.4,1.5],inner=true,every=20,numbers=.62,small:tiny=1.05,cold=null,caption=true,ring=null}=style;
 const small=kind==='fuel'||kind==='temp',rpm=kind==='rpm',by=small?tiny:BIG;
 const count=small?8:rpm?revs/250:dial/(every/4),step=small?4:4;
 c.translate(100,100);
 const g=c.createRadialGradient(0,20,0,0,0,102);g.addColorStop(0,face[0]);g.addColorStop(1,face[1]);
 c.fillStyle=g;c.fillRect(-101,-101,202,202);
 if(ring){c.strokeStyle=ring;c.lineWidth=2;c.beginPath();c.arc(0,0,97,0,2*pi);c.stroke()}
 const arc=(a,b,color,r,w)=>{c.beginPath();c.arc(0,0,r,angleOf(a,count,by)-pi/2,angleOf(b,count,by)-pi/2);c.strokeStyle=color;c.lineWidth=w;c.stroke()};
 if(rpm&&red)arc(red/250,count,hot,89,6);
 if(kind==='temp')arc(6.9,8,hot,86,9);
 if(kind==='fuel')arc(0,1,hot,86,9);
 for(let i=0;i<=count;i++){
  const major=i%step===0,middle=!small&&i%2===0,a=angleOf(i,count,by);
  c.save();c.rotate(a);c.fillStyle=rpm&&red&&i*250>=red?hot:ink;
  const w=(major?ticks[2]:ticks[3])*(small?2:1),l=(major?ticks[0]:middle?ticks[1]*1.15:ticks[1]*.75)*(small?1.2:1);c.fillRect(-w/2,-94,w,l);c.restore();
  if(!major)continue;
  if(kind==='temp'&&style.symbols!==false&&i===4)continue;
  const n=small?(kind==='fuel'?['0','½','1']:['50','','130'])[i/4]:rpm?i/4:i*every/4,r=small?58:100*numbers;
  text(c,n,r*Math.sin(a),-r*Math.cos(a),(small?22:rpm?20:every>20?17:14.5)*size,ink,40,style.weight||'bold');
 }
 if(!small&&caption){
  text(c,rpm?'1/min':'km/h',0,rpm?33:34,9.5,ink);if(rpm)text(c,'× 1000',0,45,8,ink);
 }else if(kind==='fuel'&&inner){
  c.strokeStyle=c.fillStyle=ink;c.lineWidth=4;c.strokeRect(-13,26,17,26);c.fillRect(-13,39,17,14);c.beginPath();c.moveTo(4,34);c.lineTo(14,37);c.lineTo(14,50);c.stroke();
 }else if(kind==='temp'&&inner){
  c.fillStyle=ink;c.fillRect(-2.5,22,5,24);c.beginPath();c.arc(0,48,6.5,0,2*pi);c.fill();for(let i=0;i<3;i++)c.fillRect(0,24+i*7,9,2.5);
 }
 if(cold)cold(c);
}
/**
 * The instruments: `gauges` is [[kind,x,y,r]…] on the face at `at` leaning by `lean`. Gives the group's needles
 * and update(car,night). `lcd` [x,y,w,h,paint(c,{gear,trip,car})] is redrawn only when its text changes.
 */
export function instrumentPanel(parent,look,m,sheet,{name,at,lean=-.205,gauges,limits,style={},glow=[.5,.6,1],needle=0xf0321c,needleGlow=[1,.10,.05],rings=m.satin,back,lcd,telltales=true,hub=m.black,ringWidth=.0013,pointer=1}){
 const part=assembly(parent),{group,add,rod,box}=part,named={},n=segments(56,24);
 group.position.set(...at);group.rotation.x=lean;
 if(back)back(part);
 const hand=look.material(needle,{rough:.5});hand.userData.cabin.lit.value.setRGB(...needleGlow.map(v=>v*5));hand.defaultAttributeValues={glow:[1,1,1]};
 for(const [kind,x,y,r,own={}] of gauges){
  const cell=sheet.cell(200,200,r>.04?pick(2,2.4,2.56,2.56):1.3,c=>paintDial(c,kind,limits,{...style,...own}));
  add(sheet.fit(new T.CircleGeometry(r,n),cell,glow),sheet.material,[x,y,.0022]);
  // The dial lies in a shallow well with a bright rim.
  if(rings){add(new T.TorusGeometry(r+ringWidth*.6,ringWidth,segments(7,5),n),rings,[x,y,.0032])}
  const p=assembly(group),w=(r<.04?.0012:.0017)*pointer;
  p.group.position.set(x,y,0);p.group.name=name+' '+kind;
  p.strip(hand,[[-w,-r*.16,.006],[-w*.35,r*.90,.006]],[[w,-r*.16,.006],[w*.35,r*.90,.006]]);
  p.rod(hub,[0,0,.004],[0,0,.0098],r*.13,segments(20,10));
  named[kind]=p.finish();
 }
 let screen=null,last='';
 if(lcd){
  const [x,y,w,h,,px=6000]=lcd,label=paintedLabel(Math.round(w*px),Math.round(h*px),()=>{});
  label.defines={...label.defines,GLOW:1};
  box(m.gloss,[x,y,.002],[w+.004,h+.004,.004],.0015);
  add(new T.PlaneGeometry(w,h),label,[x,y,.0048]);screen=label;
 }
 // Warning lamps: dark symbols behind the glass, here only two that say something.
 let brakeLamp=null;
 if(telltales){
  brakeLamp=paintedLabel(64,64,c=>{c.clearRect(0,0,64,64);c.strokeStyle='#ff2a1c';c.lineWidth=6;c.beginPath();c.arc(32,32,19,0,2*pi);c.stroke();text(c,'!',32,34,30,'#ff2a1c')});
  brakeLamp.transparent=true;brakeLamp.defines={GLOW:1};
  const [x,y]=telltales===true?[0,-.052]:telltales;add(new T.PlaneGeometry(.0105,.0105),brakeLamp,[x,y,.0060]);
 }
 part.finish();
 return {group,rpm:named.rpm,speed:named.speed,needles:[named.rpm,named.speed],
  update(car,night){
   if(named.fuel)named.fuel.rotation.z=(style.small??1.05)*(1-2*T.MathUtils.clamp(car.fuelFraction??1,0,1));
   if(brakeLamp)brakeLamp.opacity=car.locked||car.hand?1:0;
   if(!screen?.map)return;
   const g=currentGear(car),gear=g===0?'N':g<0?'R':String(g),trip=(car.km??0).toFixed(1).replace('.',','),key=gear+trip+!!car.abs+(night>.4);
   if(key===last)return;
   last=key;const canvas=screen.map.image,c=canvas.getContext('2d');c.setTransform(1,0,0,1,0,0);
   lcd[4](c,{gear,trip,abs:!!car.abs,night,w:canvas.width,h:canvas.height});screen.map.needsUpdate=true;
  }};
}

// --- controls -------------------------------------------------------------
/** The shroud of the steering column with two stalks and the ignition lock. */
export function column(dash,m,{at=[driver,.767,-.243],size=[.125,.084,.21],lean=-.21,reach=.205,y=.803,z=-.222,key=true,stalk=.0082,sheet=null}={}){
 const {box,rod,add}=dash,[x]=at;
 box(m.trim,at,size,.027,[lean,0,0]);box(m.black,[x,at[1]-.001,at[2]+.002],[size[0]+.0012,.0016,size[2]-.03],0,[lean,0,0]);
 for(const s of [-1,1]){
  const a=[x+s*.052,y-.012,z-.030],b=[x+s*.125,y-.004,z-.006],c=[x+s*reach,y+.007,z+.004];
  tube(dash,m.black,[a,b,c],stalk,8,6);
  // The flat handle with a turning end.
  add(new T.SphereGeometry(1,segments(16,8),segments(10,6)).scale(.046,.0115,.0075),m.trim,[c[0]-s*.036,c[1]-.002,c[2]],[0,0,s*.13]);
  rod(m.black,[c[0]-s*.006,c[1]+.002,c[2]],[c[0]+s*.012,c[1]+.0045,c[2]+.001],.0095,segments(14,8));
  if(sheet){
   const mark=sheet.cell(60,20,3,c=>{c.clearRect(0,0,60,20);c.strokeStyle='#dcdcd8';c.lineWidth=2;c.beginPath();
    if(s<0){c.moveTo(6,10);c.lineTo(14,4);c.lineTo(14,16);c.closePath();c.moveTo(54,10);c.lineTo(46,4);c.lineTo(46,16);c.closePath()}else{c.arc(30,16,12,pi*1.2,pi*1.8);c.moveTo(30,16);c.lineTo(38,6)}c.stroke()});
   add(sheet.plane(.026,.0088,mark),sheet.clear,[c[0]-s*.038,c[1]-.002,c[2]+.0079],[0,0,s*.13]);
  }
 }
 if(!key)return;
 rod(m.chrome,[x+.066,at[1]-.004,z-.018],[x+.080,at[1]-.004,z-.004],.0135,segments(20,10));
 box(m.black,[x+.094,at[1]-.004,z+.012],[.010,.024,.034],.004,[0,.75,0]);
 add(new T.TorusGeometry(.012,.0011,6,segments(20,10)),m.chrome,[x+.110,at[1]-.016,z+.030],[0,.8,0]);
}
export function pedals(dash,m,{automatic=false,metal=false,at=[driver,.448,-.40]}={}){
 const {box}=dash,[x,y,z]=at,list=automatic?[[-.055,.105,.062],[.075,.05,.14]]:[[-.115,.056,.072],[-.012,.064,.072],[.092,.046,.14]];
 for(const [dx,w,h] of list){
  const p=onFace([x+dx,y,z],[-.38,0,0]);
  box(m.black,p(0,h*.55,-.02),[.016,h*1.2,.016],.004,[-.38,0,0]);box(m.black,p(0,0,0),[w,h,.014],.004,[-.38,0,0]);
  if(metal)box(m.satin,p(0,0,.0075),[w-.006,h-.006,.002],.001,[-.38,0,0]);
  for(let i=-2;i<=2;i++)box(m.trim,p(0,i*h*.18,.008),[w*.82,.005,.0035],soft(.001),[-.38,0,0]);
 }
}
/** A pleated gaiter. */
export function gaiter(dash,m,[x,y,z],top,bottom,h,stretch=1.25,folds=6){
 const boot=new T.CylinderGeometry(top,bottom,h,segments(40,16),segments(9,4),true),p=boot.attributes.position;
 for(let i=0;i<p.count;i++){
  const t=.5-p.getY(i)/h,a=Math.atan2(p.getX(i),p.getZ(i)),bulge=1+.12*Math.sin(t*pi),f=bulge*(1+.055*Math.sin(folds*a+t*5)*Math.sin(t*pi));
  p.setXYZ(i,p.getX(i)*f,p.getY(i)+.006*Math.sin(t*pi*5)*t,p.getZ(i)*f*stretch);
 }
 boot.computeVertexNormals();dash.add(boot,m.leather,[x,y+h/2,z]);
}
/** Gear lever on its own group. `shift(car)` moves it. gears 0 is an automatic with its gate. */
export function gearLever(parent,m,sheet,{at,gears=5,scale=.92,knob:shape='ball',ring=m.chrome,cap=m.leather,glow=[0,0,0],lift=.088,left=true,emblem}){
 const lever=assembly(parent),{group,add,rod}=lever;group.position.set(...at);group.scale.setScalar(scale);
 const n=segments(26,12);
 if(gears){
  gaiter(lever,m,[0,0,0],.0165,.062,lift);rod(ring,[0,lift-.004,0],[0,lift+.014,0],.0172,n);
  // A pear, a ball or a fluted grip.
  const outlines={ball:[[.0150,.0],[.0190,.010],[.0268,.024],[.0290,.036],[.0270,.048],[.0190,.0575],[.0100,.0605],[0,.061]],
   pear:[[.0140,.0],[.0160,.016],[.0215,.034],[.0265,.050],[.0262,.062],[.0205,.071],[.0110,.0745],[0,.075]],
   stick:[[.0135,.0],[.0150,.020],[.0165,.044],[.0205,.060],[.0220,.072],[.0195,.082],[.0110,.0865],[0,.087]]};
  add(new T.LatheGeometry(rounded(outlines[shape],2).map(([r,y])=>new T.Vector2(r,y)),n).scale(1,1,shape==='pear'?1.12:1.04),cap,[0,lift+.012,0]);
  const top=lift+.012+outlines[shape].at(-1)[1];
  const pattern=sheet.cell(100,100,1.6,c=>{
   c.fillStyle='#0d0e10';c.fillRect(0,0,100,100);c.fillStyle='#e9ebeb';
   const odd=gears>5?left?['R','1','3','5']:['1','3','5','']:left?['R','1','3','5']:['1','3',gears>4?'5':''],gap=odd.length>3?22:29,from=50-gap*(odd.length-1)/2;
   c.fillRect(from,48.6,gap*(odd.length-1),2.6);
   odd.forEach((g,i)=>{const x=from+gap*i,below=left?(i?(i*2<=gears?String(i*2):''):''):['2','4',gears>5?'6':'R','R'][i];
    c.fillRect(x-1.2,38,2.4,below?24:12);if(g)text(c,g,x,28,15);if(below)text(c,below,x,72,15)});
  });
  add(sheet.fit(new T.CircleGeometry(.0165,n),pattern,glow),sheet.material,[0,top-.0010,.0062],[-1.24,0,0]);
  if(emblem)emblem(lever,lift);
 }else{
  rod(m.chrome,[0,-.01,0],[0,.060,.004],.0065,n);
  add(new T.SphereGeometry(1,n,segments(16,8)).scale(.024,.030,.036),cap,[0,.082,.006]);rod(ring,[0,.052,.003],[0,.058,.004],.012,n);
 }
 lever.finish();
 return car=>{
  const gear=car.engine?.shift?0:currentGear(car);
  if(!gears){group.rotation.set(gear===-1?-.10:gear?.10:0,0,0);return}
  const far=!left&&gear===-1,column=left?gear===-1?.17:gear<3?.08:gear<5?-.01:-.10:gear===-1?-.12:gear<3?.12:gear<5?0:-.12;
  group.rotation.set(!gear?0:!far&&(gear===-1||gear%2)?-.12:.12,0,!gear?0:column);
 };
}
/** Handbrake beside the lever; it comes up when it is pulled. */
export function handbrake(parent,m,at,{grip=m.leather,length=.20,button=m.chrome}={}){
 const part=assembly(parent),{group,add,rod,box}=part,n=segments(18,8);group.position.set(...at);
 // The lever points forwards from its pivot behind.
 rod(m.black,[0,0,0],[0,.016,-length*.45],.0125,n);
 add(new T.LatheGeometry(rounded([[.0130,0],[.0155,.03],[.0165,.075],[.0150,.108],[.0135,.118],[0,.120]],2).map(([r,y])=>new T.Vector2(r,y)),n).rotateX(-pi/2),grip,[0,.016,-length*.42],[.09,0,0]);
 rod(button,[0,.0275,-length*.42-.118],[0,.0285,-length*.42-.130],.0062,n);
 part.finish();
 return on=>{group.rotation.x+=((on?.30:0)-group.rotation.x)*.35};
}

// --- steering wheels ------------------------------------------------------
/** Pixels of a maker's badge drawn on a circle of radius 100. */
export const badges={
 vw(c){
  c.fillStyle='#cfd4d8';c.beginPath();c.arc(0,0,100,0,2*pi);c.fill();c.fillStyle='#101317';c.beginPath();c.arc(0,0,85,0,2*pi);c.fill();
  c.save();c.beginPath();c.arc(0,0,86,0,2*pi);c.clip();c.strokeStyle='#e4e8ea';c.lineWidth=15;c.lineJoin='miter';
  c.beginPath();c.moveTo(-40,-82);c.lineTo(0,-5);c.lineTo(40,-82);c.stroke();
  c.beginPath();c.moveTo(-79,-41);c.lineTo(-38,70);c.lineTo(0,-2);c.lineTo(38,70);c.lineTo(79,-41);c.stroke();c.restore();
 },
 bmw(c){
  c.fillStyle='#cfd4d8';c.beginPath();c.arc(0,0,100,0,2*pi);c.fill();c.fillStyle='#0b0d12';c.beginPath();c.arc(0,0,94,0,2*pi);c.fill();
  c.fillStyle='#cfd4d8';c.beginPath();c.arc(0,0,60,0,2*pi);c.fill();
  for(let i=0;i<4;i++){c.fillStyle=i%2?'#f7f9fa':'#1d79c4';c.beginPath();c.moveTo(0,0);c.arc(0,0,55,pi+i*pi/2,pi+(i+1)*pi/2);c.fill()}
  for(const [l,a] of [['B',-.62],['M',0],['W',.62]]){c.save();c.rotate(a);text(c,l,0,-77,30,'#ffffff');c.restore()}
 },
 volvo(c){
  c.fillStyle='#c6cbd0';c.beginPath();c.arc(-6,6,86,0,2*pi);c.fill();c.fillStyle='#191c20';c.beginPath();c.arc(-6,6,64,0,2*pi);c.fill();
  c.fillStyle='#c6cbd0';c.beginPath();c.moveTo(96,-96);c.lineTo(96,-46);c.lineTo(46,-96);c.closePath();c.fill();
  c.fillStyle='#1a3767';c.fillRect(-92,-14,172,40);c.strokeStyle='#c6cbd0';c.lineWidth=5;c.strokeRect(-92,-14,172,40);text(c,'VOLVO',-6,7,38,'#e8ecef',150);
 },
 mercedes(c){
  c.fillStyle='#d5dade';c.beginPath();c.arc(0,0,100,0,2*pi);c.fill();c.fillStyle='#15171a';c.beginPath();c.arc(0,0,86,0,2*pi);c.fill();
  c.fillStyle='#dde2e5';for(let i=0;i<3;i++){c.save();c.rotate(i*2*pi/3);c.beginPath();c.moveTo(-13,-8);c.lineTo(0,-88);c.lineTo(13,-8);c.lineTo(0,8);c.closePath();c.fill();c.restore()}
 },
 brabus(c){
  c.fillStyle='#dfe4e8';c.beginPath();c.arc(0,0,100,0,2*pi);c.fill();c.fillStyle='#0a0b0c';c.beginPath();c.arc(0,0,88,0,2*pi);c.fill();
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#e9edf0';c.font='900 148px Georgia, "Times New Roman", serif';c.fillText('B',0,6);
 },
 gsx(c){
  c.fillStyle='#ed2934';
  for(let i=0;i<3;i++){c.beginPath();c.moveTo(0,0);c.lineTo(-27,-43);c.lineTo(0,-89);c.lineTo(27,-43);c.fill();c.rotate(2*pi/3)}
 },
 gc8(c){
  c.beginPath();c.ellipse(0,0,96,55,0,0,2*pi);c.fillStyle='#173e82';c.fill();c.lineWidth=7;c.strokeStyle='#d3e2f0';c.stroke();
  c.fillStyle='#fff';for(const [x,y,r] of [[-36,-7,31],[17,-26,13],[27,19,12],[60,-7,13],[-12,23,11],[4,2,10]]){
   c.beginPath();c.moveTo(x-r,y);c.lineTo(x,y-r*.6);c.lineTo(x+r,y);c.lineTo(x,y+r*.6);c.fill()
  }
 },
 c5(c){
  c.fillStyle='#e7e8ee';c.font='bold italic 108px Arial';c.textAlign='center';c.fillText('Z06',0,36,180);
 },
 honda(c){
  c.strokeStyle='#e6e8ed';c.lineWidth=12;c.beginPath();c.roundRect(-90,-70,180,140,28);c.stroke();
  c.lineWidth=21;c.beginPath();for(const d of [-1,1]){c.moveTo(d*48,-64);c.lineTo(d*32,65)}c.moveTo(-36,8);c.lineTo(36,8);c.stroke();
 },
 lada(c){
  c.fillStyle='#cfd4d8';c.beginPath();c.roundRect(-72,-96,144,192,22);c.fill();c.fillStyle='#8c1416';c.beginPath();c.roundRect(-58,-82,116,164,14);c.fill();
  c.fillStyle='#e8ebed';c.beginPath();c.moveTo(-42,34);c.quadraticCurveTo(0,72,44,28);c.lineTo(30,26);c.quadraticCurveTo(0,42,-42,34);c.fill();c.fillRect(-8,-62,8,94);c.beginPath();c.moveTo(6,-54);c.quadraticCurveTo(44,-24,38,14);c.lineTo(6,22);c.closePath();c.fill();
 },
 renault(c){
  c.strokeStyle='#d9dde0';c.lineWidth=26;c.lineJoin='miter';c.beginPath();c.moveTo(0,-82);c.lineTo(44,0);c.lineTo(0,82);c.lineTo(-44,0);c.closePath();c.stroke();
 },
 hyundai(c){
  c.fillStyle='#cfd4d8';c.beginPath();c.ellipse(0,0,100,62,0,0,2*pi);c.fill();c.fillStyle='#15171a';c.beginPath();c.ellipse(0,0,86,48,0,0,2*pi);c.fill();
  c.strokeStyle='#e0e4e7';c.lineWidth=15;c.beginPath();c.moveTo(-42,38);c.bezierCurveTo(-34,8,-24,-10,-16,-40);c.moveTo(42,-38);c.bezierCurveTo(34,-8,24,10,16,40);c.moveTo(-40,8);c.bezierCurveTo(-10,-12,14,12,40,-8);c.stroke();
 },
 // A winged arrow to the right: three feathers and an eye.
 skoda(c){
  c.fillStyle='#d9dde0';c.beginPath();c.arc(0,0,100,0,2*pi);c.fill();c.fillStyle='#17191b';c.beginPath();c.arc(0,0,89,0,2*pi);c.fill();c.fillStyle='#e4e8ea';
  c.beginPath();c.moveTo(-64,17);c.lineTo(17,17);c.lineTo(17,2);c.lineTo(66,26);c.lineTo(17,50);c.lineTo(17,35);c.lineTo(-58,35);c.closePath();c.fill();
  for(const [x,h] of [[-46,59],[-22,69],[2,77]]){c.beginPath();c.moveTo(x-17,11);c.quadraticCurveTo(x-12,12-h*.72,x+28,12-h);c.quadraticCurveTo(x+9,12-h*.45,x+3,11);c.closePath();c.fill()}
  c.fillStyle='#17191b';c.beginPath();c.arc(2,-31,4.5,0,2*pi);c.fill();
 },
 priekule(c){
  c.fillStyle='#cfd4d8';c.beginPath();c.arc(0,0,100,0,2*pi);c.fill();c.fillStyle='#1a1b1e';c.beginPath();c.arc(0,0,86,0,2*pi);c.fill();
  c.strokeStyle='#e4e8ea';c.lineWidth=14;c.beginPath();c.moveTo(-44,-22);c.lineTo(0,24);c.lineTo(44,-22);c.stroke();
 }
};
/**
 * A steering wheel. `spokes` is an outline in millimetres (x right, y up) for one half or the whole casting,
 * `pad` the outline of the airbag cover, both as lists of points that are rounded off.
 */
export function steeringWheel(parent,look,m,sheet,{name,at=[driver,.842,-.05],lean=-.23,radius=.184,thick=[.0162,.0190],rests=[],grip=m.leather,lower=null,spokes,cast=m.trim,castDepth=.016,pad,padDepth=.040,dome=1,padMat=m.leather,badge,badgeSize=.024,badgeRatio=1,badgeY=0,stitch=true,extra,horn=null,squash=1,threads=null}){
 const axis=new T.Group();parent.add(axis);axis.position.set(...at);axis.rotation.x=lean;
 const wheel=assembly(axis),{add}=wheel;wheel.group.name=name;
 const around=segments(84,40),ring=segments(20,8);
 const rim=(a,b,over=0)=>{
  // Thumb rests swell on the inner side of the rim.
  let swell=0;for(const [where,much,wide=.17] of rests){const d=Math.atan2(Math.sin(a-where),Math.cos(a-where));swell+=much*Math.exp(-((d/wide)**2))}
  const inner=(1-Math.cos(b))*.5,r=radius+(thick[0]+over)*Math.cos(b)-swell*inner;
  return [r*Math.cos(a),r*Math.sin(a)*squash,(thick[1]+over+swell*.12)*Math.sin(b)];
 };
 const skin=(mat,from,to,n)=>{
  const g=new T.PlaneGeometry(1,1,n,ring),p=g.attributes.position;
  for(let j=0;j<=ring;j++)for(let i=0;i<=n;i++)p.setXYZ(j*(n+1)+i,...rim(from+(to-from)*i/n,j*2*pi/ring));
  g.computeVertexNormals();
  // The first and the last ring of vertices are the same place, so they share a normal.
  const q=g.attributes.normal,a=new T.Vector3(),b=new T.Vector3();
  for(let i=0;i<=n;i++){a.fromBufferAttribute(q,i);b.fromBufferAttribute(q,ring*(n+1)+i);a.add(b).normalize();q.setXYZ(i,a.x,a.y,a.z);q.setXYZ(ring*(n+1)+i,a.x,a.y,a.z)}
  if(to-from>6.2)for(let j=0;j<=ring;j++){a.fromBufferAttribute(q,j*(n+1));b.fromBufferAttribute(q,j*(n+1)+n);a.add(b).normalize();q.setXYZ(j*(n+1),a.x,a.y,a.z);q.setXYZ(j*(n+1)+n,a.x,a.y,a.z)}
  add(g,mat);
 };
 if(lower){for(const [from,to,mat] of lower)skin(mat,from,to,Math.max(4,Math.round(around*(to-from)/(2*pi))))}
 else skin(grip,0,2*pi,around);
 if(stitch&&fineness>.6){
  // The seam runs round the inner side of the rim, with crossed threads.
  const count=segments(110),b0=pi*.86,b1=pi*1.02;
  for(let i=0;i<count;i++){const a=i*2*pi/count,d=.011;wheel.strip(threads?threads[i%3]:m.thread,[rim(a,b0,.0004),rim(a+d,b1,.0006)],[rim(a+.006,b0,.0004),rim(a+d+.006,b1,.0006)])}
  for(const s of [.62,-.62,pi-.62,pi+.62]){const list=Array.from({length:ring+1},(_,j)=>rim(s,j*2*pi/ring,.0002));wheel.strip(m.black,list,list.map(([x,y,z])=>[x-.006*y,y+.006*x,z]))}
 }
 const outline=list=>{const s=new T.Shape(),r=rounded([...list,list[0]],segments(4,2));r.slice(0,-1).forEach(([x,y],i)=>i?s.lineTo(x*.001,y*.001):s.moveTo(x*.001,y*.001));s.closePath();return s};
 if(spokes){
  const g=shaped(outline(spokes),castDepth,.005),p=g.attributes.position;
  // The arms sink from the hub to the rim.
  for(let i=0;i<p.count;i++){const r=Math.hypot(p.getX(i),p.getY(i));p.setZ(i,p.getZ(i)+.016*(1-smooth(r,.045,.165)))}
  g.computeVertexNormals();add(g,cast,[0,0,.004]);
 }
 // The cover of the airbag: an outline that rises to a soft dome.
 const list=rounded([...pad,pad[0]],segments(5,2)).slice(0,-1),steps=[[1,-.012],[1.0,.004],[.985,.0105],[.94,.0165],[.85,.0215],[.68,.0262],[.45,.0295],[.2,.0308],[0,.0312]];
 const cx=0,cy=list.reduce((s,p)=>s+p[1],0)/list.length,grid=new T.PlaneGeometry(1,1,list.length,steps.length-1),q=grid.attributes.position;
 steps.forEach(([k,z],j)=>{for(let i=0;i<=list.length;i++){const [x,y]=list[i%list.length];q.setXYZ(j*(list.length+1)+i,(cx+(x-cx)*k)*.001,(cy+(y-cy)*k)*.001,.012+(z*dome)*padDepth/.040)}});
 grid.computeVertexNormals();add(grid,padMat);
 const front=.012+.0312*dome*padDepth/.040;
 if(badge){
  const cell=sheet.cell(200,200*badgeRatio,1.2,c=>{c.translate(100,100*badgeRatio);badges[badge](c)});
  add(sheet.fit(new T.CircleGeometry(badgeSize,segments(36,16)).scale(1,badgeRatio,1),cell),sheet.clear,[0,badgeY,front+.0026]);
  if(badge!=='volvo')add(new T.TorusGeometry(badgeSize*.985,.0012,6,segments(40,18)).scale(1,badgeRatio,1),m.chrome,[0,badgeY,front+.0022]);
 }
 if(horn){const cell=sheet.cell(150,30,1.5,c=>{c.clearRect(0,0,150,30);text(c,'AIRBAG',75,16,24,'#6c6d70')});add(sheet.plane(.036,.0072,cell),sheet.clear,[0,horn,front-.0005+(horn<-.03?-.0015:0)],[.10,0,0])}
 extra?.(wheel,front);
 return {axis,wheel:wheel.finish()};
}
/** Keys on the spokes: a dark plate with printed legends. */
export function wheelKeys(wheel,m,sheet,at,rot,w,h,labels,glow=[1,.2,.1]){
 const p=onFace(at,rot);wheel.add(plate(w+.004,h+.004,.005,.008),m.black,p(0,0,-.0005),rot);
 const cell=sheet.cell(w*4000,h*4000,.9,c=>{
  const W=w*4000,H=h*4000,rows=labels.length;c.fillStyle='#060607';c.fillRect(0,0,W,H);
  labels.forEach((row,j)=>row.forEach((label,i)=>{const kw=W/row.length,kh=H/rows;c.fillStyle=gradient(c,j*kh,kh,'#3a3b3d','#232426','#151617');c.beginPath();c.roundRect(i*kw+2,j*kh+2,kw-4,kh-4,9);c.fill();text(c,label,(i+.5)*kw,(j+.52)*kh,Math.min(kh*.46,kw*.5),'#e6e7e6',kw-12)}));
 });
 wheel.add(sheet.plane(w,h,cell,glow),sheet.material,p(0,0,.0006),rot);
}

// --- the body of a dashboard ----------------------------------------------
/** Everything along the dash falls back a little towards the doors. */
const BOW=x=>-.10*Math.max(0,Math.abs(x)-.33)**2;
/**
 * The bent top, the band with the vents, a trim strip and the lower half with the glove box.
 * `top` is the section of the pad [z,y] from the glass to its lip. `gap` is where the centre stack stands.
 */
export function dashBody({dash,m,shell},{top,mat=m.charcoal,crown=.016,bow=BOW,lift=()=>0,hood=[.215,.265,.12],gap=[-.115,.115],end=.80,at=[-.272,.27,.70],
 band=[.868,.790],bandMat=m.black,strip=null,low=[.765,.56],lowMat=m.trim,cluster=[-.60,-.115],roll=.004,glove=true,airbag=null,sheet=null,lowRows=null}){
 const {box}=dash,front=(x,y)=>at[0]-at[1]*(y-at[2])+bow(x),drop=x=>crown*x*x-lift(x),n=segments(64,26);
 const list=rounded(top,segments(3,2)),lip=top.at(-1)[0],far=top[0][0];
 sweep(dash,mat,-end,end,n,x=>list.map(([z,y])=>{
  const k=smooth(z,mix(far,lip,.25),mix(far,lip,.93)),h=hood?1-smooth(Math.abs(x-driver),hood[0],hood[1]):0;
  // Towards the glass the pad follows the bend of the windscreen.
  return [x,y-crown*x*x+k*lift(x)-(1-k)*.012*x*x,z+k*bow(x)+(1-k)*.07*x*x-(hood?hood[2]*h*k:0)];
 }));
 box(m.black,[0,.60,-.66],[1.60,.40,.42],.02);
 // The slot of the demister under the glass.
 for(const s of [-1,1])for(let i=0;i<4;i++)box(m.black,[s*.36,top[1][1]-.001-drop(.36)+.0015,top[1][0]-.040+i*.0105+.07*.13],[.50,.003,.0052]);
 const line=(x,y,off=0)=>[x,y-drop(x),front(x,y)+off],[b1,b0]=band,[l1,l0]=low,sides=[[-end+.004,cluster[0]],[cluster[1],gap[0]],[gap[1],end-.004]].filter(([a,b])=>b-a>.012);
 for(const [a,b] of sides){
  const k=Math.max(3,Math.ceil((b-a)*segments(34,14)));
  sweep(dash,bandMat,a,b,k,x=>[line(x,b1+.006,-.050),line(x,b1,-.012),line(x,b1-.006,-.006),line(x,b0+.004,-.006),line(x,b0,-.012),line(x,b0-.004,-.030)]);
  if(strip){const [y,h,sm,out=.0035]=strip;
   sweep(dash,m.black,a,b,k,x=>[line(x,y+h/2+.003,-.012),line(x,y+h/2+.002,.0005),line(x,y-h/2-.002,.0005),line(x,y-h/2-.003,-.012)]);
   sweep(dash,sm,a,b,k,x=>rounded([line(x,y+h/2,.0005),line(x,y+h*.32,out),line(x,y-h*.32,out),line(x,y-h/2,.0005)],2));
  }
 }
 const rows=lowRows||[[l1,-.010],[l1-.006,.001],[l1-.030,.006],[l1-.075,.003],[l1-.10,-.012],[l1-.122,-.045],[l1-.150,-.11],[l0,-.20]];
 for(const [a,b] of [[-end+.004,gap[0]],[gap[1],end-.004]])sweep(dash,lowMat,a,b,segments(26,10),x=>rounded(rows.map(([y,o])=>line(x,y,o+roll)),segments(2,1)));
 if(glove){
  // The lid is a panel of its own with a shadow gap and a latch.
  const x0=gap[1]+.055,x1=end-.075,y1=l1-.030,y0=l0+.045,face=(x,y)=>line(x,y,mix(-.075,.0125,smooth(y,y0,y1-.05)));
  sweep(dash,m.black,x0-.004,x1+.004,8,x=>[y1+.004,y1-.05,y0+.03,y0-.004].map(y=>{const p=face(x,y);p[2]-=.0025;return p}));
  sweep(dash,lowMat,x0,x1,segments(12,6),x=>rounded([y1,y1-.006,y1-.05,y1-.09,y0+.02,y0].map((y,i)=>{const p=face(x,y);if(i===0||i===5)p[2]-=.008;return p}),2));
  const c=face((x0+x1)/2,y1-.030);box(m.black,[c[0],c[1],c[2]+.001],[.090,.026,.010],.004,[-.2,0,0]);box(m.trim,[c[0],c[1]+.003,c[2]+.006],[.074,.012,.008],.003,[-.25,0,0]);
 }
 if(airbag&&sheet){
  const [x,y,z,lean=-.26,colour='#5f6063']=airbag,cell=sheet.cell(220,40,1.3,c=>{c.clearRect(0,0,220,40);text(c,'AIRBAG',110,21,33,colour)});
  dash.add(sheet.plane(.052,.0095,cell),sheet.clear,[x,y,z],[lean,0,0]);
 }
 return {front,line,drop,bow};
}
/** The hood over the dials: an arch from the windscreen to a rolled lip. */
export function binnacle({dash,m},{x=driver,w=.243,y=.814,flat=4.6,list=[[.088,-.71],[.140,-.566],[.163,-.418],[.165,-.347],[.163,-.304],[.158,-.291],[.149,-.287],[.141,-.296],[.137,-.390]],mat=m.leather,sag=.02,floor=true,floorMat=m.black}={}){
 const section=rounded(list,segments(3,2)),n=segments(60,26);
 // Spread the columns evenly along the arch, the steep sides need as many as the top.
 const spread=t=>Math.sign(t)*(1-(1-Math.abs(t))**1.9);
 sweep(dash,mat,-1,1,n,u=>{const t=spread(u);return section.map(([h,z])=>[x+w*t,y+h*Math.max(0,1-Math.abs(t)**flat)**(1/2),z-sag*t*t])});
 if(floor)dash.box(floorMat,[x,y-.046,-.325],[w*2-.012,.075,.085],.014);
}
/** Keys that stand a little proud of a leaning panel. Each: [u,v,w,h,label or draw(c,W,H),size]. */
export function keys(dash,m,sheet,p,rot,list,glow=[1,.12,.06],{colours=['#3a3b3d','#242527','#161718'],ink='#e4e5e3',depth=.0045,r=.0016}={}){
 for(const [u,v,w,h,label,size=.5] of list){
  dash.add(plate(w,h,r,depth+.002,.0009),m.black,p(u,v,depth),rot);
  const W=w*4000,H=h*4000,cell=sheet.cell(W,H,.75,c=>{
   c.fillStyle=gradient(c,0,H,...colours);c.fillRect(0,0,W,H);
   if(typeof label==='function'){c.strokeStyle=c.fillStyle=ink;c.lineWidth=H*.055;c.lineJoin=c.lineCap='round';c.translate(W/2,H/2);const k=Math.min(W,H)/100;c.scale(k,k);c.lineWidth=6;label(c)}
   else if(label)text(c,label,W/2,H*.52,H*size,ink,W*.86);
  });
  dash.add(sheet.plane(w-.0016,h-.0016,cell,glow),sheet.material,p(u,v,depth+.0003),rot);
 }
}
/** Symbols on keys, drawn within about ±45. */
export const icons={
 hazard(c){c.strokeStyle='#ff3a2a';c.beginPath();c.moveTo(0,-34);c.lineTo(38,30);c.lineTo(-38,30);c.closePath();c.stroke();c.beginPath();c.moveTo(0,-12);c.lineTo(17,18);c.lineTo(-17,18);c.closePath();c.stroke()},
 rear(c){c.strokeRect(-32,-24,64,46);for(const x of [-14,0,14]){c.beginPath();c.moveTo(x,14);c.bezierCurveTo(x+9,4,x-9,-4,x,-14);c.stroke()}},
 front(c){c.beginPath();c.moveTo(-26,24);c.quadraticCurveTo(0,14,26,24);c.lineTo(36,-20);c.quadraticCurveTo(0,-34,-36,-20);c.closePath();c.stroke();for(const x of [-12,0,12]){c.beginPath();c.moveTo(x,10);c.bezierCurveTo(x+8,2,x-8,-6,x,-14);c.stroke()}},
 snow(c){for(let i=0;i<3;i++){const a=i*pi/3;c.beginPath();c.moveTo(-34*Math.cos(a),-34*Math.sin(a));c.lineTo(34*Math.cos(a),34*Math.sin(a));c.stroke()}},
 around(c){c.beginPath();c.moveTo(-34,18);c.lineTo(-28,-4);c.lineTo(-14,-20);c.lineTo(14,-20);c.lineTo(28,-4);c.lineTo(34,18);c.closePath();c.stroke();c.beginPath();c.arc(0,4,10,.6,5.4);c.stroke()},
 seat(c){c.beginPath();c.moveTo(-20,-34);c.lineTo(-10,14);c.lineTo(26,14);c.stroke();for(const x of [2,13,24]){c.beginPath();c.moveTo(x,6);c.lineTo(x+4,-18);c.stroke()}},
 fan(c){for(let i=0;i<4;i++){c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-20,-18,-6,-38,10,-32);c.bezierCurveTo(24,-26,4,-14,0,0);c.fill();c.rotate(pi/2)}},
 lamp(c){c.beginPath();c.arc(-4,0,20,-pi/2,pi/2);c.closePath();c.stroke();for(const y of [-14,0,14]){c.beginPath();c.moveTo(-12,y);c.lineTo(-38,y+5);c.stroke()}},
 lock(c){c.strokeRect(-20,-4,40,32);c.beginPath();c.arc(0,-6,14,pi,0);c.stroke()}
};
/** The round light switch by the driver's door with its symbols around. */
export function lightSwitch(dash,m,sheet,p,rot,glow,r=.031){
 const n=segments(34,14);dash.add(new T.CylinderGeometry(r,r*1.04,.012,n).rotateX(pi/2),m.black,p(0,0,0),rot);
 const cell=sheet.cell(100,100,1.6,c=>{c.fillStyle='#17181a';c.fillRect(0,0,100,100);c.translate(50,50);c.strokeStyle='#e4e5e3';c.lineWidth=2.2;
  [[-1.0,()=>{text(c,'0',0,0,13)}],[-.35,()=>{c.beginPath();c.arc(0,0,3.4,0,2*pi);c.stroke()}],[.35,()=>{c.scale(.17,.17);c.lineWidth=11;icons.lamp(c)}]].forEach(([a,d])=>{c.save();c.translate(37*Math.sin(a),-37*Math.cos(a));d();c.restore()})});
 dash.add(sheet.fit(new T.CircleGeometry(r*.97,n),cell,glow),sheet.material,p(0,0,.0064),rot);
 dash.add(new T.LatheGeometry([[.62,0],[.60,.75],[.54,.95],[0,1]].map(([a,b])=>new T.Vector2(a*r,b*.017)),n).rotateX(pi/2),m.trim,p(0,0,.006),rot);
 dash.box(m.edge,p(-r*.13,r*.36,.0233),[.0026,r*.40,.001],0,[rot[0],rot[1],.35,rot[3]||'XYZ']);
}
/** Turns the wheel as the player's own one when he has one: 900 degrees from end to end, as it is set up. */
export function followWheel(wheel,car){if(car.wheel!=null)wheel.rotation.z=-car.wheel*2.5*pi}
