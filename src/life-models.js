// How the few cars and people of life.js look. The cars are the parked ones, with wheels that turn;
// a person is one mesh with a small skeleton, so walking costs one draw call.
import {atOnce} from './steps.js';
import * as T from 'three';
import {clamp,roadHeight} from './height.js';
import {COARSE,homeCar,parkedCar,trafficFinish} from './parked.js';
import {tankerSamples,tankerSteps} from './tanker.js';
import {contactShadow} from './car.js';
import {CAR_SEEN,WALK_SEEN,WALKERS,footing,prepare,drain} from './life.js';
import {wrap} from './town.js';
import {festive,winter} from './season.js';
import {sky} from './night.js';
import {level,ultra} from './device.js';

const HURRY=70; // metres: the tanker sets out at 110 or more, and one that is nearer is made at once
const TAU=Math.PI*2,NEAR=55,SHADOW=28; // metres: detailed wheels, and the reach of the sharp sun shadow
// --- cars ----------------------------------------------------------------------
const AXLES=[[-1.34,1.17],[-1.219,1.293],[-1.24,1.361]],HUB=.307,RISE=.7; // as in parked-body.js
const bodies=new Map();
/** The parked body in pieces: without its wheels, and one wheel for each side. */
function pieces(seed){
 const type=typeOf(seed);if(bodies.has(type))return bodies.get(type);
 const whole=parkedCar(seed,false).geometry,{position:p}=whole.attributes,index=whole.index.array,[rear,front]=AXLES[type];
 const spot=i=>{const y=p.getY(i)-HUB,z=p.getZ(i);for(const a of [rear,front])if(Math.abs(p.getX(i))>.62&&Math.hypot(y,z-a)<.327)return a===rear?Math.sign(p.getX(i)):2*Math.sign(p.getX(i));return 0};
 const at=Array.from({length:p.count},(_,i)=>spot(i)),part=(want,move)=>{
  const g=new T.BufferGeometry(),list=[],ids=new Map(),keep=[];
  for(let i=0;i<index.length;i+=3){
   const t=[index[i],index[i+1],index[i+2]],s=at[t[0]]&&at[t[0]]===at[t[1]]&&at[t[0]]===at[t[2]]?at[t[0]]:0;if(s!==want)continue;
   for(const v of t){if(!ids.has(v)){ids.set(v,keep.length);keep.push(v)}list.push(ids.get(v))}
  }
  for(const [name,a] of Object.entries(whole.attributes)){const n=new Float32Array(keep.length*3);keep.forEach((v,i)=>{for(let k=0;k<3;k++)n[i*3+k]=a.array[v*3+k]});g.setAttribute(name,new T.BufferAttribute(n,3))}
  g.setIndex(list);if(move)g.translate(...move);return g;
 };
 // The shader darkens what is low on a car. A turning wheel keeps one height for it, or the shade would turn too.
 const made={body:part(0),wheels:[-1,1].map(s=>part(s,[0,RISE-HUB,-rear])),far:parkedCar(seed,true).geometry,least:homeCar(type,2),axles:[front,rear]};
 bodies.set(type,made);return made;
}
const LOOKS=18,seedOf=look=>5+(look%LOOKS)*7,typeOf=seed=>(Math.floor(seed/4)+Math.floor(seed/29))%3;
// Keep at most one spare finish per colour. A second car of the same colour
// needs its own material only as long as both are in view.
const coats=new Map();
function finish(seed){
 const bulbs={value:new T.Vector4()},material=trafficFinish(seed,bulbs);
 if(winter)material.defines={...material.defines,NO_SNOW:1};
 return {material,bulbs};
}
const shade=(group,axles)=>atOnce(contactShadow(group,[-2.05,2.05],.84,{axles:[axles[0],axles[1]],track:.75}));
function makeCar(look,ground){
 const seed=seedOf(look),{body,wheels,far,least,axles}=pieces(seed),paint=coats.get(seed)??finish(seed),{material,bulbs}=paint,group=new T.Group(),lean=new T.Group();
 coats.delete(seed);
 const mesh=g=>{const m=new T.Mesh(g,material);m.receiveShadow=m.castShadow=m.userData.moves=true;return m};
 const shell=mesh(body),low=new T.Mesh(far,material);low.receiveShadow=true;low.userData.moves=true;lean.add(shell,low);group.add(lean);
 const turning=axles.flatMap((z,front)=>[-1,1].map((s,i)=>{
  const pivot=new T.Group(),hub=new T.Group(),w=mesh(wheels[i]);
  // Turns about the king pin, just inside the wheel.
  pivot.position.set(s*.66,HUB,z);w.position.set(-s*.66,-RISE,0);hub.add(w);pivot.add(hub);group.add(pivot);
  return {pivot,hub,steers:front===0};
 }));
 shade(group,axles);
 group.name='Garāmbraucējs';group.rotation.order='YXZ';
 let spin=0,pitch=0,roll=0,v=null,dir=0,steer=0;
 let blink=0,signal=0;
 return {group,release(){if(coats.has(seed))material.dispose();else coats.set(seed,paint)},update(dt,c,away){
  const turn=c.loose?2:c.signal||0,dim=Math.max(sky.night,sky.rain*.65);
  blink=turn===signal?(blink+dt)%.72:0;signal=turn;
  const on=blink<.36?1:0;
  bulbs.value.set(c.braking?1.9:.055+.38*dim,.52+1.9*dim,turn===-1||turn===2?on:0,turn>0?on:0);
  const f=Math.sin(c.dir),g=-Math.cos(c.dir),y=(a,b)=>ground(c.x+f*a-g*b,c.z+g*a+f*b);
  const a=y(1.27,0),b=y(-1.27,0),l=y(0,-.76),r=y(0,.76);
  group.position.set(c.x,(a+b)/2+.004,c.z);group.rotation.set(-Math.atan((a-b)/2.54),Math.PI-c.dir,Math.atan((l-r)/1.52));
  if(dt>0){
   if(v===null){v=c.speed;dir=c.dir}
   const k=1-Math.exp(-dt*5),push=(c.speed-v)/dt,side=c.speed*wrap(c.dir-dir)/dt;
   pitch+=(clamp(-push*.006,-.03,.035)-pitch)*k;roll+=(clamp(side*.011,-.05,.05)-roll)*k;steer+=(c.steer-steer)*k;v=c.speed;dir=c.dir;
   spin=(spin+c.speed*dt/HUB)%TAU;
  }
  lean.rotation.set(pitch,0,roll);
  const near=away<NEAR;shell.visible=near;low.visible=!near;low.geometry=away>Math.max(COARSE,NEAR+10)?least:far;
  shell.castShadow=away<SHADOW;
  for(const w of turning){w.pivot.visible=near;if(!near)continue;w.hub.rotation.x=spin;w.pivot.rotation.y=w.steers?-steer:0;w.hub.children[0].castShadow=away<SHADOW}
 }};
}

