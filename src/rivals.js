// Opponents of the career and of the night races: who they are, how they drive,
// and the race itself. No drawing here. They sit in real cars: every one moves by
// drive() from town.js with the same tyres, gearbox and turbo as the player.
import {blocked,surface,drive,wrap} from './town.js';
import {clamp} from './height.js';
import {specs} from './specs.js';
import {balance} from './balance.js';
import {routes} from './routes.js';
import {winter} from './season.js';
import {tree,LIGHTS} from './drag.js';
const G=9.81,STEP=2,TICK=.01;

const scaled=(table,k)=>table?.map(([x,y])=>[x,y*k]);
/** A copy of a car's figures with more torque, better tyres and other changes. */
function tune(base,id,{torque=1,boost=1,spool=1,grip=1,...rest}={}){
 const E=base.engine;
 return {...base,id,...rest,
  engine:{...E,torque:scaled(E.torque,torque),boost:scaled(E.boost,boost),spool:scaled(E.spool,spool),
   clutch:E.clutch*Math.max(1,torque),pullAway:E.pullAway*Math.max(1,torque**.5)},
  tyre:{...base.tyre,grip:base.tyre.grip*grip}};
}
// The red coupe has no figures of its own, so its owner drives a light, weaker E46.
const bases={...specs,classic:tune(specs.bmw,'classic',{torque:.72,mass:{...specs.bmw.mass,kg:1250,yaw:2100}})};

