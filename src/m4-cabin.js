import * as T from 'three';
import {assembly,glowing,paintedLabel} from './car.js';
import {navigation,amberAtNight,bmwSpill} from './bmw-instruments.js';
import {cabinFinish,cabinMaterials} from './cabin-finish.js';
import {followWheel} from './cabin-parts.js';
import {light} from './device.js';
import {cluster,connectMirrors,mirrorGlass,wholePicture,windscreen} from './e90-cabin.js';

// The driver's place of the M4. All panels, the wheel and the seats are those of the converted model;
// the dials, the screen and the front of the climate control are drawn here.
const AXIS=[-.371,.904,-.285],TILT=.36; // steering wheel: centre of the rim, 19 mm above the emblem, and lean

// Windscreen [y,z below, y,z above], waistline and roof rail [y, half width].
const shell={screen:[.960,-.875,1.330,-.19],belt:[.925,.79],rail:[1.30,.60],roof:1.38,post:.47,rear:1.24,dash:[.95,-.50],glow:bmwSpill,cluster:[-.369,.94,-.51]};

function text(c,s,x,y,size,color='#f2f4f6',width=1000){
 c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.font='bold '+size+'px Arial, sans-serif';c.fillText(s,x,y,width);
}
/** Radio and climate control, in millimetres from the upper left corner of the panel. */
function climate(c){
 c.scale(4,4);c.fillStyle='#0f1012';c.fillRect(0,0,256,96);
 const key=(x,y,w,h,t='',size=5.5)=>{
  c.fillStyle='#040405';c.beginPath();c.roundRect(x,y,w,h,1.5);c.fill();
  const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#4c4e52');g.addColorStop(.2,'#2b2c2f');g.addColorStop(1,'#17181a');
  c.fillStyle=g;c.beginPath();c.roundRect(x+.5,y+.4,w-1,h-1,1.2);c.fill();if(t)text(c,t,x+w/2,y+h/2+.3,size,'#e9edf0',w-2);
 };
 const knob=(x,y,r,t='')=>{
  c.fillStyle='#8d9195';c.beginPath();c.arc(x,y,r+1.1,0,7);c.fill();
  const g=c.createLinearGradient(0,y-r,0,y+r);g.addColorStop(0,'#5a5c60');g.addColorStop(.35,'#26272a');g.addColorStop(1,'#101113');
  c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill();if(t)text(c,t,x,y+.3,6);
 };
 knob(128,20,8.5);key(12,8,30,10,'AM/FM');key(12,21,30,10,'MEDIA');key(214,8,30,10,'◀ ▶');key(214,21,30,10,'IZV.');
 for(let i=0;i<8;i++)key(48+(i<4?i*17:i*17+24),13,15.5,13,String(i+1),7);
 c.fillStyle='#75797d';c.fillRect(8,37,240,1);
 knob(30,65,16,'21,5');knob(226,65,16,'21,5');
 c.fillStyle='#050608';c.fillRect(70,44,116,20);text(c,'AUTO',88,54.5,7.5,'#ffb060');text(c,'21,5°',128,54.5,9);for(let i=0;i<7;i++){c.fillStyle=i<4?'#f2f4f6':'#4a4d51';c.fillRect(152+i*4.6,58-i*1.3,3,2+i*1.3)}
 for(const [i,t] of ['A/C','MAX','▽','△','⟳','OFF'].entries())key(56+i*24.5,72,22,13,t,6);
}

/** The cover behind the inner mirror is as broad as half the mirror in the model. */
function slimStem(g){
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(Math.abs(x)<.06&&y>1.226&&z<-.198&&z>-.40)p.setX(i,x*(1-.45*T.MathUtils.smoothstep(y,1.226,1.262)))}
 return g;
}
/** The last ten centimetres of the bonnet belong to the cabin, which is hidden from the driver's seat. */
function bonnetEnd(g){
 const p=g.attributes.position,ix=g.index.array,keep=[];
 for(let i=0;i<ix.length;i+=3)if([0,1,2].every(k=>p.getZ(ix[i+k])<-.74&&p.getY(ix[i+k])<1.02))keep.push(ix[i],ix[i+1],ix[i+2]);
 g.setIndex(keep);return g;
}
/** The model keeps the leather on top of the steering wheel in one piece with the seats. `top` takes the triangles on the rim,
 * in the place of the wheel, otherwise what remains for the seats. */
function rimLeather(g,top){
 const p=g.attributes.position,ix=g.index.array,keep=[],at=new T.Vector3(),v=new T.Vector3(),axis=new T.Vector3(...AXIS);
 for(let i=0;i<ix.length;i+=3){
  at.set(0,0,0);for(let k=0;k<3;k++)at.add(v.fromBufferAttribute(p,ix[i+k]));
  at.divideScalar(3).sub(axis).applyAxisAngle(v.set(1,0,0),TILT);
  if((Math.hypot(at.x,at.y)<.21&&Math.abs(at.z)<.03)===top)keep.push(ix[i],ix[i+1],ix[i+2]);
 }
 g.setIndex(keep);return top?g.toNonIndexed():g;
}
// The model has no trim between the frame of the side window and the headliner: [x,y,z] of both edges, from the pillar back.
const RAIL=[[-.634,1.236,-.160],[-.622,1.264,-.100],[-.606,1.284,-.030],[-.592,1.306,.060],[-.583,1.325,.194],[-.576,1.335,.388],[-.572,1.336,.560],[-.572,1.332,.690],[-.590,1.313,.830],[-.598,1.294,.900]],
 ROOF=[[-.566,1.262,-.205],[-.546,1.296,-.150],[-.541,1.330,-.040],[-.532,1.350,.060],[-.522,1.367,.194],[-.514,1.379,.388],[-.511,1.379,.560],[-.512,1.371,.690],[-.519,1.358,.830],[-.524,1.350,.900]];