// --- people ------------------------------------------------------------------------
// Bones, facing +Z, a person of 1.74 m. Every one: [parent, x, y, z].
const BONES=[[-1,0,.93,0],[0,0,1.16,0],[1,0,1.47,.01],[0,.092,.91,0],[3,.092,.49,.005],[0,-.092,.91,0],[5,-.092,.49,.005],[1,.205,1.385,0],[7,.225,1.11,0],[1,-.205,1.385,0],[9,-.225,1.11,0],[4,.097,.075,-.012],[6,-.097,.075,-.012]];
const HIPS=0,CHEST=1,HEAD=2,LEG=[3,5],SHIN=[4,6],ARM=[7,9],FORE=[8,10],FOOT=[11,12],full=level==='full';
/** Rings between the rings, on a smooth curve. Every new one belongs to the bones of both its neighbours. */
function finer(rings,n){
 const out=[],at=i=>rings[clamp(i,0,rings.length-1)];
 for(let j=0;j<rings.length-1;j++)for(let k=0;k<n;k++){
  const t=k/n,[A,B,C,D]=[at(j-1),at(j),at(j+1),at(j+2)],r=[];
  if(!k){out.push(B);continue}
  for(let i=0;i<5;i++){const v=.5*(2*B[i]+(C[i]-A[i])*t+(2*A[i]-5*B[i]+4*C[i]-D[i])*t*t+(3*B[i]-A[i]-3*C[i]+D[i])*t*t*t);r.push(i>2?clamp(v,Math.min(B[i],C[i])*.97,Math.max(B[i],C[i])*1.03):v)}
  const w=new Map();for(const [q,m] of [[B,1-t],[C,t]]){const [a,b=a,share=0]=q.slice(5);w.set(a,(w.get(a)||0)+m*(1-share));w.set(b,(w.get(b)||0)+m*share)}
  const [first,second=[first[0],0],third=[first[0],0]]=[...w].sort((a,b)=>b[1]-a[1]),dark=(B[8]??1)*(1-t)+(C[8]??1)*t,whole=first[1]+second[1]+third[1];
  out.push([...r,first[0],second[0],second[1]/whole,dark,third[0],third[1]/whole]);
 }
 out.push(at(rings.length-1));return out;
}
/** Rings joined into a skin. Every ring: [x,y,z,rx,rz, bone, other bone, share of the other]. */
function sculptor(){
 const pos=[],rgb=[],bone=[],weight=[],index=[],tint=new T.Color();
 const s={
  /** `folds`: how far a cloth creases, most of all at the joints. Only seen on strong computers. */
  skin(rings,color,sides=9,closed=true,folds=0){
   const first=pos.length/3;tint.set(color);
   if(full&&rings.length>2&&sides>6)[rings,sides]=[finer(rings,ultra?3:2),Math.round(sides*(ultra?1.8:1.3))];
   for(const [x,y,z,rx,rz,a,b=a,share=0,dark=1,c=0,more=0] of rings)for(let i=0;i<sides;i++){
    const t=TAU*i/sides,joint=4*share*(1-share);let r=1,shade=dark;
    if(folds&&ultra){const n=Math.sin(3*t+y*31)+.8*Math.sin(5*t-y*53+1.7)+.6*Math.sin(2*t+y*97);r+=folds*(.35+1.5*joint)*n*.5;shade*=1+folds*(1.2+3*joint)*n}
    pos.push(x+rx*r*Math.sin(t),y,z+rz*r*Math.cos(t));rgb.push(tint.r*shade,tint.g*shade,tint.b*shade);bone.push(a,b,c,0);weight.push(1-share-more,share,more,0);
   }
   for(let j=1;j<rings.length;j++)for(let i=0;i<sides;i++){const a=first+(j-1)*sides+i,b=first+(j-1)*sides+(i+1)%sides,c=a+sides,d=b+sides;index.push(a,b,d,a,d,c)}
   if(closed)for(const [j,turn] of [[0,1],[rings.length-1,0]]){const c=pos.length/3,[x,y,z,,,a]=rings[j],o=first+j*sides;pos.push(x,y,z);rgb.push(tint.r,tint.g,tint.b);bone.push(a,a,0,0);weight.push(1,0,0,0);for(let i=0;i<sides;i++){const p=o+i,q=o+(i+1)%sides;index.push(...turn?[c,q,p]:[c,p,q])}}
   return s;
  },
  ball(x,y,z,rx,ry,rz,color,b,sides=9,from=-1,to=1,n=6){
   const rings=[];for(let i=0;i<=n;i++){const t=from+(to-from)*i/n,r=Math.sqrt(Math.max(.002,1-t*t));rings.push([x,y+ry*t,z,rx*r,rz*r,b])}
   return s.skin(rings,color,sides);
  },
  box(x,y,z,w,h,d,color,b){
   const g=new T.BoxGeometry(w,h,d),first=pos.length/3,p=g.attributes.position;tint.set(color);
   for(let i=0;i<p.count;i++){pos.push(x+p.getX(i),y+p.getY(i),z+p.getZ(i));rgb.push(tint.r,tint.g,tint.b);bone.push(b,b,0,0);weight.push(1,0,0,0)}
   for(const i of g.index.array)index.push(first+i);g.dispose();return s;
  },
  // A small oval on the curved front of a head. The outer ends of the brows
  // and lids recede towards the temples, including when seen in profile.
  feature(width,x,y,z,rx,ry,rise,color,arch=0){
   const first=pos.length/3;tint.set(color);
   for(let i=0;i<=10;i++){
    const t=i*TAU/10,u=i?Math.cos(t):0,a=x+rx*u;
    pos.push(a,y+ry*Math.sin(t)-arch*u*u,z-.092*(1-Math.sqrt(1-(a/width)**2))+(i?0:rise));
    rgb.push(tint.r,tint.g,tint.b);bone.push(HEAD,0,0,0);weight.push(1,0,0,0);
    if(i)index.push(first,first+i,first+1+i%10);
   }
  },
  /** Everything but the shading, which takes as long again. */
  raw(){
   const g=new T.BufferGeometry();g.setIndex(index);
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
   g.setAttribute('skinIndex',new T.Uint16BufferAttribute(bone,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4));
   g.boundingSphere=new T.Sphere(new T.Vector3(0,.9,0),1.5);return g;
  },
  done(){const g=s.raw();g.computeVertexNormals();return g}
 };
 return s;
}
const COATS=['#4a4f58','#6b4a3a','#39495a','#5b5f4c','#7a3b3a','#8a8478','#2f3338'],JACKETS=['#4a5866','#545c4e','#7e4a42','#2e3540','#6a6d70','#94835a','#4a5653'],TROUSERS=['#2b3444','#33353a','#4b4a45','#3a3f4c','#574d42'],SCARVES=['#a84a44','#51698a','#b59a62','#6f8a63'],HAIR=['#3b2a1e','#6a4a2c','#211c1a','#a58a5c','#8f8a84'],SKIN=['#d9ab8c','#cf9d7e','#e0b497'];
const dim=(color,k)=>new T.Color(color).multiplyScalar(k);
/** The spectators sometimes stand just behind a speaking actor. Keep the features
 * on the same mesh as the coat, even at the lighter settings. */