// `pace` is the share of the tyres' grip a driver dares to use, `slip` how often and
// how badly he misjudges a corner. `power` scales the engine torque: one figure when
// the player comes with the BMW, one for the Golf, because 150 PS and 204 PS cannot
// meet the same opponent on equal terms; `tyres` likewise. On snow power decides
// little, so there `snow` scales his pace instead. Set with tools/race_check.mjs.
// The figures for every other car of the player's are in balance.js, made by tools/balance.mjs.
export const bosses={
 arvids:{name:'Arvīds',car:'Sarkanais',kind:'classic',pace:.66,slip:.10,plate:'ARVĪDS',tune:{turbo:false,sprauslas:false,ecu:0}},
 velta:{name:'Velta',car:'Volvo XC60 D4',kind:'xc60',pace:.68,slip:.09,plate:'VELTA',tune:{turbo:false,sprauslas:false,ecu:0}},
 barons:{name:'Barons',car:'Mercedes-Benz CLS 500',kind:'cls500',pace:.84,slip:.02,plate:'BARONS',tune:{turbo:false,sprauslas:false,ecu:0}},
 maiznieks:{name:'Maizes Aldis',car:'VW T5 Doka',kind:'t5',pace:.70,slip:.09,plate:'MAIZE',tune:{turbo:false,sprauslas:false,ecu:0}},
 lauksaimnieks:{name:'Uldis no Kalētiem',car:'Volvo XC60 D4',kind:'xc60',pace:.74,slip:.07,plate:'KALĒTI',tune:{turbo:true,sprauslas:false,ecu:5}},
 eduards:{name:'Eduards',car:'BMW E91',kind:'e91',color:'#5d6a72',pace:.62,slip:.10,power:{bmw:.80,golf:.70},snow:{bmw:.85,golf:.85},plate:'EDUARDS',tune:{turbo:false,sprauslas:false,ecu:4}},
 eriks:{name:'Ēriks',car:'BMW E91',kind:'e91',color:'#7c858c',pace:.76,slip:.07,power:{bmw:1.06,golf:.74},snow:{bmw:.95,golf:.86},plate:'ĒRIKS',tune:{turbo:true,sprauslas:false,ecu:6}},
 tomass:{name:'Tomass',car:'BMW E46 Touring',kind:'e46t',color:'#0b0c0e',pace:.78,slip:.08,power:{bmw:1.01,golf:.65},snow:{bmw:.96,golf:.86},plate:'TOMASS',tune:{turbo:false,sprauslas:true,ecu:7}},
 klavs:{name:'Klāvs',car:'BMW E46',kind:'bmw',color:'#7d1420',pace:.795,slip:.05,tyres:{bmw:1.02,golf:1},plate:'KLĀVS',tune:{turbo:true,sprauslas:true,ecu:9}},
 gatis:{name:'Gatis',car:'VW Golf 4 1.9 TDI',kind:'golf',color:'#0f1012',pace:.87,slip:.02,tyres:{bmw:1.20,e46t:1.20,e91:1.20,classic:1.20,cls500:1.20,golf:1.04},boost:1.35,spool:.8,plate:'GATIS',tune:{turbo:true,sprauslas:true,ecu:15},
  drag:{kind:'s4',car:'Audi S4 B5',color:undefined}},
 vietejais:{name:'Klusais ar Golfu',car:'VW Golf 4',kind:'golf',color:'#24543a',pace:.76,slip:.07,power:{bmw:1.25,golf:.98},snow:{bmw:1,golf:.96},night:true,plate:'KLUSAIS',tune:{turbo:false,sprauslas:true,ecu:8}},
 liepajnieks:{name:'Svešais no Liepājas',car:'BMW E46',kind:'bmw',color:'#d8d9d4',pace:.79,slip:.06,power:{bmw:1.0,golf:.75},snow:{bmw:.97,golf:.86},night:true,plate:'LIEPĀJA',tune:{turbo:true,sprauslas:false,ecu:8}},
 vainodnieks:{name:'Vaiņodes Zibens',car:'BMW E91',kind:'e91',color:'#c25a12',pace:.77,slip:.06,power:{bmw:1.12,golf:.92},snow:{bmw:1,golf:.77},night:true,plate:'ZIBENS',tune:{turbo:true,sprauslas:true,ecu:10}},
 pensionars:{name:'Vectēva Golfs',car:'VW Golf 4',kind:'golf',color:'#8a7a52',pace:.79,slip:.05,power:{bmw:1.45,golf:1.04},snow:{bmw:1,golf:.88},night:true,plate:'VECTĒVS',tune:{turbo:true,sprauslas:true,ecu:12}},
 // The race the game begins with, see story.js. It never reaches the finish.
 spainis:{name:'Gatis',car:'VW Golf 4',kind:'golf',color:'#8d9498',pace:.72,slip:.03,power:{getz:.68},snow:{getz:.80},plate:'GATIS',tune:{turbo:false,sprauslas:false,ecu:0}},
 leisis:{name:'Kaimiņš no Lietuvas',car:'BMW E46',kind:'bmw',color:'#e0b21c',pace:.80,slip:.04,power:{bmw:1.08,golf:.80},snow:{bmw:.98,golf:.93},night:true,plate:'KAIMIŅŠ',tune:{turbo:true,sprauslas:true,ecu:10}},
 // Strangers who only come for a drag. Their power is in balance.js alone.
 rihards:{name:'Rihards no Durbes',car:'VW Bora',kind:'bora',color:'#1d3f73',pace:.76,slip:.06,plate:'DURBE',tune:{turbo:false,sprauslas:true,ecu:6}},
 lauma:{name:'Lauma no Liepājas',car:'Audi TT',kind:'tt',color:'#8f1a1f',pace:.78,slip:.05,night:true,plate:'LAUMA',tune:{turbo:false,sprauslas:true,ecu:8}},
 vilnis:{name:'Vilnis no Vaiņodes',car:'VW Passat',kind:'passat',color:'#2c4a38',pace:.78,slip:.05,plate:'VILNIS',tune:{turbo:true,sprauslas:false,ecu:9}},
 kristaps:{name:'Kristaps no Rīgas',car:'BMW E39',kind:'e39',color:'#15171b',pace:.80,slip:.04,night:true,plate:'RĪGA',tune:{turbo:true,sprauslas:true,ecu:11}},
 darjus:{name:'Darjus no Skodas',car:'Audi S4 B5',kind:'s4',color:'#e3e5e6',pace:.82,slip:.03,plate:'DARJUS',tune:{turbo:true,sprauslas:true,ecu:14}}
};
/** Which opponents wait on which route. */
const events=[
 {id:'arvids',route:'arvids',rivals:['arvids']},
 {id:'velta',route:'velta',rivals:['velta']},
 {id:'eduards',route:'eduards',rivals:['eduards']},
 {id:'dubults',route:'dubults',rivals:['eriks','tomass']},
 {id:'klavs',route:'klavs',rivals:['klavs']},
 {id:'gatis',route:'gatis',rivals:['gatis']},
 {id:'barons',route:'barons',rivals:['barons']},
 {id:'diena1',route:'diena1',rivals:['maiznieks','vietejais']},
 {id:'diena2',route:'diena2',rivals:['lauksaimnieks','maiznieks']},
 {id:'nakts1',route:'nakts1',rivals:['vietejais','liepajnieks'],night:true},
 {id:'nakts2',route:'nakts2',rivals:['vainodnieks','pensionars'],night:true},
 {id:'nakts3',route:'nakts3',rivals:['leisis','liepajnieks'],night:true}
];
// The second race against a boss. `drag` is a sprint on a straight road, where each keeps to
// his lane; its figures in balance.js are under the name with a 2. `drift` is in drift.js.
const seconds=[
 {id:'arvids2',route:'arvids2',rivals:['arvids'],drag:true},
 {id:'velta2',route:'velta2',rivals:['velta'],drag:true},
 {id:'eduards2',rivals:['eduards'],drift:true},
 {id:'dubults2',rivals:['eriks','tomass'],drift:true},
 {id:'klavs2',rivals:['klavs'],drift:true},
 {id:'gatis2',route:'gatis2',rivals:['gatis'],drag:true},
 {id:'barons2',route:'barons2',rivals:['barons'],drag:true}
];
/** Drags against strangers, among the ordinary races. */
const strangers=[
 {id:'drags1',route:'drags1',rivals:['rihards'],drag:true},
 {id:'drags2',route:'drags2',rivals:['lauma'],drag:true,night:true},
 {id:'drags3',route:'drags3',rivals:['vilnis'],drag:true},
 {id:'drags4',route:'drags4',rivals:['kristaps'],drag:true,night:true},
 {id:'drags5',route:'drags5',rivals:['darjus'],drag:true}
];
events.push(...seconds,...strangers,{id:'sakums',rivals:['spainis'],story:true});
/** Everything that is driven on a route; drift contests have none. */
export const races=events.filter(e=>!e.drift&&!e.story);
export const rivals=id=>{const e=events.find(e=>e.id===id);return e.rivals.map(key=>({id:key,...bosses[key],...e.drag&&dragCar(key)}))};
/** What he brings to a drag when it is another car: `drag` above, as soon as the game has that car. */
export const dragCar=id=>{const d=bosses[id].drag;return d&&d.kind in specs?d:null};
/** `power`, `snow` or `pace` against this car of the player's: from balance.js, else from above. */
const share=(id,what,against)=>{
 const i=['power','pace','snow'].indexOf(what),row=balance[id]?.[against];
 return row?row[i]:what==='pace'?1:bosses[id][what]?.[against]??bosses[id][what]?.bmw??1;
};
for(const id in bosses)bosses[id].id=id;
export function rivalSpec(id,against='bmw'){
 const b=bosses[id],k=share(id,'power',against);
 return tune(bases[b.kind],'rival-'+id,{torque:k,boost:b.boost||Math.max(1,k),spool:b.spool||1,grip:b.tyres?.[against]??1});
}
/** The same for a drag: his own engine and tyres, other tyres on snow. */
export function dragSpec(id,against='bmw',snow=winter,[power,dry,white]=balance[id+'2']?.[against]||[1,1,1]){
 const b=bosses[id];
 return tune(bases[(dragCar(id)||b).kind],'drag-'+id,{torque:power,boost:b.boost||Math.max(1,power),spool:b.spool||1,grip:snow?white:dry});
}
/** Nobody misjudges a straight. */
export const SPRINT={pace:1,slip:0},LANE=-1.75; // metres from the middle, as on the grid
const body=(kind,spec,place)=>({x:place.x,z:place.z,dir:place.dir,speed:0,steer:0,slip:0,braking:false,gas:0,km:0,turn:0,spin:0,scrub:0,locked:false,kind,spec,phys:null,engine:null,body:null});