function rail(side){
 const [a,b]=[RAIL,ROOF].map(l=>new T.CatmullRomCurve3(l.map(([x,y,z])=>new T.Vector3(-side*x,y,z)))),n=36,m=6,g=new T.PlaneGeometry(1,1,m,n),p=g.attributes.position,at=new T.Vector3();
 for(let i=0;i<=n;i++){
  const u=a.getPoint(i/n),v=b.getPoint(i/n);u.x-=side*.006;u.y-=.006;
  // Rounded, a little up and out.
  for(let j=0;j<=m;j++){at.lerpVectors(u,v,j/m);const h=.010*Math.sin(Math.PI*j/m);p.setXYZ(i*(m+1)+j,at.x+side*h*.6,at.y+h*.8,at.z)}
 }
 g.computeVertexNormals();return g;
}

/** Takes the panels of the model by role from `inside`. */
export function m4Cabin(parent,{inside,paint,spec,emblem,medal}){
 const look=cabinFinish(shell),m=cabinMaterials(look,{charcoal:0x222325,leather:0x1f1f21,black:0x171819,trim:0x202123,pillar:0x3a3b3e,satin:0x9a9ea3}),dash=assembly(parent),{group,box,add}=dash;
 const mirror=mirrorGlass();dash.add(wholePicture(inside('lens').toNonIndexed()),mirror);
 const put=(role,mat,to=group)=>{const o=new T.Mesh(inside(role),mat);o.name='M4 '+role;to.add(o);return o};
 for(const [role,mat] of [['dash',m.charcoal],['panel',m.black],['console',m.black],['satin',m.satin],['inlay',m.satin],['door',m.leather],['leather',m.leather],['carpet',m.black],['frame',m.black],['housing',paint]])put(role,mat);
 rimLeather(group.getObjectByName('M4 leather').geometry,false);
 slimStem(put('lining',m.pillar).geometry);for(const side of [-1,1])add(rail(side),m.pillar);
 const end=new T.Mesh(bonnetEnd(inside('paint','cabin')),paint);end.name='M4 bonnet';group.add(end);
 const wheel=new T.Group();group.add(wheel);wheel.position.set(...AXIS);wheel.rotation.x=-TILT;wheel.name='M4 wheel';
 const turn=new T.Group();wheel.add(turn);
 for(const [role,mat] of [['steer',m.leather],['pad',m.black],['spoke',m.satin],['keys',m.black]])put(role,mat,turn).geometry.translate(...AXIS.map(v=>-v)).rotateX(TILT);
 const top=new T.Mesh(rimLeather(inside('leather'),true).translate(...AXIS.map(v=>-v)).rotateX(TILT),m.leather);top.name='M4 wheel top';turn.add(top);
 const badge=new T.Mesh(medal(.022,40),emblem);badge.position.set(0,-.013,.052);turn.add(badge);
 // The wide screen stands free on top of the dashboard. It and the middle panel are turned a little to the driver.
 const nav=navigation(),front=glowing(paintedLabel(1024,384,climate));
 box(m.black,[.016,1.001,-.5535],[.212,.084,.006],.003,[-.20,-.065,0,'YXZ']);
 add(new T.PlaneGeometry(.200,.074),nav.display,[.016,1.001,-.5498],[-.20,-.065,0,'YXZ']);
 add(new T.PlaneGeometry(.304,.117),front,[0,.818,-.4255],[-.29,-.088,0,'YXZ']);
 // The model's dashboard ends short of the glass.
 const across=[-.74,-.55,-.3,0,.3,.55,.74];
 dash.strip(m.charcoal,across.map(x=>[x,.966,-.56]),across.map(x=>[x,.900+.02*(x/.74)**2,-.935+.25*(x/.74)**2]));
 const dials=cluster(group,m,spec,{at:[-.369,.938,-.512],lean:.36,scale:1.06,red:7.2,step:30,tint:[.05,.10],glow:'#f3f5f7',whiteLCD:true,letter:'M',back:'#0a0b0d',name:'M4 dials'});
 dash.finish();group.name='M4';group.userData.cabin=true;
 const glasses=group.children.find(o=>o.material===mirror),screen=group.children.find(o=>o.material===nav.display);
 if(!light)group.add(windscreen(look,shell,m.charcoal.color,[.74,.56]));
 look.settle(group,o=>o===glasses);
 return {group,wheel:turn,needles:dials.needles,connectMirrors:texture=>connectMirrors(glasses,texture),monitor:{screen,toggle:nav.toggle},eye:new T.Vector3(-.371,1.125,.33),tilt:.12,
  instruments(dt,car,sky,radar){dials.update(car,sky.night);followWheel(turn,car);amberAtNight(front,sky.night);nav.update(dt,car,sky,radar)}};
}
