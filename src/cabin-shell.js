// What surrounds every dashboard: pillars, headliner, sun visors, door cards, seats, the mirrors inside
// and outside, wipers and the windscreen itself. The numbers of each car are measured from its body
// (glass, waistline, roof), so the driver looks out through the same windows that are seen from outside.
import * as T from 'three';
import {assembly,glowing,paintedLabel} from './car.js';
import {cabinFinish,cabinMaterials} from './cabin-finish.js';
import {fineness,mix,onFace,plate,rounded,segments,shaped,smooth,sweep,tube} from './cabin-parts.js';
import {light} from './device.js';

const pi=Math.PI,driver=-.355;
/**
 * Where the body leaves room, in metres of the car itself: windscreen [y,z below, y,z above], the waistline
 * and the roof rail [y, half width], the roof, and the offset [y,z] of the driver's place. The dashboards
 * are drawn round one driver's place and are moved to where this car has it. `lens` is the glass of a mirror
 * that belongs to the body and stays in view [x,y,z, width, height, turn], `pod` the place of one drawn here.
 */
const bodies={
 golf:{screen:[.992,-.99,1.338,-.34],belt:[.945,.775],rail:[1.335,.598],roof:1.437,at:[.035,-.225]},
 golf3:{screen:[.957,-.950,1.327,-.352],belt:[.905,.768],rail:[1.340,.585],roof:1.420,at:[.030,-.225]},
 bora:{screen:[.930,-.915,1.285,-.32],belt:[.875,.768],rail:[1.285,.580],roof:1.365,at:[-.010,-.195]},
 a4:{screen:[.990,-.997,1.331,-.36],belt:[.94,.815],rail:[1.36,.62],roof:1.415,at:[.030,-.235],lens:[.977,1.009,-.545,.166,.087,-.16]},
 s4:{screen:[.985,-.965,1.305,-.35],belt:[.93,.80],rail:[1.335,.602],roof:1.384,at:[.030,-.235],lens:[.970,.987,-.5445,.152,.076,.18]},
 audi80:{screen:[.955,-.975,1.280,-.365],belt:[.900,.78],rail:[1.315,.590],roof:1.396,at:[.005,-.245],lens:[.930,.944,-.5050,.172,.104,.18]},
 passat:{screen:[.965,-1.037,1.337,-.400],belt:[.935,.785],rail:[1.371,.610],roof:1.450,at:[.045,-.265]},
 b6:{screen:[1.009,-1.111,1.362,-.320],belt:[.955,.800],rail:[1.375,.605],roof:1.462,at:[.050,-.245]},
 fabia:{screen:[.96,-.945,1.35,-.32],belt:[.925,.768],rail:[1.368,.585],roof:1.443,at:[.045,-.225],lens:[.902,.973,-.501,.147,.078,.16]},
 superb:{screen:[1.045,-1.015,1.360,-.36],belt:[.975,.850],rail:[1.385,.650],roof:1.458,at:[.060,-.245],lens:[1.052,1.027,-.5545,.168,.082,.18]},
 tt:{screen:[.935,-.985,1.288,-.335],belt:[.925,.725],rail:[1.262,.592],roof:1.352,at:[.0,-.215]},
 e39:{screen:[.945,-.925,1.335,-.245],belt:[.935,.782],rail:[1.295,.612],roof:1.408,at:[.015,-.135],pod:[1.0,.967,-.430]},
 m5e60:{screen:[.955,-.985,1.370,-.300],belt:[.965,.800],rail:[1.355,.625],roof:1.445,at:[.045,-.200]},
 e36:{screen:[.944,-.791,1.303,-.149],belt:[.880,.735],rail:[1.290,.570],roof:1.374,at:[-.005,-.045]},
 bmw:{screen:[.900,-.815,1.268,-.125],belt:[.935,.725],rail:[1.265,.565],roof:1.352,at:[0,0]},
 e46t:{screen:[.938,-.955,1.300,-.215],belt:[.925,.768],rail:[1.310,.590],roof:1.390,at:[.030,-.190]},
 e91:{screen:[1.005,-.965,1.335,-.325],belt:[.935,.845],rail:[1.335,.645],roof:1.410,at:[.045,-.215],pod:[.939,1.002,-.427]},
 xc60:{screen:[1.180,-1.085,1.590,-.275],belt:[1.095,.892],rail:[1.515,.755],roof:1.655,at:[.225,-.235]},
 cls500:{screen:[.985,-1.150,1.360,-.170],belt:[1.020,.858],rail:[1.285,.735],roof:1.430,at:[.010,-.110]},
 g63:{screen:[1.345,-.79,1.84,-.467],belt:[1.27,.86],rail:[1.80,.76],roof:1.93,at:[.39,-.14],pod:[1.03,1.36,-.55]},
 t5:{screen:[1.285,-1.985,1.865,-1.205],belt:[1.235,.862],rail:[1.810,.755],roof:1.945,at:[.420,-1.115]},
 civic:{screen:[.885,-.94,1.27,-.15],belt:[.865,.76],rail:[1.27,.655],roof:1.35,at:[0,-.08]},
 zigulis:{screen:[.944,-.747,1.331,-.370],belt:[.915,.718],rail:[1.285,.612],roof:1.405,at:[.010,-.120]},
 twingo:{screen:[.948,-1.154,1.338,-.333],belt:[.893,.742],rail:[1.302,.576],roof:1.405,at:[.020,-.235]},
 getz:{screen:[.950,-1.040,1.420,-.385],belt:[.860,.760],rail:[1.405,.625],roof:1.488,at:[.055,-.265]}
};
bodies.e91d=bodies.e91;bodies.golf3t=bodies.golf3;
/** The header sits this much higher than in the body, so that more of the road is seen. */
const HEADER=.034;