/** The line through the corners: the road's centre pulled tight inside its edges. */
const lines=new WeakMap();
function racingLine(route){
 if(lines.has(route))return lines.get(route);
 const T=route.track,n=T.length,cx=new Float64Array(n),cz=new Float64Array(n),low=new Float64Array(n),high=new Float64Array(n),off=new Float64Array(n);
 for(let i=0;i<n;i++){
  const dir=route.heading(i),[x,z,half]=T[i];cx[i]=Math.cos(dir);cz[i]=Math.sin(dir);
  const reach=Math.max(0,half-1.15);
  // Something solid close to the road takes its share of the width away.
  for(const [s,to] of [[-1,low],[1,high]]){let d=0;while(d<reach&&!blocked(x+cx[i]*s*(d+.4),z+cz[i]*s*(d+.4),1.35))d+=.4;to[i]=s*Math.min(d,reach)}
 }
 const X=i=>T[i][0]+cx[i]*off[i],Z=i=>T[i][1]+cz[i]*off[i];
 // Least bending, first in long strokes and then finer: wide in, tight at the apex, wide out.
 for(const span of [12,8,5,3,2,1])for(let round=0;round<70;round++)for(let i=2*span;i<n-2*span;i++){
  const ex=(4*(X(i-span)+X(i+span))-X(i-2*span)-X(i+2*span))/6-T[i][0],ez=(4*(Z(i-span)+Z(i+span))-Z(i-2*span)-Z(i+2*span))/6-T[i][1];
  off[i]+=(clamp(ex*cx[i]+ez*cz[i],low[i],high[i])-off[i])*.9;
 }
 const x=new Float64Array(n),z=new Float64Array(n),bend=new Float64Array(n);
 for(let i=0;i<n;i++){x[i]=X(i);z[i]=Z(i)}
 for(let i=3;i<n-3;i++){
  const a=Math.atan2(x[i]-x[i-3],z[i-3]-z[i]),b=Math.atan2(x[i+3]-x[i],z[i]-z[i+3]);
  bend[i]=Math.abs(wrap(b-a))/(3*STEP);
 }
 const line={x,z,bend,low,high,cx,cz,off};lines.set(route,line);return line;
}
/** How fast each point may be taken, looking back from the corners to brake in time. */
function limits(route,line,spec,driver,snow,random){
 const n=line.x.length,v=new Float64Array(n),mu=spec.tyre.grip*(snow?.46:1)*driver.pace*(spec.drive==='front'?.88:1); // front drive pushes wide
 let miss=1,inside=false;
 for(let i=0;i<n;i++){
  const k=Math.max(line.bend[i],i+1<n?line.bend[i+1]:0,i?line.bend[i-1]:0),corner=k>.012;
  // One small misjudgement a corner, mostly to the careful side.
  if(corner&&!inside)miss=1-driver.slip*(random()*1.5-.25);
  inside=corner;
  v[i]=Math.min(62,Math.sqrt(mu*G/Math.max(k,.0008)))*(corner?miss:1);
 }
 // Tyres that already corner have less left for braking.
 // The Golf's light tail wants to overtake it, so it brakes earlier and in dabs.
 const brake=mu*G*(snow?.72:spec.drive==='front'?.50:.70);
 for(let i=n-2;i>=0;i--){
  const used=Math.min(.92,v[i+1]**2*line.bend[i]/(mu*G));
  v[i]=Math.min(v[i],Math.sqrt(v[i+1]**2+2*brake*Math.sqrt(1-used*used)*STEP));
 }
 return v;
}