function spectatorHead(s,seed,face,mechanic=false){
 const hair=mechanic?'#231e1c':HAIR[Math.floor(seed/5)%HAIR.length],beard=mechanic||seed%4===2,shades=!mechanic&&seed%4===0,long=!mechanic&&seed%2===1;
 const width=.073+(seed%3)*.004,jaw=long?.054:beard?.067:.06,chin=beard?.42:1;
 const ring=(y,z,w,d,k=1)=>[0,y,z,w,d,HEAD,HEAD,0,k];
 const oval=(x,y,z,w,h,d,color,sides,from)=>s.ball(x,y,z,w,h,d,color,HEAD,sides,from,1,full?6:4);
 s.skin([ring(1.50,.042,.024,.036,.55*chin),ring(1.515,.025,jaw*.78,.066,.83*chin),
  ring(1.55,.015,jaw,.083,chin),ring(1.587,.011,width*.96,.09),ring(1.61,.009,width,.092),
  ring(1.624,.007,width,.09,.75),ring(1.644,.006,width,.097),ring(1.69,0,.071,.089,.9),
  ring(1.723,-.004,.047,.061,.76),ring(1.736,-.006,.018,.021,.7)],face,12);
 // Nose, lower lip and the crease of the mouth.
 s.skin([ring(1.578,.097,.01,.007,.5),ring(1.587,.104,.015,.014,.85),ring(1.598,.105,.011,.014),ring(1.64,.098,.007,.006)],face,6);
 const lip=long?'#ac5251':'#a35e52',brow=dim(hair,.58);
 const mouth=long?.024:.022,smile=seed%3===0?0:-.004;
 s.feature(jaw,0,1.549,.099,mouth,.006,.005,lip,smile);
 s.feature(jaw,0,1.55,.101,mouth,.002,.004,'#4e2d28',smile);
 if(beard)s.feature(jaw,0,1.563,.102,.027,.006,.005,hair,.008);
 for(const u of [-1,1]){
  oval(u*width,1.609,.001,.012,.026,.016,dim(face,.84),6);
  const x=u*.031;
  s.feature(width,x,1.646,.105,.021,long?.0035:.005,.003,brow,.006);
  if(shades){
   oval(x*1.1,1.621,.097,.03,.021,.01,'#222833',6);
   s.box(u*.066,1.63,.097,.022,.006,.007,'#262424',HEAD).box(u*.076,1.63,.046,.006,.007,.105,'#262424',HEAD);
  }else{
   s.feature(width,x,1.623,.1,.015,.006,.004,'#d7c6b7');
   s.feature(width,x,1.624,.104,.006,.006,.001,'#352c27');
   s.feature(width,x,1.629,.104,.016,.002,.002,brow,.004);
  }
 }
 if(shades)s.box(0,1.629,.103,.02,.006,.008,'#262424',HEAD);
 oval(0,1.649,-.019,width+.009,.098,.104,hair,10,-.51);
 if(long)s.skin([ring(1.46,-.064,.066,.032),ring(1.57,-.047,.091,.065),ring(1.67,-.026,.088,.087)],hair,9);
 if(mechanic){
  // The workshop's long beard and backwards cap, on the same skeleton as the other people in town.
  s.skin([ring(1.394,.085,.032,.027,.75),ring(1.416,.077,.066,.048),ring(1.468,.057,.086,.073),
   ring(1.518,.035,.082,.078),ring(1.546,.014,.078,.078)],hair,12);
  for(const u of [-1,1])oval(u*.061,1.545,.043,.019,.058,.044,hair,8,-1);
  s.ball(0,1.66,-.006,.095,.105,.117,'#17191e',HEAD,12,-.06,1);
  s.ball(0,1.655,-.15,.087,.007,.072,'#17191e',HEAD,12);
  s.box(-.018,1.661,.112,.016,.014,.003,'#71777c',HEAD);
 }else if(festive||seed%3===0){
  const cap=['#30343c','#7c3432','#56605a','#a7a296'][Math.floor(seed/5)%4];
  oval(0,1.66,-.003,.094,.108,.11,cap,10,0);
  s.skin([ring(1.655,-.003,.096,.112),ring(1.685,-.003,.095,.111)],dim(cap,.8),12,false);
 }else if(hair!==HAIR[4]){
  const part=seed%3===1?1:-1;
  oval(0,1.67,-.003,width+.011,.081,.099,hair,10,0);
  if(long||shades)oval(part*.024,1.692,.066,.049,.03,.033,hair,8);
  if(long)for(const u of [-1,1]){
   s.skin([[u*.081,seed%3===2?1.456:1.518,.005,.012,.024,HEAD],[u*.079,1.596,.021,.019,.049,HEAD],
    [u*.074,1.673,.025,.02,.043,HEAD],[u*.056,1.714,.015,.015,.035,HEAD]],hair,7);
  }
 }
}
/** `wear` dresses somebody who has a name: {top,legs,apron,hair,scarf}, everything a colour. */
export const personShape=look=>drain(dressing(look));
/** The same body a piece at a time. */
function*dressing({kind,seed,wear={},spectator=false}){
 const s=sculptor(),of=(list,n)=>list[Math.floor(seed/n)%list.length],granny=kind==='granny',long=granny||kind==='coat',top=wear.top||of(long?COATS:JACKETS,1),legs=wear.legs||(granny?'#4a4240':of(TROUSERS,7)),face=of(SKIN,11),shoe=of(['#1f1d1c','#3a2c22','#26282c','#d8d6d0'],17),puff=(festive?1.10:1)*(granny?1.09:1);
 for(const i of [0,1]){
  const x=i?-.092:.092,[L,S,A,F,T0]=[LEG[i],SHIN[i],ARM[i],FORE[i],FOOT[i]];
  s.skin([[x*.96,.95,0,.088,.098,HIPS,L,.5],[x,.80,.004,.083,.092,L],[x,.62,.006,.068,.074,L],[x,.53,.008,.060,.066,L,S,.25],[x,.45,.004,.057,.063,L,S,.8],[x,.34,-.006,.058,.066,S],[x,.18,-.004,.052,.056,S],[x,.09,0,.056,.060,S,S,0,.85]],legs,8,true,granny?0:.045);
  s.skin([[x*1.08,.012,.055,.043,.115,T0],[x*1.08,.045,.052,.049,.126,T0],[x*1.06,.085,.02,.048,.082,T0,S,.3],[x*1.04,.13,-.004,.050,.056,S,T0,.2]],shoe,8);
  // The sole, and the laces of whoever wears trainers.
  s.skin([[x*1.08,-.004,.056,.044,.119,T0],[x*1.08,.016,.056,.046,.124,T0]],shoe==='#d8d6d0'?'#b9b4a8':'#141313',10);
  if(full&&!granny)for(let k=0;k<4;k++)s.box(x*1.08,.075+k*.013,.105-k*.022,.044,.006,.010,shoe==='#d8d6d0'?'#8f8b84':'#4a4640',T0);
  const u=i?-1:1,p=puff*1.02;
  s.skin([[u*.140,1.436,-.002,.030,.044,CHEST],[u*.166,1.418,-.002,.047*p,.058*p,CHEST,A,.2],[u*.188,1.383,0,.056*p,.067*p,CHEST,A,.7],[u*.203,1.32,0,.056*p,.064*p,A],[u*.212,1.25,0,.052*p,.058*p,A],[u*.220,1.18,0,.050*p,.055*p,A],[u*.224,1.10,.002,.048*p,.053*p,A,F,.6],[u*.228,.98,.008,.043*p,.047*p,F],[u*.232,.875,.014,.041*p,.044*p,F,F,0,.9]],top,8,true,.05);
  const glove=festive?'#2c2a2c':face;
  s.ball(u*.234,.825,.022,.024,.060,.040,glove,F,7);
  if(full){s.skin([[u*.236,.80,.030,.017,.034,F],[u*.235,.765,.036,.015,.030,F],[u*.230,.738,.036,.011,.022,F]],glove,7);s.skin([[u*.226,.845,.052,.012,.013,F],[u*.219,.808,.071,.010,.011,F],[u*.216,.785,.074,.007,.008,F]],glove,7);s.skin([[u*.231,.862,.014,.044*p,.046*p,F],[u*.2315,.892,.013,.044*p,.047*p,F]],dim(top,.78),8,false)}
  yield;
 }
 // The trunk. A long coat ends below the knees of a granny, above those of the others.
 const w=puff,hem=granny?.40:.60;
 const trunk=[[0,.99,0,.172*w,.128*w,HIPS],[0,1.10,.004,.160*w,.122*w,HIPS,CHEST,.5],[0,1.24,.008,.176*w,.128*w,CHEST],[0,1.36,.004,.184*w,.122*w,CHEST],[0,1.415,0,.170*w,.104*w,CHEST],[0,1.455,-.002,.118,.084,CHEST],[0,1.482,-.004,.070,.068,CHEST]];
 if(long){
  s.skin([[0,.99,0,.172*w,.128*w,HIPS],...trunk.slice(1)],top,14,true,.022);
  // The skirt gives way to both legs.
  const from=[];for(let k=0;k<=5;k++){const y=.99-(.99-hem)*k/5;from.push([0,y,0,(.172+.045*k/5)*w,(.130+.075*k/5)*w,HIPS])}
  s.skin(from.reverse(),top,14,false,.03);
 }else s.skin([[0,.86,0,.176*w,.132*w,HIPS],[0,.90,0,.180*w,.136*w,HIPS],...trunk],top,14,true,.03);
 if(kind==='jacket'||kind==='bag')s.skin([[0,.855,0,.170*w,.126*w,HIPS],[0,.88,0,.178*w,.134*w,HIPS]],'#23262b',14,false);
 yield;
 if(full){
  // Where the front closes: a zip on a jacket, a flap with buttons on a coat. Then pockets and a collar.
  const front=y=>{for(let i=1;i<trunk.length;i++)if(y<=trunk[i][1]){const [a,b]=[trunk[i-1],trunk[i]],t=clamp((y-a[1])/(b[1]-a[1]),0,1);return a[2]+a[4]+(b[2]+b[4]-a[2]-a[4])*t}return .08},line=dim(top,.55);
  for(let y=long?hem+.05:.90;y<1.42;y+=.052){const low=y<.99,z=low&&long?(.130+.075*(.99-y)/(.99-hem))*w:low?.134*w:front(y);s.box(long?.022:0,y,z+.001,long?.010:.013,.053,.006,long?line:'#8b8d8e',low?HIPS:CHEST)}
  if(long)for(const y of [.80,.94,1.08,1.22,1.34])s.ball(-.018,y,(y<.99?(.130+.075*(.99-y)/(.99-hem))*w:front(y))+.004,.011,.011,.005,dim(top,.4),y<.99?HIPS:CHEST,8);
  for(const u of [-1,1])s.box(u*.098*w,long?.90:1.0,(long?.146:.114)*w,.075,long?.03:.012,.010,line,HIPS);
  s.skin([[0,1.448,-.004,.108,.090,CHEST],[0,1.476,-.008,.078,.076,CHEST],[0,1.503,-.016,.071,.072,CHEST]],dim(top,.88),12,false,.02);
 }
 s.skin([[0,1.44,0,.052,.054,CHEST],[0,1.53,.008,.049,.052,HEAD]],granny||festive?of(SCARVES,3):face,9);yield;
 if(spectator||kind==='mechanic'){spectatorHead(s,seed,face,kind==='mechanic');return s.done()}
 // The skull narrows to the jaw and the chin.
 if(full){
  s.skin([[0,1.497,.030,.026,.030,HEAD],[0,1.512,.028,.044,.055,HEAD],[0,1.545,.018,.060,.076,HEAD],[0,1.59,.012,.071,.088,HEAD],[0,1.64,.008,.077,.093,HEAD],[0,1.69,.002,.070,.085,HEAD],[0,1.725,-.004,.045,.056,HEAD],[0,1.737,-.006,.012,.016,HEAD]],face,12);
  const lip=dim(face,.72),lid=dim(face,.62);
  s.skin([[0,1.628,.093,.008,.008,HEAD],[0,1.606,.104,.010,.013,HEAD],[0,1.590,.106,.015,.012,HEAD],[0,1.580,.098,.010,.008,HEAD]],face,8);
  s.box(0,1.553,.0905,.038,.0075,.008,lip,HEAD).box(0,1.541,.089,.028,.005,.008,dim(face,.9),HEAD);
  for(const u of [-1,1]){s.ball(u*.030,1.628,.082,.0125,.0075,.010,'#e9e4dc',HEAD,8).ball(u*.030,1.628,.0895,.006,.0065,.004,'#2b3138',HEAD,7).box(u*.030,1.6365,.0885,.027,.004,.009,lid,HEAD).box(u*.031,1.6495,.088,.032,.0055,.010,granny?'#9a938a':of(HAIR,13),HEAD);s.ball(u*.077,1.612,-.004,.009,.027,.017,face,HEAD,7)}
 }else s.ball(0,1.615,.012,.078,.118,.094,face,HEAD,11).ball(0,1.603,.108,.012,.018,.014,face,HEAD,6);
 if(granny){s.ball(0,1.632,-.018,.098,.126,.104,of(SCARVES,3),HEAD,11,-.75,1);s.ball(0,1.515,-.085,.045,.07,.035,of(SCARVES,3),HEAD,7)}
 else if(wear.hair){s.ball(0,1.648,-.018,.094,.112,.106,wear.hair,HEAD,11,-.35,1);s.ball(0,1.60,-.045,.088,.075,.085,wear.hair,HEAD,9);s.ball(0,1.745,-.05,.050,.045,.050,wear.hair,HEAD,8)}
 else if(festive||seed%3===0){const cap=of(['#30343c','#7c3432','#56605a','#a7a296'],5);s.ball(0,1.660,-.004,.090,.098,.106,cap,HEAD,11,-.06,1);if(full)s.skin([[0,1.652,-.004,.0925,.1085,HEAD],[0,1.686,-.005,.0915,.1065,HEAD]],dim(cap,.82),12,false);s.ball(0,1.60,-.026,.080,.088,.082,of(HAIR,13),HEAD,9)}
 else{s.ball(0,1.648,-.020,.088,.106,.100,of(HAIR,13),HEAD,11,-.25,1);if(seed%2)s.skin([[0,1.47,-.070,.050,.022,HEAD,CHEST,.4],[0,1.53,-.060,.074,.040,HEAD],[0,1.62,-.045,.086,.066,HEAD],[0,1.69,-.030,.070,.070,HEAD]],of(HAIR,13),9)}
 if(kind==='bag'||granny){
  const bag=granny?'#6b5a44':of(['#d6d2c6','#5b7a5a','#3c4148','#b4553f'],19);
  if(full){s.skin([[-.238,.462,.02,.052,.128,FORE[1]],[-.238,.475,.02,.060,.150,FORE[1]],[-.238,.60,.02,.055,.158,FORE[1]],[-.238,.72,.02,.026,.142,FORE[1]]],bag,10,true,.10);for(const u of [-.02,.02])for(const z of [-.05,.09])s.box(-.237+u*.6,.755,z,.006,.10,.014,dim(bag,.75),FORE[1])}
  else s.box(-.238,.60,.02,.10,.27,.30,bag,FORE[1]).box(-.236,.77,.02,.012,.10,.10,'#3a3630',FORE[1]);
 }
 if(wear.apron){s.skin([[0,.62,.105*w,.150,.045,HIPS],[0,.80,.095*w,.150,.050,HIPS],[0,.99,.066*w,.155,.090*w,HIPS],[0,1.12,.066*w,.150,.092*w,HIPS,CHEST,.6],[0,1.24,.070*w,.140,.092*w,CHEST],[0,1.35,.066*w,.115,.086*w,CHEST]],wear.apron,12);s.ball(0,1.0,-.128*w,.055,.04,.02,wear.apron,HIPS,7)}
 yield;const g=s.raw();yield;g.computeVertexNormals();
 return g;
}
const DOG=[[-1,0,.36,0],[0,0,.47,.24],[0,.07,.34,.18],[0,-.07,.34,.18],[0,.07,.34,-.2],[0,-.07,.34,-.2],[0,0,.43,-.27]];
export function dogShape(seed){
 const s=sculptor(),coat=['#7a5636','#2c2724','#b08a58','#8a8580'][seed%4],pale=['#c8a57a','#5a4a3c','#e0d2b4','#d8d4cc'][seed%4];
 // The body lies along z: a tube of rings turned on its side.
 const along=(rings,color,sides=9)=>{const g=sculptor();g.skin(rings.map(([z,y,r,h,b,o,k])=>[0,z,-y,r,h,b,o,k]),color,sides);return g.done()};
 const parts=[along([[-.30,.40,.05,.05,0],[-.25,.39,.085,.09,0],[-.08,.375,.092,.095,0],[.10,.365,.10,.12,0],[.22,.385,.085,.105,0],[.29,.42,.05,.07,0]],coat)];
 parts[0].rotateX(Math.PI/2);
 s.ball(0,.555,.36,.062,.068,.075,coat,1,9);s.ball(0,.53,.445,.032,.032,.062,pale,1,8);s.ball(0,.538,.505,.013,.012,.012,'#161414',1,6);
 s.skin([[0,.40,.20,.062,.066,0,1,.3],[0,.47,.26,.055,.060,1],[0,.54,.33,.050,.050,1]],coat,8);
 for(const x of [-.045,.045])s.ball(x,.612,.335,.016,.042,.024,coat,1,6);
 [[.062,.17],[-.062,.17],[.062,-.2],[-.062,-.2]].forEach(([x,z],i)=>s.skin([[x,.36,z,.036,.052,0,2+i,.6],[x,.24,z,.026,.032,2+i],[x,.10,z,.019,.021,2+i],[x,.03,z+.012,.023,.033,2+i],[x,.0,z+.014,.023,.034,2+i]],i<2?coat:coat,7));
 s.skin([[0,.42,-.27,.02,.02,6],[0,.49,-.34,.018,.018,6],[0,.585,-.375,.010,.010,6]],coat,6);
 return join([parts[0],s.done()]);
}
function join(list){
 const g=new T.BufferGeometry(),index=[];let base=0;
 for(const p of list){for(const i of p.index.array)index.push(base+i);base+=p.attributes.position.count}
 for(const [n,k,A] of [['position',3,Float32Array],['normal',3,Float32Array],['color',3,Float32Array],['skinIndex',4,Uint16Array],['skinWeight',4,Float32Array]]){
  const a=new A(base*k);let o=0;for(const p of list){a.set(p.attributes[n].array,o);o+=p.attributes[n].array.length}g.setAttribute(n,new T.BufferAttribute(a,k))}
 g.setIndex(index);g.boundingSphere=new T.Sphere(new T.Vector3(0,.3,0),.9);for(const p of list)p.dispose();return g;
}
function figure(rig,shape,solid){
 const bones=rig.map(([p,x,y,z])=>{const b=new T.Bone(),o=p<0?[0,0,0,0]:rig[p];b.position.set(x-o[1],y-o[2],z-o[3]);return b});
 rig.forEach(([p],i)=>{if(p>=0)bones[p].add(bones[i])});
 const mesh=new T.SkinnedMesh(shape,solid);mesh.add(bones[0]);mesh.updateMatrixWorld(true);mesh.bind(new T.Skeleton(bones));
 mesh.receiveShadow=true;mesh.userData.moves=true;mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.9,0),1.6);mesh.rotation.order='YXZ';mesh.visible=false;
 return {mesh,bones,id:'',phase:0,far:0,home:bones.map(b=>b.position.clone())};
}