/** Rear view until a camera shows the real one, for the viewer of single cars. */
function placeholder(){
 return paintedLabel(512,232,c=>{
  const g=c.createLinearGradient(0,0,0,232);
  for(const [y,color] of [[0,'#6d92ae'],[.45,'#dbe7ec'],[.53,'#8a9284'],[.56,'#5e6b4d'],[1,'#4b4f50']])g.addColorStop(y,color);
  c.fillStyle=g;c.fillRect(0,0,512,232);
 });
}
/** Glass of a mirror with the share of the picture it shows. */
function mirrorGlass(w,h,r,flip){
 const g=new T.ShapeGeometry(outline(w,h,r),segments(8,4)),{position:p,uv}=g.attributes;
 for(let i=0;i<p.count;i++){const u=p.getX(i)/w+.5;uv.setXY(i,flip?1-u:u,p.getY(i)/h+.5)}
 return g;
}
function outline(w,h,r){
 const s=new T.Shape(),x=w/2,y=h/2;
 s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.absarc(x-r,-y+r,r,-pi/2,0);s.lineTo(x,y-r);s.absarc(x-r,y-r,r,0,pi/2);s.lineTo(-x+r,y);s.absarc(-x+r,y-r,r,pi/2,pi);s.lineTo(-x,-y+r);s.absarc(-x+r,-y+r,r,pi,pi*1.5);
 return s;
}
/** A hollow-looking housing: a plate that swells backwards to a rounded back. */
function housing(w,h,r,depth,k=.62){
 const n=segments(40,20),s=outline(w,h,r).getSpacedPoints(n),rows=[[1,.004],[1.03,-.004],[1.02,-depth*.35],[.93,-depth*.72],[k,-depth*.96],[0,-depth]],g=new T.PlaneGeometry(1,1,n,rows.length-1),p=g.attributes.position;
 rows.forEach(([f,z],j)=>s.forEach((q,i)=>p.setXYZ(j*(n+1)+i,q.x*f,q.y*f,z)));
 g.computeVertexNormals();return g;
}

/**
 * Builds the shell in a new assembly. `style`: colours, `strip` material of the door trim, `sail` size of the
 * triangle at the mirror, `crank` window winders, `paint` the car's own paint for the mirrors, `bonnet` a
 * drawn bonnet for cars whose body is not seen from inside.
 */