/** How bold he is today, against this car of the player's. */
export const driverOf=(b,against,snow)=>({pace:(b.pace[against]??b.pace.bmw??b.pace)*(snow?share(b.id,'snow',against):share(b.id,'pace',against)),slip:b.slip});
/** One driver. Reads the road, answers with the same pedals and wheel as a player. */
function pilot(car,route,driver,{snow,random,at,lane=null}){
 const line=racingLine(route),spec=car.spec,pulls=spec.drive==='front',v=limits(route,line,spec,driver,snow,random),n=line.x.length;
 const input={forward:false,back:false,left:0,right:0,hand:false};
 let i=at,bias=null,fresh=true,stuck=0,reverse=0,tries=0,calm=0,phase=random()*9,gas=true;
 return {input,get index(){return i},
  /** `pace` multiplies his corner speed; `near` lists cars he must not drive into. */
  step(dt,pace,near,go){
   const f=Math.sin(car.dir),g=-Math.cos(car.dir),speed=Math.abs(car.speed);
   let best=Infinity;
   for(let k=Math.max(0,i-3),end=Math.min(n-1,i+8);k<=end;k++){const d=(line.x[k]-car.x)**2+(line.z[k]-car.z)**2;if(d<best){best=d;i=k}}
   bias??=(car.x-route.track[i][0])*line.cx[i]+(car.z-route.track[i][1])*line.cz[i]-line.off[i];
   if(!go){Object.assign(input,{forward:false,back:car.speed>1.5,left:0,right:0,hand:speed<=1.5});return input}
   input.hand=false;
   // Pull out to pass a slower car, on the side with more room.
   let wish=0,follow=Infinity;
   for(const o of near){
    const dx=o.x-car.x,dz=o.z-car.z,along=dx*f+dz*g,side=dx*-g+dz*f;
    if(along<-2||along>9+speed*.8||Math.abs(side)>2.6)continue;
    const j=Math.min(n-1,i+Math.round(Math.max(0,along)/STEP)),mine=line.off[j]+bias,room=side>0?mine-line.low[j]:line.high[j]-mine;
    wish=(side>0?-1:1)*(room>.8?1:-1)*(2.3-Math.min(2,Math.abs(side)));
    if(along>3.5&&along<7+speed*.35&&Math.abs(side)<1.75)follow=Math.min(follow,Math.max(0,o.speed)+(along-5)*.8);
   }
   if(lane!==null)wish=lane-line.off[i];
   // From the grid he goes straight on and joins the line as he gathers speed.
   const rate=fresh?Math.min(1.8,speed*.12):1.8;if(Math.abs(wish-bias)<.15)fresh=false;
   bias+=clamp(wish-bias,-dt*rate,dt*rate);phase+=dt;
   const ahead=4+speed*(snow?.50:.45)+speed*speed*.004,j=Math.min(n-1,i+Math.round(ahead/STEP));
   const shift=clamp(line.off[j]+bias+Math.sin(phase*.7)*driver.slip*1.6,line.low[j],line.high[j])-line.off[j];
   const tx=line.x[j]+line.cx[j]*shift,tz=line.z[j]+line.cz[j]*shift;
   const d=Math.max(2,Math.hypot(tx-car.x,tz-car.z)),angle=wrap(Math.atan2(tx-car.x,car.z-tz)-car.dir);
   if(reverse>0){
    reverse-=dt;const s=clamp(-angle*2,-1,1);
    Object.assign(input,{forward:false,back:true,left:Math.max(0,-s),right:Math.max(0,s)});return input;
   }
   // Aim along the circle through the target from where the car is really going, a little
   // more lock with speed because the front slides out. When the tail steps out, or the
   // car turns faster than the circle asks, he steers against it.
   const L=spec.mass.length,tail=speed>3?car.slip:0,bend=2*Math.sin(clamp(angle-tail,-1.4,1.4))/d,angleWanted=Math.atan(bend*L)+bend*speed*speed*(snow?.004:.0022)+tail*(snow?.5:.4)-(speed>3?clamp((car.turn-bend*speed)*(snow?.14:.05),-.25,.25):0);
   const mu=spec.tyre.grip*(snow?.46:1),lock=Math.min(.61,L*mu*G/Math.max(1,speed*speed)+spec.tyre.front*(snow?1.4:1)*spec.steering.past);
   const s=clamp(angleWanted/lock,-1,1);
   input.left=s<-.02?-s:0;input.right=s>.02?s:0;
   const goal=Math.min(v[Math.min(n-1,i+1+Math.round(speed*.12/STEP))]*pace,follow,Math.abs(angle)>1?5:99);
   // Lifting calms a rear-driven car. A front-driven one is pulled straight by the throttle.
   const loose=Math.abs(car.slip)>(snow?.12:.11)&&speed>4,wild=loose&&!pulls||snow&&Math.abs(car.spin)>1.1+random()*.6&&speed>1.5||pulls&&Math.abs(s)>.8&&speed>6;
   input.back=car.speed>goal+(snow?.9:.7)&&car.speed>1.5&&(Math.abs(car.slip)<(speed>18?pulls?.025:.05:.11)&&!(pulls&&speed>18&&Math.abs(car.turn-bend*speed)>.16)||car.speed>goal+9&&Math.abs(car.slip)<.16);
   gas=car.speed<goal-(gas?0:.35)&&!wild||pulls&&loose&&car.speed<goal+5;input.forward=gas&&!input.back;
   if(speed<.8&&goal>2){
    if((stuck+=dt)>1.6){
     stuck=0;calm=0;tries++;
     // Backing up did not help: marshals put him back on the road.
     if(tries>1&&!near.some(o=>Math.hypot(o.x-route.track[i][0],o.z-route.track[i][1])<5)){
      const [x,z]=route.track[i];tries=0;Object.assign(car,{x,z,dir:route.heading(i),speed:0,slip:0,turn:0,steer:0,phys:null});
     }else reverse=1.3;
    }
   }else{stuck=0;if((calm+=dt)>6)tries=0}
   return input;
  }};
}