/** Somebody who stands and waits with both arms free. pose() turns the joints: `hold` 0..1 carries something before the chest, `wave` 0..1. */
export function bystander(look){
 const cloth=new T.MeshLambertMaterial({vertexColors:true});cloth.defines={NO_SNOW:1};
 const f=figure(BONES,personShape(look),cloth),b=f.bones;
 f.mesh.scale.setScalar(look.tall||1);f.mesh.castShadow=true;f.mesh.visible=true;
 return {mesh:f.mesh,pose(t,hold,wave){
  const breath=Math.sin(t*1.7);
  for(const i of [0,1]){
   const k=i?-1:1,up=i?0:wave*(1-hold);
   const elbow=look.kind==='mechanic'?.98*up:0;
   b[ARM[i]].rotation.set(.03-.38*hold,0,k*(.07-.05*hold)+up*2.45-elbow);
   b[FORE[i]].rotation.set(-.2-1.0*hold,0,elbow+(up?.35*Math.sin(t*7)*up:0)-k*.18*hold);
  }
  b[1].rotation.set(.02+.012*breath,.05*Math.sin(t*.6),0);b[2].rotation.set(.12*hold-.02,.10*Math.sin(t*.8),.03*Math.sin(t*.5));
  b[0].rotation.z=.02*Math.sin(t*.45);
 }};
}