export function*cabinShell(parent,kind,{tints={},cloth='cloth',strip=null,crank=false,paint=null,mirror='black',glow=[.02,.02,.02],dashTop=.915,dashFront=-.33,armrest=true,visors=true,seat='cloth',seatSide=null,wipers=true,bonnet=null,headroom=0,speaker=true}={}){
 const body=bodies[kind],[dy,dz]=body.at,[by,bz]=body.screen,ty=body.screen[2]+HEADER,tz=body.screen[3]+HEADER*(body.screen[3]-bz)/(body.screen[2]-by),shell={
  screen:[by-dy,bz-dz,ty-dy,tz-dz],belt:[body.belt[0]-dy,body.belt[1]],rail:[body.rail[0]-dy,body.rail[1]],roof:Math.max(body.roof-.035,ty+.030)-dy+headroom,
  post:.62,rear:1.1,dash:[dashTop,dashFront],glow};
 const look=cabinFinish(shell),m=cabinMaterials(look,tints),dash=assembly(parent),{group,add,box,rod}=dash;
 group.position.set(0,dy,dz);
 const [y0,z0,y1,z1]=shell.screen,[belt,wide]=shell.belt,[rail,narrow]=shell.rail,roof=shell.roof,lean=(wide-narrow)/(rail-belt);
 const flank=y=>wide-lean*(y-belt),glassZ=y=>mix(z0,z1,(y-y0)/(y1-y0)),apart=new Set(),lining=m.pillar;
 const covered=m[cloth]||m.cloth;
 yield;for(const s of [-1,1]){
  // --- A pillar: a rounded cover over the corner between the windscreen and the door glass.
  const steps=segments(14,8),along=new T.Vector3(s*(flank(y1)-flank(y0)),y1-y0,z1-z0).normalize();
  const inward=new T.Vector3(-s,0,0).addScaledVector(along,along.x*s).normalize(),back=new T.Vector3().crossVectors(along,inward).multiplyScalar(s).normalize();
  if(back.z<0)back.multiplyScalar(-1);
  const section=rounded([[.058,-.004],[.054,.012],[.034,.030],[.010,.044],[-.004,.066],[-.006,.088]],2);
  const row=([u,v],reach=1)=>Array.from({length:steps+1},(_,i)=>{
   const t=i/steps*reach,y=mix(y0-.055,y1+.03,t),k=1+.35*smooth(1-t,.72,1),bow=.012*Math.sin(t*pi);
   return [s*(flank(y)-.012)+inward.x*u*k+back.x*v*k+s*bow*.4,y+inward.y*u*k+back.y*v*k+bow,glassZ(y)+inward.z*u*k+back.z*v*k];
  });
  const rows=section.map(p=>row(p)),g=new T.PlaneGeometry(1,1,steps,rows.length-1),p=g.attributes.position;
  rows.forEach((r,j)=>r.forEach((q,i)=>p.setXYZ(j*(steps+1)+i,...q)));g.computeVertexNormals();add(g,lining);
  // Black print on the glass in front of it and the rubber seal of the door behind.
  dash.strip(m.gloss,row([.050,-.005]),row([.074,-.008]));
  dash.strip(m.rubber,row([.003,.078],1.16),row([-.008,.096],1.16));dash.strip(m.black,row([-.008,.096],1.16),row([-.026,.100],1.16));
  // The end of the dashboard meets the foot of the pillar and the door in a corner of its own.
  // It also covers what the body has there.
  sweep(dash,m.charcoal,z0-.04,z0+.47,segments(12,6),z=>{
   const k=smooth(z,z0+.02,z0+.47),top=mix(y0-.012,belt+.022,k),w=mix(.150,.070,k),end=smooth(z,z0+.38,z0+.47);
   return rounded([[wide+.012,top-.085],[wide+.012,top-.012],[wide+.002,top-.002],[wide-.05*w/.1,top+.002],[wide-w+.012,top-.002],[wide-w,top-.012],[wide-w-.004,top-.085]],2).map(([x,y])=>[s*x,y-.05*end**3,z]);
  });
  yield;
  // --- roof rail and the B pillar with the belt.
  const sideRail=[[s*(flank(y1)-.045),y1-.004,z1+.02],[s*(narrow-.030),rail+.004,z1+.24],[s*(narrow-.026),rail+.012,.35],[s*(narrow-.035),rail+.004,.95]];
  tube(dash,lining,sideRail,.030,12,10);tube(dash,m.rubber,sideRail.map(([x,y,z])=>[x+s*.020,y-.021,z]),.0105,8,10);
  const post=(y,dx)=>s*(flank(y)-dx);
  sweep(dash,lining,-1,1,6,t=>[1,.8,.6,.4,.2,0].map(k=>{const y=mix(belt-.02,rail+.02,k);return [post(y,.022+.026*(1-t*t)),y,shell.post+t*.062]}));
  sweep(dash,lining,-1,1,4,t=>[0,1].map(k=>[post(belt,.05+.02*(1-t*t)),mix(belt,.40,k),shell.post+t*.085]));
  dash.strip(m.black,[[post(rail-.13,.052),rail-.13,shell.post-.024],[post(belt-.45,.075),belt-.45,shell.post-.024]],[[post(rail-.13,.052),rail-.13,shell.post+.024],[post(belt-.45,.075),belt-.45,shell.post+.024]]);
  box(m.black,[post(rail-.13,.056),rail-.13,shell.post],[.018,.045,.062],.007,[0,0,s*.4]);
  // Behind it the rear side window ends at the C pillar.
  sweep(dash,lining,0,1,5,t=>[0,.5,1].map(k=>{const y=mix(belt-.02,rail+.02,k);return [post(y,.03+.02*t+.10*t*t),y,mix(1.02+.06*k,1.34-.22*k,t)]}));
  yield;
  // --- door card, from the front edge of the door to the B pillar.
  const front=z0+.10,end=shell.post-.045,n=segments(26,12),into=(z,a,b,c,d)=>smooth(z,a,b)*(1-smooth(z,c,d)),rest=z=>armrest?into(z,-.30,-.16,.44,.54):0;
  const X=d=>s*(wide-d);
  const card=(mat,list)=>sweep(dash,mat,front,end,n,z=>rounded(list(z),segments(2,1)).map(([d,y])=>[X(d),y,z]));
  // Waistline: a soft shoulder that starts at the seal of the glass.
  card(m.rubber,()=>[[.004,belt+.004],[.010,belt+.014],[.020,belt+.012]]);
  card(m.charcoal,()=>[[.016,belt+.006],[.030,belt+.013],[.052,belt+.009],[.068,belt-.006],[.074,belt-.030],[.071,belt-.062]]);
  card(m.black,()=>[[.071,belt-.062],[.064,belt-.066],[.064,belt-.070]]);
  if(strip)card(strip,()=>[[.066,belt-.071],[.0715,belt-.075],[.0715,belt-.096],[.066,belt-.100]]);
  const under=strip?.100:.070;
  card(covered,z=>[[.064,belt-under],[.070,belt-under-.010],[.069,belt-.150],[.066+.014*rest(z),belt-.196]]);
  yield;
  // The armrest grows out of the lower half.
  card(m.leather,z=>{const r=rest(z);return [[.066+.014*r,belt-.196],[.070+.075*r,belt-.200],[.074+.090*r,belt-.212],[.074+.090*r,belt-.236],[.070+.062*r,belt-.262]]});
  card(m.trim,z=>{const r=rest(z),pocket=into(z,front+.10,front+.24,.40,.52);return [[.070+.062*r,belt-.262],[.066+.012*r,belt-.300],[.066,belt-.36],[.068+.045*pocket,belt-.375],[.070+.055*pocket,belt-.52],[.05,.34]]});
  yield;
  // Handle in its recess, lock pin, switches or a winder.
  const hz=-.075,hy=belt-.118;
  add(plate(.128,.052,.022,.010),m.black,[X(.0665),hy,hz],[0,-s*pi/2,0]);
  tube(dash,m.satin,[[X(.074),hy-.004,hz+.050],[X(.088),hy+.004,hz+.032],[X(.093),hy+.005,hz-.010],[X(.088),hy+.003,hz-.044]],.0085,10,12);
  rod(m.black,[X(.040),belt+.004,end-.06],[X(.040),belt+.030,end-.06],.0055,segments(12,6));
  if(crank){
   const c=[X(.080),belt-.225,.02];rod(m.black,[X(.066),c[1],c[2]],[X(.092),c[1],c[2]],.021,segments(20,10));
   tube(dash,m.black,[[X(.094),c[1],c[2]],[X(.100),c[1]+.045,c[2]+.03],[X(.102),c[1]+.082,c[2]+.052]],.0085,8,6);rod(m.trim,[X(.100),c[1]+.084,c[2]+.053],[X(.140),c[1]+.084,c[2]+.053],.0115,segments(14,8));
  }else{
   const c=[X(.128),belt-.1965,.00];box(m.black,c,[.052,.010,.150],.004,[0,0,0]);
   for(let i=0;i<(s<0?4:1);i++)box(m.trim,[c[0]+(i%2?-.012:.012)*(s<0?1:0),c[1]+.0062,c[2]+(i<2?-.034:.018)],[.018,.0075,.034],.003);
  }
  yield;
  if(speaker){
   const c=[X(.071),.49,front+.24];add(new T.CylinderGeometry(.078,.084,.012,segments(40,18)).rotateZ(pi/2),m.black,c);
   for(let i=1;i<segments(6,3);i++)add(new T.TorusGeometry(.012*i+.004,.0014,5,segments(36,16)).rotateY(pi/2),m.trim,[c[0]-s*.0066,c[1],c[2]]);
  }
  yield;
  // The triangle where the mirror is fixed, with the small loudspeaker of the better cars.
  const r=[belt+.104,glassZ(belt+.104)+.080],a=[belt+.004,glassZ(belt)+.060],q=[belt+.004,r[1]+.060],sail=new T.Shape();
  sail.moveTo(a[1],a[0]);sail.lineTo(q[1]-.02,q[0]);sail.quadraticCurveTo(q[1]-.005,q[0]+.004,q[1]-.02,q[0]+.022);sail.lineTo(r[1]+.022,r[0]-.008);sail.quadraticCurveTo(r[1]+.006,r[0]+.004,r[1]-.012,r[0]-.012);sail.closePath();
  // The outline is drawn along the car and turned onto the flank.
  const tri=shaped(sail,.014,.003).rotateY(-pi/2);if(s<0)tri.rotateY(0);
  {const t=tri.attributes.position;for(let i=0;i<t.count;i++){const depth=t.getX(i),y=t.getY(i),z=t.getZ(i);t.setXYZ(i,s*(flank(y)-.018-Math.abs(depth)*.9),y,z)}tri.computeVertexNormals()}
  add(tri,m.black);
  if(speaker&&!crank)for(let i=1;i<4;i++)add(new T.TorusGeometry(.006*i,.0011,5,segments(26,12)).rotateY(pi/2),m.trim,[s*(flank(belt+.045)-.034),belt+.045,a[1]+.085]);
  if(crank)rod(m.black,[s*(flank(belt+.05)-.03),belt+.045,a[1]+.09],[s*(flank(belt+.05)-.062),belt+.050,a[1]+.105],.0075,segments(12,6));
  yield;
  // --- the mirror outside. The camera behind it gives a picture of 2.2 to 1.
  const own=body.lens,[w,h]=own?own.slice(3):[.206,.100],[mx,my,mz]=own||body.pod||[],turn=own?[0,-s*own[5],0,'YXZ']:[-.10,-s*.25,0,'YXZ'];
  const at=mx?[s*mx,my-dy,mz-dz]:[s*(wide+.235),belt+.052,glassZ(belt)+.295],on=onFace(at,turn),shellMat=paint||m[mirror];
  add(mirrorGlass(w,h,own?.012:.022,s>0),glass(),on(0,0,own?0:.0035),turn);
  if(!own){
  const pod=housing(w+.026,h+.030,.030,.085);add(pod,shellMat,on(0,0,-.004),turn);
  add(shaped(outline(w+.027,h+.031,.030),.008,.002),m.black,on(0,0,.002),turn);
  tube(dash,m.black,[[s*(flank(belt)+.004),belt+.010,at[2]-.055],[s*(wide+.055),belt+.012,at[2]-.052],[s*(Math.min(wide+.125,Math.abs(at[0])-.06)),belt+.026,at[2]-.040]],.021,12,8);
  }
  // Thin glass: the door window is there, only its reflection shows.
  if(!light){
   const pane=new T.PlaneGeometry(1,1,1,1),t=pane.attributes.position,corners=[[rail-.02,z1+.12],[rail,.56],[belt+.01,q[1]-.04],[belt+.01,.56]];
   corners.forEach(([y,z],i)=>t.setXYZ(i,s*(flank(y)-.004),y,z));pane.computeVertexNormals();add(pane,panes());
  }
  // --- wipers and the plastic cover below the windscreen.
 }
 // One material each for the mirrors and the windows; made on first use.
 function glass(){return glass.m??=glowing(placeholder())}
 function panes(){return panes.m??=look.glass()}
 yield;
 // Headliner: rises behind the header and rolls down to both rails.
 const rows=segments(9,6),crown=z=>mix(y1+.018,roof,smooth(z,z1-.02,z1+.30))-.03*smooth(z,.7,1.1);
 sweep(dash,m.headliner,-1,1,segments(22,12),t=>Array.from({length:rows+1},(_,i)=>{
  const z=mix(z1+.012,1.12,(i/rows)**1.4),edge=mix(y1+.004,rail+.012,smooth(z,z1,z1+.24)),half=mix(flank(y1)-.05,narrow-.032,smooth(z,z1,z1+.24));
  return [t*half,crown(z)-(crown(z)-edge)*Math.abs(t)**4.5-.010*t*t,z];
 }));
 sweep(dash,m.headliner,-1,1,segments(16,8),t=>rounded([[y1+.030,z1+.030],[y1+.018,z1+.012],[y1-.004,z1-.004],[y1-.012,z1+.006],[y1-.004,z1+.022]],2).map(([y,z])=>[t*(flank(y1)-.045),y-.012*t*t,z]));
 yield;
 // Dark print along the upper and lower edge of the windscreen, and the black foot behind the mirror.
 const onScreen=(y,off=0)=>[y+off*.8,glassZ(y)+off*.55];
 sweep(dash,m.gloss,-1,1,8,t=>[[y1-.020,-.004],[y1+.01,-.004]].map(([y,o])=>{const [Y,Z]=onScreen(y,o);return [t*(flank(y)-.04),Y-.010*t*t,Z]}));
 if(visors)for(const s of [-1,1]){
  const at=[s*.345,crown(z1+.13)-.018,z1+.115],rot=[-.20,0,0],on=onFace(at,rot);
  box(m.headliner,at,[.385,.017,.165],.0082,rot);
  dash.line(lining,[on(-.180,-.004,.074),on(.180,-.004,.074)],.0026,6);
  rod(lining,on(-.185,.001,-.074),on(.185,.001,-.074),.0052,segments(12,6));
  box(lining,on(s*-.183,.004,-.074),[.018,.020,.018],.005,rot);
  if(s>0){add(plate(.125,.070,.008,.004).rotateX(pi/2),lining,on(0,-.0085,.0),rot)}
 }
 yield;
 // Reading lights between the visors.
 {const at=[0,crown(z1+.145)-.013,z1+.145],rot=[-.16,0,0],on=onFace(at,rot);box(lining,at,[.170,.024,.105],.010,rot);
  for(const s of [-1,1]){add(plate(.052,.040,.008,.004).rotateX(pi/2),m.edge,on(s*.046,-.0135,.018),rot);box(m.black,on(s*.030,-.0135,-.030),[.022,.005,.013],.002,rot)}}
 yield;
 // The mirror hangs from its foot on the glass, in a tall car lower down, where the driver still sees all of it.
 {const y=Math.min(y1-.052,1.345),foot=[0,...onScreen(y,-.010)],at=[-.004,y-.044,foot[2]+.062],tilt=[.115,-.235,0],on=onFace(at,tilt);
  add(new T.CylinderGeometry(.021,.024,.010,segments(24,12)).rotateX(pi/2),m.black,foot,[-Math.atan2(z1-z0,y1-y0)*.9,0,0]);
  tube(dash,m.black,[foot,[0,foot[1]-.012,foot[2]+.026],on(0,.012,-.018)],.0105,10,6);
  add(housing(.246,.068,.026,.036,.7),m.black,on(0,0,-.002),tilt);
  add(shaped(outline(.247,.069,.026),.006,.002),m.black,on(0,0,.0025),tilt);
  add(mirrorGlass(.230,.053,.020,false),glass(),on(0,0,.0036),tilt);
  box(m.black,on(0,-.038,.0),[.030,.010,.016],.004,tilt);}
 yield;
 // Grab handles above the doors, on the passenger's side also in front.
 for(const [s,z] of [[1,.06],[1,.92],[-1,.92]]){
  const x=s*(narrow-.060),y=rail-.004;tube(dash,lining,[[x+s*.012,y+.018,z-.085],[x-s*.012,y-.006,z-.068],[x-s*.016,y-.012,z],[x-s*.012,y-.006,z+.068],[x+s*.012,y+.018,z+.085]],.0085,8,14);
 }
 // --- seats, carpet and the bulkhead.
 const side=m[seatSide||seat]||m.cloth,middle=m[seat]||m.cloth;
 function chair(x){
  const back=.20,at=(v,d)=>[.555+v*Math.cos(back)-d*Math.sin(back),.60+v*Math.sin(back)+d*Math.cos(back)];
  // Cushion: two bolsters along a flat middle, rolled down at the front.
  sweep(dash,middle,-1,1,segments(22,12),t=>rounded([[.44,.075],[.505,.082],[.548,.120],[.560,.20],[.548,.34],[.525,.50],[.520,.585]],2).map(([y,z])=>[x+t*.245,y+.052*smooth(Math.abs(t),.60,.88)-.13*smooth(Math.abs(t),.93,1.0),z+.018*t*t]));
  sweep(dash,middle,-1,1,segments(24,12),t=>rounded([[-.02,.0],[.10,-.012],[.24,-.030],[.40,-.020],[.52,.004],[.585,.028],[.600,.062],[.59,.10]],2).map(([v,d])=>{
   const w=mix(.235,.205,smooth(v,.25,.6)),b=.070*smooth(Math.abs(t),.58,.86)*(1-smooth(v,.38,.60))-.10*smooth(Math.abs(t),.92,1);const [y,z]=at(v,d-b);return [x+t*w,y,z]}));
  // Seams between the middle and the bolsters, and across.
  for(const k of [-.62,.62])tube(dash,m.thread,[-.0,.12,.24,.40,.52].map((v,i)=>{const [y,z]=at(v,[.0,-.013,-.0305,-.021,.003][i]-.006);return [x+k*mix(.235,.205,smooth(v,.25,.6)),y,z]}),.0022,5,14);
  for(const k of [-1,1])sweep(dash,side,0,1,3,t=>[[-.02,.02],[.5,.03]].map(([v,d])=>{const [y,z]=at(v,d+t*.13);return [x+k*(.228-.02*(v>.2)),y,z]}));
  // Headrest on two rods.
  const [hy,hz]=at(.70,.045);for(const k of [-1,1]){const p=at(.56,.05),q=at(.68,.05);rod(m.chrome,[x+k*.062,...p],[x+k*.062,...q],.0055,segments(10,6))}
  box(middle,[x,hy,hz],[.262,.165,.105],.044,[.12,0,0]);
 }
 yield;chair(-driver);yield;chair(driver);yield;
 box(side,[0,.62,1.10],[1.24,.34,.26],.07,[.1,0,0]);box(side,[0,.90,1.24],[1.20,.42,.14],.06,[.32,0,0]);
 for(const s of [-1,1])box(side,[s*.36,1.16,1.30],[.24,.13,.09],.04,[.2,0,0]);
 box(m.carpet,[0,.318,.15],[1.7,.02,2.2]);sweep(dash,m.carpet,-1,1,4,t=>rounded([[.33,-.40],[.36,-.56],[.52,-.70],[.70,-.74]],2).map(([y,z])=>[t*.78,y,z]));
 yield;
 // Rubber mats.
 for(const x of [driver,-driver]){box(m.rubber,[x,.333,-.10],[.44,.010,.58],.004);if(fineness>1)for(let i=0;i<8;i++)box(m.black,[x-.17+i*.0485,.340,-.10],[.012,.006,.50],.002)}

 yield;
 // --- outside the glass.
 const mirrorsAndWipers=assembly(group);
 if(wipers){
  const o=mirrorsAndWipers,out=(x,y,off)=>[x,y+off*.86,glassZ(y)-off*.5];
  sweep(o,m.black,-1,1,segments(20,10),t=>[[y0+.004,z0+.004],[y0-.012,z0-.022],[y0-.030,z0-.060],[y0-.050,z0-.135]].map(([y,z])=>[t*(flank(y0)-.02),y-.030*t*t,z+.060*t*t]));
  for(const [px,reach,tilt] of [[-.50,.56,.05],[.10,.50,.055]]){
   // The blade rests along the foot of the glass; the arm comes up from its spindle.
   const foot=[px,y0-.018,z0-.030],y=x=>y0+.020+(x-px)*tilt,mid=px+reach*.52;
   o.rod(m.black,[px,y0-.030,z0-.034],[px,y0-.004,z0-.036],.014,segments(14,8));
   tube(o,m.black,[foot,[px+.10,y(px+.06)+.012,glassZ(y(px+.06))-.030],out(mid-.10,y(mid-.10),.024),out(mid,y(mid),.015)],.0058,6,10);
   const blade=[0,.25,.5,.75,1].map(t=>out(px+.02+reach*t,y(px+.02+reach*t),.004));
   tube(o,m.rubber,blade,.0036,5,8);tube(o,m.black,blade.map(([x,yy,z],i)=>[x,yy+.007+.004*Math.sin(i/4*pi),z-.004]),.0040,6,8);
  }
 }
 yield;
 if(bonnet){
  const [w,length,drop,rise=.03]=bonnet;
  sweep(mirrorsAndWipers,paint||m.black,-1,1,segments(26,14),t=>Array.from({length:segments(9,6)+1},(_,i)=>{const k=i/segments(9,6);
   return [t*w*(1-.07*k*k),y0-.045+rise*Math.sin(k*pi*.55)*.4-drop*k*k-.050*t*t-.10*smooth(Math.abs(t),.86,1)+.012*smooth(Math.abs(t),.55,.75)*(1-smooth(Math.abs(t),.75,.92)),z0-.125+.060*t*t-length*k]}));
 }
 mirrorsAndWipers.finish();apart.add(mirrorsAndWipers.group);
 yield;
 // The windscreen, slightly bent.
 if(!light){
  const n=segments(14,8);
  const pane=new T.Mesh(new T.PlaneGeometry(1,1,n,6),look.windscreen(m.charcoal.color)),p=pane.geometry.attributes.position;
  for(let j=0;j<=6;j++)for(let i=0;i<=n;i++){const y=mix(y1+.012,y0-.012,j/6),t=i/n*2-1;p.setXYZ(j*(n+1)+i,t*(flank(y)-.02),y,glassZ(y)+.004)}
  pane.geometry.computeVertexNormals();pane.name='Vējstikls';pane.renderOrder=6;pane.raycast=()=>{};group.add(pane);
 }
 /** All mirrors sample the same rear camera, the left and the right one different parts of it. */
 function connectMirrors(texture){
  const lens=group.children.find(mesh=>mesh.material===glass.m);if(!lens)return;
  const {position,uv}=lens.geometry.attributes;
  for(let i=0;i<position.count;i++){
   const x=position.getX(i),left=x<0;
   if(Math.abs(x)<.2){uv.setX(i,.96-.92*uv.getX(i));continue}
   const u=left?uv.getX(i):1-uv.getX(i);
   uv.setX(i,(left?1:.56)-u*.56);
  }
  uv.needsUpdate=true;
  const mat=glass.m;mat.map?.dispose();mat.map=texture;mat.color.setRGB(.894,.941,1);
  // The picture already has the colours of the screen (see world.js), so they are not converted once more.
  mat.customProgramCacheKey=()=>'spogulis';
  mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>','')};
  mat.needsUpdate=true;
 }
 /** Call when everything is in: merges the parts and works out the daylight. */
 function*finish(){
  yield*dash.steps();
  for(const o of group.children)if(o.material===panes.m){o.renderOrder=5;o.raycast=()=>{}}
  const outside=o=>{for(let p=o;p;p=p.parent)if(apart.has(p))return true;return o.material===glass.m};
  yield;look.settle(group,outside);
  return group;
 }
 return {dash,m,look,shell,apart,finish,connectMirrors,flank,glassZ,crown,
  /** Eye of the driver in the car's own metres. */
  eye:(y=1.15,z=.526,x=driver)=>new T.Vector3(x,y+dy,z+dz)};
}
export {bodies};