const world=c=>{const d=c.dir+c.slip;return [Math.sin(d)*c.speed,-Math.cos(d)*c.speed]};
function setWorld(c,vx,vz){
 const f=Math.sin(c.dir),g=-Math.cos(c.dir),u=vx*f+vz*g,w=-vx*g+vz*f,total=Math.hypot(u,w),sign=u<0?-1:1;
 c.speed=sign*total;c.slip=total>.04?Math.atan(w/(Math.abs(u)<1e-4?sign*1e-4:u)):0;
}
const free=(c,x,z)=>[-1.12,0,1.12].every(d=>!blocked(x+d*Math.sin(c.dir),z-d*Math.cos(c.dir),.88));
const HALF=1.3,WIDE=.86;
/** Two cars touching: they part, trade momentum along the contact and lose a little. */
export function bump(a,b){
 const dx=b.x-a.x,dz=b.z-a.z;if(dx*dx+dz*dz>(2*(HALF+WIDE))**2)return 0;
 const fa=[Math.sin(a.dir),-Math.cos(a.dir)],fb=[Math.sin(b.dir),-Math.cos(b.dir)];
 // Closest points of the two centre lines.
 const m=fa[0]*fb[0]+fa[1]*fb[1],p=dx*fa[0]+dz*fa[1],q=dx*fb[0]+dz*fb[1],den=1-m*m;
 let s=den>1e-4?clamp((p-m*q)/den,-HALF,HALF):clamp(p/2,-HALF,HALF),t=clamp(s*m-q,-HALF,HALF);s=clamp(p+t*m,-HALF,HALF);
 let nx=dx+fb[0]*t-fa[0]*s,nz=dz+fb[1]*t-fa[1]*s,d=Math.hypot(nx,nz);
 if(d>=2*WIDE)return 0;
 if(d<1e-3){nx=fa[1]*-1;nz=fa[0];d=1}
 nx/=d;nz/=d;
 const over=Math.min(.12,2*WIDE-d),ma=a.spec?.mass.kg||1500,mb=b.spec?.mass.kg||1500,share=mb/(ma+mb);
 // Nobody is pushed into a wall: what one cannot give, the other does.
 const ax=a.x-nx*over*share,az=a.z-nz*over*share,bx=b.x+nx*over*(1-share),bz=b.z+nz*over*(1-share);
 if(free(a,ax,az)){a.x=ax;a.z=az}
 if(free(b,bx,bz)){b.x=bx;b.z=bz}
 const [ux,uz]=world(a),[wx,wz]=world(b),closing=(ux-wx)*nx+(uz-wz)*nz;
 if(closing<=0)return 0;
 const j=1.15*closing*ma*mb/(ma+mb),rub=.06*j;
 // Rubbing sides also slow the faster one.
 const tx=-nz,tz=nx,sliding=Math.sign((ux-wx)*tx+(uz-wz)*tz);
 setWorld(a,ux-(j*nx+rub*sliding*tx)/ma,uz-(j*nz+rub*sliding*tz)/ma);
 setWorld(b,wx+(j*nx+rub*sliding*tx)/mb,wz+(j*nz+rub*sliding*tz)/mb);
 a.turn=clamp((a.turn||0)-(fa[0]*nz-fa[1]*nx)*s*j/ma*.10,-1.6,1.6);
 b.turn=clamp((b.turn||0)+(fb[0]*nz-fb[1]*nx)*t*j/mb*.10,-1.6,1.6);
 return closing;
}