/** `fit(group)` as prepare() for peers(): it gets the shaders and pictures of a new model ready and returns a function that tells whether they are there. */
export function passersBy(scene,fit=()=>()=>true){
 prepare();
 // The three kinds of cars and the shade under them, so that the first one does not stop the picture.
 for(let look=0;look<LOOKS;look++){const {axles}=pieces(seedOf(look)),spare=new T.Group();shade(spare,axles);spare.children[0].geometry.dispose()}
 const ground=roadHeight(),cars=new Map(),cloth=new T.MeshLambertMaterial({vertexColors:true,defines:{NO_SNOW:1}});
 // Made with the town, so that nothing stops when the first one appears.
 const people=Array.from({length:WALKERS},(_,i)=>figure(BONES,personShape({kind:i?'jacket':'coat',seed:i}),cloth)),dog=figure(DOG,dogShape(0),cloth);
 const lead=new T.Mesh(new T.CylinderGeometry(.006,.006,1,4),new T.MeshLambertMaterial({color:0x2a2420,defines:{NO_SNOW:1}}));lead.visible=false;lead.userData.moves=true;
 for(const f of [...people,dog])scene.add(f.mesh);scene.add(lead);
 for(let look=0;look<LOOKS;look++)pieces(seedOf(look));
 const first=seedOf(0),paint=finish(first),sample=new T.Mesh(pieces(first).far,paint.material);
 sample.visible=false;scene.add(sample,...tankerSamples());coats.set(first,paint);
 const hand=new T.Vector3(),collar=new T.Vector3(),up=new T.Vector3(0,1,0),beside={x:0,z:0,ax:.55,az:.25,look:0,ready:false};
 /** Arms, legs and the slight rise of every step, from the metres walked. */
 function walk(f,o,dt){
  const moved=clamp(o.far-f.far,0,.5),pace=o.pace,stoop=o.look.kind==='granny',{bones:b}=f;f.far=o.far;
  const swing=pace<.02?0:clamp(.17+.17*pace,.2,.62)*(stoop?.8:1),tall=o.look.tall;
  if(swing)f.phase=(f.phase+moved/(3.5*tall*Math.sin(swing))*TAU)%TAU;
  f.swing=(f.swing??swing)+(swing-(f.swing??swing))*(dt?1-Math.exp(-dt*7):1);
  const s=f.swing,sin=Math.sin(f.phase),cos=Math.cos(f.phase);
  for(let i=0;i<2;i++){
   const k=i?-1:1,fore=sin*k,lift=Math.max(0,cos*k);
   b[LEG[i]].rotation.z=0;
   b[LEG[i]].rotation.x=-s*fore-.06*lift*s;
   b[SHIN[i]].rotation.x=.05+s*(1.55*lift**1.4+.28*Math.max(0,-fore));
   // The heel comes down first, then the foot lies flat, and the toes push off last.
   b[FOOT[i]].rotation.x=clamp(s*(.95*Math.max(0,-fore)**3-.6*Math.max(0,fore)**3)-b[LEG[i]].rotation.x-b[SHIN[i]].rotation.x,-.5,.75);
   const carries=i&&(stoop||o.look.kind==='bag'),leads=i===0&&o.look.dog;
   b[ARM[i]].rotation.x=leads?-.25:s*fore*(carries?.3:.85)+.03;b[ARM[i]].rotation.z=k*(carries?.05:.07);
   b[FORE[i]].rotation.x=leads?-.75:carries?-.06:-.22-.35*s*Math.max(0,-fore);
  }
  // Both feet stay on the ground: the hips sink as far as the legs open.
  b[0].position.y=f.home[0].y-.84*(1-Math.cos(s*sin))-.005;
  // The weight goes over the leg that stands.
  b[0].position.x=-.022*s*cos*2;
  // Shift weight at a stop, breathe, and let the shoulders follow a glance.
  f.time+=dt;
  f.gaze+=((o.lookAt||0)-f.gaze)*(1-Math.exp(-dt*6));
  const idle=Math.max(0,1-pace),shift=idle*Math.sin(f.time*1.22),breath=Math.sin(1.7*f.time);
  b[0].position.x+=.018*shift;
  b[0].rotation.set(stoop?.08:0,.10*s*sin,-.07*s*cos+.018*shift);
  b[1].rotation.set((stoop?.20:.02)+.05*Math.max(0,pace-1.5)+.011*breath,-.22*s*sin+.23*f.gaze,.06*s*cos);
  b[2].rotation.set((stoop?-.18:-.02)+.012*breath,.12*s*sin+.77*f.gaze+.18*idle*Math.sin(.93*f.time),.03*shift);
  if(o.dash||o.landed!=null)dive(b,o);
 }
 // Pitch about the hips. Lift the heels in flight and keep the face down as the legs settle.
 function dive(b,o){
  const flight=o.dash?1-o.dash.left/o.dash.distance:1,t=o.landed||0;
  const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
  const rise=smooth((t-.72)/.53),flat=smooth(flight)*(1-rise);
  const kick=smooth(flight/.72)*(1-smooth((t-.36)/.38));
  const pitch=flat*Math.PI/2+.24*kick;
  const hips=b[HIPS];
  hips.rotation.set(pitch,0,0);
  hips.position.x=0;
  hips.position.y=.14+.79*Math.cos(flat*Math.PI/2)+.16*kick+1.65*flight*(1-flight);
  b[CHEST].rotation.set(0,0,0);
  b[HEAD].rotation.set(-.12*kick,0,0);
  for(let i=0;i<2;i++){
   const k=i?-1:1;
   b[LEG[i]].rotation.set(kick*(.76+k*.13),0,k*.22*flat);
   b[SHIN[i]].rotation.x=.1+kick*(.78-k*.17);
   b[FOOT[i]].rotation.x=.38*flat;
   b[ARM[i]].rotation.set(-1.6*flat,0,k*1.39*flat);
   b[FORE[i]].rotation.x=-.65*flat;
  }
 }
 function leash(o,owner,dt){
  const f=Math.sin(o.dir),g=-Math.cos(o.dir),m=dog.mesh;
  if((beside.look-=dt)<=0){beside.look=.4;[beside.ax,beside.az]=[[-.55,.3],[.55,.3],[.12,-.95]].find(([r,a])=>footing(o.x+f*a-g*r,o.z+g*a+f*r,.15))||[.1,-.95]}
  const X=o.x+f*beside.az-g*beside.ax,Z=o.z+g*beside.az+f*beside.ax;
  if(!beside.ready||Math.hypot(X-beside.x,Z-beside.z)>3){beside.x=X;beside.z=Z;beside.dir=o.dir;beside.ready=true}
  const k=1-Math.exp(-dt*3),dx=(X-beside.x)*k,dz=(Z-beside.z)*k,step=Math.hypot(dx,dz);
  beside.x+=dx;beside.z+=dz;if(step>.002)beside.dir=wrap(beside.dir+clamp(wrap(Math.atan2(dx,-dz)-beside.dir),-4*dt,4*dt));
  m.position.set(beside.x,ground(beside.x,beside.z)+(Math.abs(beside.ax)<.2?o.up:o.up*.8),beside.z);m.rotation.y=Math.PI-beside.dir;
  dog.phase=(dog.phase+step*TAU/.52)%TAU;const s=step>.0005&&dt?.42:.0;dog.swing=(dog.swing||0)+(s-(dog.swing||0))*(1-Math.exp(-dt*8));
  [0,Math.PI,Math.PI,0].forEach((a,i)=>dog.bones[2+i].rotation.x=dog.swing*Math.sin(dog.phase+a));
  dog.bones[1].rotation.x=.05*Math.sin(dog.phase*2)*dog.swing;dog.bones[6].rotation.z=.35*Math.sin(dog.far+=dt*9);
  owner.mesh.updateMatrixWorld(true);m.updateMatrixWorld(true);
  hand.set(0,-.29,.02).applyMatrix4(owner.bones[FORE[0]].matrixWorld);collar.set(0,.03,.02).applyMatrix4(dog.bones[1].matrixWorld);
  lead.position.copy(hand).add(collar).multiplyScalar(.5);collar.sub(hand);lead.scale.set(1,collar.length(),1);lead.quaternion.setFromUnitVectors(up,collar.normalize());
 }
 function wear(f,shape){f.mesh.geometry.dispose();f.mesh.geometry=shape;f.work=null}
 let lorry=null; // the tanker on its way: {work,made,ready}
 /** It sets out of sight and far away, so it is made on the way, a piece in a frame. When he is as near as that, or in a still picture, there is no time for it. */
 function delivery(now){
  lorry??={work:tankerSteps(ground,sky),made:null,ready:null};
  if(!lorry.made){
   const step=now?{done:true,value:atOnce(lorry.work)}:lorry.work.next();if(!step.done)return null;
   lorry.made=step.value;lorry.ready=fit(step.value.group);
  }
  if(!now&&!lorry.ready())return null;
  const {made}=lorry;lorry=null;return made;
 }
 /** `life` is null while there is nobody. */
 function update(dt,life,eye){
  const list=life?.cars||[];
  for(const [id,c] of cars)if(!list.some(o=>o.id===id)){scene.remove(c.group);c.shade.geometry.dispose();c.shade.material.dispose();c.release();cars.delete(id)}
  for(const o of list){
   const away=Math.hypot(o.x-eye.x,o.z-eye.z);let c=cars.get(o.id);
   if(!c){c=o.kind==='scania'?delivery(!dt||away<HURRY):makeCar(o.look,ground);if(!c)continue;c.shade=c.group.children.find(m=>m.userData.contactShadow);scene.add(c.group);cars.set(o.id,c)}
   if(c.group.visible=away<CAR_SEEN+12)c.update(dt,o,away);
  }
  const folk=life?.people||[];let walked=null,sewn=false;
  for(const f of people)if(f.id&&!folk.some(o=>o.id===f.id)){f.id='';f.work=null;f.mesh.visible=false}
  for(const o of folk){
   let f=people.find(f=>f.id===o.id);
   if(!f){
    f=people.find(f=>!f.id);if(!f)continue;
    f.id=o.id;f.far=o.far;f.phase=o.far;f.gaze=0;f.time=o.look.seed%40;f.swing=undefined;f.work=dressing(o.look);f.mesh.scale.setScalar(o.look.tall);if(o.look.dog)beside.ready=false;
   }
   if(f.work){
    // He starts out of sight, so his body is made one piece in a frame, and only one body at a time.
    // Whoever is in view from the start and everybody in a still picture is there at once.
    if(dt&&!o.present){if(sewn)continue;sewn=true;const r=f.work.next();if(!r.done)continue;wear(f,r.value)}else wear(f,drain(f.work));
   }
   const away=Math.hypot(o.x-eye.x,o.z-eye.z),m=f.mesh;m.visible=away<WALK_SEEN;if(!m.visible)continue;
   // The raised paving ends as the walker leaves the path.
   const paving=o.up*Math.max(0,1-Math.hypot(o.ax,o.az)/1.2);
   m.position.set(o.x,ground(o.x,o.z)+paving+(o.jump||0),o.z);m.rotation.y=Math.PI-o.dir;m.castShadow=away<SHADOW;
   walk(f,o,dt);
   if(o.look.dog){walked=o;leash(o,f,dt);dog.mesh.castShadow=m.castShadow}
  }
  dog.mesh.visible=!!walked;lead.visible=!!walked;
 }
 return {update,/** No cars, only the people. The next update() brings them back. */clear(){for(const c of cars.values())c.group.visible=false},/** For the wall photographs and other pictures of the town alone. */hide(){for(const c of cars.values())c.group.visible=false;for(const f of [...people,dog])f.mesh.visible=false;lead.visible=false}};
}