/** Position of one car along the route. Checkpoints count only in their order. */
function tracker(route){
 const T=route.track,gates=route.gates;
 const s={i:route.first,gate:0,time:null,away:0,
  update(x,z){
   if(s.gate>=gates.length)return '';
   const g=gates[s.gate],from=s.gate?gates[s.gate-1].i:0,to=Math.min(T.length-1,g.i+12);
   // Usually he is near the last place. Far off the road the whole leg is searched.
   const wide=s.away>25,a=Math.max(from-6,0,wide?0:s.i-8),b=wide?to:Math.min(to,s.i+25);
   let best=Infinity,at=s.i;
   for(let k=a;k<=b;k++){const d=(T[k][0]-x)**2+(T[k][1]-z)**2;if(d<best){best=d;at=k}}
   s.i=at;s.away=Math.sqrt(best);
   const along=(x-g.x)*Math.sin(g.dir)-(z-g.z)*Math.cos(g.dir),side=Math.abs((x-g.x)*Math.cos(g.dir)+(z-g.z)*Math.sin(g.dir));
   if(along>=0&&along<14&&side<g.half+10){s.gate++;return s.gate===gates.length?'finish':'gate'}
   return '';
  },
  get metres(){
   const next=gates[s.gate];if(!next)return route.length;
   return clamp((Math.min(s.i,next.i)-route.first)*STEP,s.gate?(gates[s.gate-1].i-route.first)*STEP:0,route.length);
  }};
 return s;
}
/** Opponents keep to the route by themselves, so their place on it is enough. */
function follow(car,road,driver,options){
 const him=pilot(car,road,driver,options),end=road.gates.at(-1);
 return {pilot:him,track:{time:null,get metres(){return clamp((him.index-road.first)*STEP,0,road.length)},
  get over(){return him.index>=road.last-3&&(car.x-end.x)*Math.sin(end.dir)-(car.z-end.z)*Math.cos(end.dir)>=0}}};
}
const dice=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};

/**
 * A race. Put the player on `grid` and call step(.01,player) after the player's own
 * drive(). The player stands still while `state` is 'countdown'. step() returns how
 * hard the player touched another car, in m/s. The race is 'done' when the player
 * finishes or runs out of time, whatever the others do. `sprint` is his 0-100 km/h, null until he has done it, `top` his highest speed in m/s.
 */
export function race({id,route=id,snow=winter,player=null,against=player?.kind||'bmw',seed=Math.random()*1e9|0}){
 const road=typeof route==='string'?routes[route]:route,random=dice(seed),names=rivals(id),drag=!!events.find(e=>e.id===id).drag,places=road.grid(names.length+1);
 const cars=names.map((b,k)=>{
  const car=body(b.kind,drag?dragSpec(b.id,against,snow):rivalSpec(b.id,against),places[k+1]);
  return {id:b.id,name:b.name,kind:b.kind,color:b.color,plate:b.plate,car,...follow(car,road,drag?SPRINT:driverOf(b,against,snow),{snow,random,at:road.first-Math.floor((k+1)/2)*4,lane:drag?LANE:null}),react:.12+random()*.25};
 });
 const me=tracker(road),lights=drag?tree(random):null;let wrongFor=0,after=0,rest=0;
 const ranks=()=>[{me:true,name:'Tu',at:me.time??Infinity,far:me.metres},...cars.map(c=>({name:c.name,at:c.track.time??Infinity,far:c.track.metres}))]
  .sort((a,b)=>a.at===b.at?b.far-a.far:a.at-b.at);
 const s={id,drag,lights,foul:false,route:road,grid:places[0],state:'countdown',count:3,time:0,wrong:false,place:1,result:null,sprint:null,top:0,cars,gateIndex:0,gates:road.gates.length,
  /** The next checkpoint, for the arrow, the gate and the small map. */
/** Still on the handbrake at the lights. */
  get armed(){return !!lights&&s.state!=='done'&&!lights.launched},
  get gate(){const g=s.state==='done'?null:road.gates[me.gate];return g?{at:[g.x,g.z],dir:g.dir,last:me.gate===road.gates.length-1}:null},
  get left(){return road.length-me.metres},
  /** Everyone, the leader first. */
  get field(){return ranks()},
  /** A free spot on the course near the last progress, never past the next checkpoint. */
  back(player){
   const next=road.gates[me.gate]?.i??road.last;
   for(let d=0;d<20;d++){
    const i=clamp(Math.min(me.i,next-3)-d*3,0,road.track.length-1),[x,z,half]=road.track[i],dir=road.heading(i);
    for(const side of [Math.min(half-1.1,1.5),0]){
     const X=x+Math.cos(dir)*side,Z=z+Math.sin(dir)*side;
     if(free({dir},X,Z)&&cars.every(c=>Math.hypot(c.car.x-X,c.car.z-Z)>6))return [X,Z,dir];
    }
   }
   const [x,z]=road.track[me.i];return [x,z,road.heading(me.i)];
  },
  /** `hand`: does the player hold the handbrake? Only the lights of a drag ask. */
  step(dt,player,struck=0,hand){
   if(lights){
    const green=lights.step(dt,hand);
    if(s.state==='countdown'){
     s.count=lights.left;if(green)s.state='run';
     if(lights.early>=LIGHTS.most){s.foul='start';finish();return 0}
    }
   }
   if(s.state==='countdown'){
    if(!lights){s.count=Math.max(0,s.count-dt);if(s.count<1e-9){s.count=0;s.state='run'}}
    for(const c of cars)c.pilot.step(dt,1,[],false);
    return 0;
   }
   const hit=roll(dt,player);
   if(s.state==='done')return hit;
   s.time+=dt;
   // From a standstill to 100 km/h: the clock runs from the moment his car moves, not from green.
   s.top=Math.max(s.top,player.speed);
   if(Math.abs(player.speed)<.05)rest=s.time;
   else if(s.sprint===null&&player.speed*3.6>=100)s.sprint=s.time-rest;
   const passed=me.update(player.x,player.z);s.gateIndex=me.gate;
   const [vx,vz]=world(player),a=road.heading(me.i);
   wrongFor=vx*vx+vz*vz>9&&vx*Math.sin(a)-vz*Math.cos(a)<-.35*Math.hypot(vx,vz)&&me.away<25?wrongFor+dt:0;s.wrong=wrongFor>1.2;
   // Whoever crosses into the other lane of a drag right in front of the other car has lost.
   // Sliding over with nobody behind harms no one.
   if(drag&&me.away<8){const [u,v]=road.track[me.i];if((player.x-u)*Math.cos(a)+(player.z-v)*Math.sin(a)<-.9&&cars.some(c=>me.metres>c.track.metres&&me.metres-c.track.metres<40)){s.foul='lane';finish();return hit}}
   if(passed==='finish'){me.time=s.time;finish();return hit}
   s.place=1+cars.filter(c=>c.track.time!==null||c.track.metres>me.metres).length;
   // Everybody else is home: the player gets another while.
   if(cars.every(c=>c.track.time!==null))after+=dt;
   if(after>60||s.time>Math.max(240,road.length/8))finish();
   return hit;
  },
  /** Opponents in the shape of net.others(), and what their exhaust needs. */
  others:()=>cars.map(({id,name,kind,color,plate,car:c})=>({id:'rival-'+id,name,kind,color,plate,x:c.x,z:c.z,dir:c.dir,speed:c.speed,steer:c.steer,slip:c.slip,braking:c.braking,hand:c.locked,spin:c.spin,gas:c.gas,
   engine:c.engine,spec:c.spec,tune:bosses[id].tune}))
 };
 function roll(dt,player){
  let hit=0;
  for(const c of cars){
   const {car,track}=c,home=track.time!==null;
   // A little sympathy: he takes corners up to 4 % slower when well ahead and up to 2 % faster when well behind.
   const lead=track.metres-me.metres,pace=home?.6:lead>40?1-Math.min(.04,(lead-40)/3000):1+Math.min(.02,Math.max(0,-lead-60)/6000);
   const near=[player];for(const o of cars)if(o!==c)near.push(o.car);
   const input=c.pilot.step(dt,pace,near,s.time>=c.react&&!(home&&c.pilot.index>=road.last+20));
   if(Math.abs(car.speed)<.01&&input.hand&&!input.forward)continue; // parked after the race
   c.type=(c.tick=(c.tick||0)+1)%5===1?surface(car).type:c.type||0;
   drive(dt,input,c.type,snow,car);
   if(!home&&track.over)track.time=s.time;
  }
  for(let i=0;i<cars.length;i++){
   hit=Math.max(hit,bump(player,cars[i].car));
   for(let j=0;j<i;j++)bump(cars[j].car,cars[i].car);
  }
  return hit;
 }
 function finish(){
  s.state='done';s.wrong=false;
  // Whoever is still driving gets the time his pace promises, behind the player.
  const order=[{me:true,name:'Tu',time:me.time},...cars.map(c=>({me:false,name:c.name,time:c.track.time??(me.time===null?null:Math.max(s.time+.1,s.time*road.length/Math.max(50,c.track.metres)))}))]
   .sort((a,b)=>(a.time??Infinity)-(b.time??Infinity)||a.me-b.me);
  s.place=1+order.findIndex(o=>o.me);
  s.result={won:me.time!==null&&s.place===1,place:s.place,time:me.time,order};
 }
 return s;
}
export {pilot,racingLine,tune,bases,body};
