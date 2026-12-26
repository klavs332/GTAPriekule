import {roadblock} from './roadblock.js';
import {blocked,drive,wrap,specs} from './town.js';
import {clamp} from './height.js';
import {winter} from './season.js';
import {bmw} from './spec-bmw.js';
import {superb} from './spec-superb.js';
// The police of the night races and of the free drive, without any drawing. Patrols follow the way the
// player has driven. The roadblock alone looks up the road ahead.
//
// Heat grows when a race drags on, with crashes and felled street furniture. At 100
// one patrol joins behind the player, at 220 a second one. They hurry only until they
// have seen the player; from then on a clean driver in either standard car gets away.
// The prize of a race is paid at its finish. A chase that is still on goes on after it,
// and being caught then costs the fine but not the win.
//
// Driving freely, only felled trees bring heat: neither speed nor signs and fences do. Three trees
// in a short while are enough for a call. Every step of LEVELS is one more
// level: more cars, and drivers who dare more. A chase in a race stays at two cars.
const G=9.81,STEP=2,TRAIL=420;
export const LEVELS=[100,220,340,460,600],TREE=45; // heat for each level; heat for one felled tree in the free drive
const CARS=3,REST=25; // at most, and seconds of peace after a chase
export const FAR=120,LOST=6,HELD=3,CLOSE=9; // metres out of reach, seconds to escape, seconds to be caught, metres
const NEAR=45,TIRE=1.5; // a long chase wears them out: the distance needed shrinks to NEAR, by so many metres a second
const NEVER=95; // seconds after which they are called to something else
const E=bmw.engine;
// They come in their Superb with all of its 400 PS. Once they have seen the player the driver holds back, or
// no standard car would ever get away: from then on it goes like this loaded estate car, which pulls less than
// the car of the player for its weight.
const spec=(k,grip=1)=>({...bmw,tyre:{...bmw.tyre,grip:bmw.tyre.grip*grip},id:'police',engine:{...E,torque:E.torque.map(([n,v])=>[n,v*k]),clutch:E.clutch*Math.max(1,k)},mass:{...bmw.mass,kg:1640,yaw:2950}});
// Until they have found him the snow holds them less back, or they would never arrive.
const hunter=grip=>({...superb,id:'police-superb',tyre:{...superb.tyre,grip:bmw.tyre.grip*grip}}),eager=hunter(1),studded=hunter(1.6),plain={bmw:.84,golf:.70,bora:.65,golf3:.50,golf3t:.50,a4:.82,s4:.95,passat:.63,b6:.60,audi80:.60,tt:.93,superb:1.30,e36:.72,e39:.98,e90:1.15,m4:1.25,g63:1.05,t5:.33,xc60:.62,e91:.74,e46t:.80,cls500:1.02};
// The same object for the same car and level, so that the engine does not start anew.
const chasers=new Map(),chaser=(kind,level)=>{const k=(plain[kind]||plain.bmw)*(1+.09*(level-1)),key=k.toFixed(3);if(!chasers.has(key))chasers.set(key,spec(k));return chasers.get(key)};
const PACE={hurry:.88,chase:.64},ICE={hurry:.88,chase:.70},BOLDER=.035; // more pace for each level

/** Can the driver of `a` see `b`? Houses are in the way, trees and fences are not. */
function sees(a,b){
 const d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(d/4);
 for(let i=1;i<n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,.1,true,false))return false;
 return true;
}
const free=(x,z,dir,r=.95)=>[-1.12,0,1.12].every(d=>!blocked(x+d*Math.sin(dir),z-d*Math.cos(dir),r,false,true,winter));

/** Drives a car along `trail`, a growing list of points two metres apart, or `side` metres to the right of it. */
export function follower(car,trail,{snow=winter,at=0}={}){
 const input={forward:false,back:false,left:0,right:0,hand:false,patrol:true},f={at,stuck:0,tries:0,reverse:0,limit:0,side:0,input};
 let tick=0;
 const heading=i=>{const a=trail[Math.max(0,i-2)],b=trail[Math.min(trail.length-1,i+2)];return Math.atan2(b[0]-a[0],a[1]-b[1])};
 f.heading=heading;
 f.step=(dt,pace,target,stop=0,attack=0)=>{
  const speed=Math.abs(car.speed),mu=car.spec.tyre.grip*(snow?.46:1),n=trail.length;
  let best=Infinity,near=f.at;
  for(let k=Math.max(0,f.at-3),end=Math.min(n-1,f.at+9);k<=end;k++){const d=(trail[k][0]-car.x)**2+(trail[k][1]-car.z)**2;if(d<best){best=d;near=k}}
  f.at=near;
  if(tick++%5===0){
   let v=60;const reach=Math.min(n-3,f.at+Math.ceil((8+speed*speed/(1.1*mu*G))/STEP));
   for(let k=f.at+2;k<=reach;k++){
    const turn=Math.abs(wrap(heading(k+2>n-1?n-1:k+2)-heading(k-2)))/(4*STEP);
    const own=Math.sqrt(mu*pace*G/Math.max(turn,.002));
    v=Math.min(v,Math.sqrt(own*own+2*mu*pace*G*.7*Math.max(0,(k-f.at)*STEP-4)));
   }
   f.limit=v;
  }
  const away=target?Math.hypot(target.x-car.x,target.z-car.z):Infinity;
  const j=Math.min(n-1,f.at+Math.round((4+speed*.46+speed*speed*.004)/STEP));
  // At the end of the trail he heads for the player himself.
  const h=f.side&&heading(j),[tx,tz]=attack?[target.x+attack*Math.cos(target.dir),target.z+attack*Math.sin(target.dir)]:f.side?[trail[j][0]+f.side*Math.cos(h),trail[j][1]+f.side*Math.sin(h)]:target&&away<14?[target.x,target.z]:trail[j];
  const d=Math.max(2,Math.hypot(tx-car.x,tz-car.z)),angle=wrap(Math.atan2(tx-car.x,car.z-tz)-car.dir);
  if(f.reverse>0){
   f.reverse-=dt;const s=clamp(-angle*2,-1,1);
   return Object.assign(input,{forward:false,back:true,left:Math.max(0,-s),right:Math.max(0,s),hand:false});
  }
  const L=car.spec.mass.length,tail=speed>3?car.slip:0,
   // Past him and facing away: turn round on the spot, not in a wide circle through the gardens.
   bend=2*Math.sin(clamp(angle-tail,-1.4,1.4))/(target&&Math.abs(angle)>1.2&&speed<9?Math.min(d,9):d);
  const wanted=Math.atan(bend*L)+bend*speed*speed*(snow?.004:.0022)+tail*(snow?.5:.4)-(speed>3?clamp((car.turn-bend*speed)*(snow?.14:.05),-.25,.25):0);
  const lock=Math.min(.61,L*mu*G/Math.max(1,speed*speed)+car.spec.tyre.front*(snow?1.4:1)*car.spec.steering.past),s=clamp(wanted/lock,-1,1);
  // He stops beside the player, not in his boot, and brakes soon enough for that.
  const left=Math.max(0,away-stop),goal=Math.min(f.limit,Math.abs(angle)>1?5:99,target?Math.max(0,Math.abs(target.speed)+(attack?4:0)+Math.min((away-stop)*.7,Math.sqrt(2*mu*G*.6*left))):99);
  const wild=Math.abs(car.slip)>.12&&speed>4||snow&&Math.abs(car.spin)>1.4&&speed>1.5;
  input.left=s<-.02?-s:0;input.right=s>.02?s:0;
  input.hand=goal<.6&&speed<1.2;
  input.back=!input.hand&&car.speed>goal+.8&&car.speed>1.2&&Math.abs(car.slip)<.12;
  input.forward=!input.hand&&!input.back&&car.speed<goal&&!wild;
  if(speed<.8&&goal>2){if((f.stuck+=dt)>1.5){f.stuck=0;f.tries++;f.reverse=1.2}}else{f.stuck=0;if(speed>5)f.tries=0}
  return input;
 };
 return f;
}

/** How a patrol car looks, for peers.js. */
export const patrolCar={kind:'superb',color:'#f2f4f5',plate:'VP-0110',police:true};
export const units=[patrolCar,
 {kind:'e91',color:'#26303b',plate:'NK-3726',police:true,unmarked:true},
 {kind:'bora',color:'#a7abad',plate:'HL-8541',police:true,unmarked:true}
];
const barrier={...patrolCar,kind:'t5vp',plate:'VP-0210'};
// Long-wheelbase T5 without the Doka's load. Estimated mass and inertia with police equipment.
const van={...specs.t5,id:barrier.kind,mass:{...specs.t5.mass,kg:2250,length:3.4,a:1.55,b:1.85,height:.73,yaw:5650}};
const parked={hand:true,forward:false,back:false,left:0,right:0,patrol:true};
function vehicle({x,z,dir},kind,snow){
 return {x,z,dir,speed:0,steer:0,slip:0,braking:false,gas:0,km:0,turn:0,spin:0,scrub:0,locked:false,kind,spec:snow?studded:eager,phys:null,engine:null,body:null};
}
function pose(car,look,id,name){
 return {id,name,...look,real:car,x:car.x,z:car.z,dir:car.dir,speed:car.speed,steer:car.steer,slip:car.slip,braking:car.braking,
  hand:car.locked,spin:car.spin,gas:car.gas,engine:car.engine,spec:car.spec,tune:{turbo:false,sprauslas:false,ecu:0}};
}
/**
 * One night out. step() returns '', 'call' (a patrol appears), 'seen', 'escaped' or
 * 'caught'. `bump` parts two touching cars and returns the strength, see rivals.js.
 */
export function police({snow=winter,bump=()=>0,dispatch=()=>{}}={}){
 const trail=[],cars=[];let since=0,clock=0,calls=0,rest=0;
 let nextBlock=0,nextRam=0,ram=null,side=1,lost=false;
 const p={block:null,heat:0,race:null,cars,trail,seen:false,out:0,held:0,distance:Infinity,time:0,hit:0,
  get chasing(){return cars.length>0},
  /** How badly they want him, 0 to 5, and the highest it has been in this chase. */
  get level(){return Math.max(cars.length?1:0,LEVELS.filter(h=>p.heat>=h).length)},top:0,
  /** The chase that has just ended: {level,time}. */
  last:null,
  /** How far away the player has to be to be lost, in metres. */
  get reach(){return Math.max(NEAR,FAR-Math.max(0,p.time-20)*TIRE)},
  /** 0 to 1: how far the escape has come, and how close they are to catching him. */
  get escape(){return clamp(p.out/LOST,0,1)},get grip(){return clamp(p.held/HELD,0,1)},
  /** What a siren needs: metres to the nearest patrol, Infinity without one. */
  get siren(){return {on:cars.length>0,distance:p.distance}},
  /** A night race of so many metres begins. A decent drive ends before the limit. */
  start(length){clear();p.heat=0;p.race={time:0,limit:20+length/(snow?12:16)}},
  /** The race is over; only a chase that is already on goes on. */
  finish(){p.race=null;p.heat=cars.length?Math.min(p.heat,LEVELS[0]):0;if(cars.length)calls=cars.length},
  end(){clear();p.race=null;p.heat=0},
  others(){
   const list=cars.map((c,i)=>pose(c.car,c.look,'police-'+i,'Policija'));
   if(p.block)list.push(pose(p.block,barrier,'police-block','Blokāde'));
   return list;
  },
  /**
   * `struck` is what the player hit in this step, `felled` whether something fell by it,
   * `trees` how many trees did. `free`: driving about where the police mind it.
   */
  step(dt,player,{struck=0,felled=false,trees=0,near=[],free=false}={}){
   p.hit=0;rest=Math.max(0,rest-dt);
   if(!p.race&&!cars.length&&!free){p.heat=0;if(trail.length)trail.length=0;return ''}
   mark(player);since+=dt;
   if(p.race){
    p.race.time+=dt;
    if(p.race.time>p.race.limit)p.heat+=dt*5;else p.heat=Math.max(0,p.heat-dt*.35);
    if(struck>1.4&&since>1.2){since=0;p.heat+=Math.min(34,8+struck*2)+(felled?14:0)}
   }else if(free&&!rest){
    // Forgotten in time, unless somebody has already called: then a patrol will come.
    if(!cars.length&&p.heat<LEVELS[0])p.heat=Math.max(0,p.heat-dt);
    p.heat+=trees*TREE;
   }
   // A chase alone does not bring the next car, only more trouble does.
   if((p.race||free)&&calls<Math.min(p.race?2:CARS,LEVELS.filter(h=>p.heat>=h).length)&&join(player,near))return 'call';
   if(!cars.length)return '';
   p.time+=dt;clock+=dt;p.top=Math.max(p.top,p.level);
   if(clock>.2){
    clock=0;p.visible=cars.some(c=>{const d=Math.hypot(c.car.x-player.x,c.car.z-player.z);return d<p.reach&&(d<25||sees(c.car,player))});
   }
   tactics(player,near);
   p.distance=Infinity;
   for(const c of cars)chase(c,dt,player,near);
   for(let i=0;i<cars.length;i++){
    const hit=bump(player,cars[i].car);
    if(hit>0&&ram?.unit===cars[i])ram=null;
    p.hit=Math.max(p.hit,hit);
    for(const o of near)bump(o,cars[i].car);
    for(let j=0;j<i;j++)bump(cars[j].car,cars[i].car);
    p.distance=Math.min(p.distance,Math.hypot(cars[i].car.x-player.x,cars[i].car.z-player.z));
   }
   if(p.block){
    const b=p.block,d=Math.hypot(b.x-player.x,b.z-player.z);
    if(d>260&&(b.x-player.x)*Math.sin(player.dir)-(b.z-player.z)*Math.cos(player.dir)<0)p.block=null;
    else{
     if(b.speed||b.turn)drive(dt,parked,undefined,snow,b);
     p.hit=Math.max(p.hit,bump(player,b));
     for(const c of cars)bump(c.car,b);
     for(const o of near)bump(o,b);
     p.distance=Math.min(p.distance,d);
     if(d<25)p.visible=true;
    }
   }
   if(!p.seen){
    if(p.visible&&p.distance<65){p.seen=true;return 'seen'}
    return p.time>40?away():'';
   }
   p.out=p.visible&&p.distance<p.reach?Math.max(0,p.out-dt*1.5):p.out+dt;
   if(!lost&&p.out>1.5){lost=true;dispatch('lost')}
   if(lost&&!p.out){lost=false;dispatch('found')}
   p.held=p.distance<CLOSE&&Math.abs(player.speed)<2?p.held+dt:Math.max(0,p.held-dt*2);
   if(p.held>=HELD){p.last={level:p.top,time:p.time};clear();p.race=null;p.heat=0;rest=REST;return 'caught'}
   return p.out>=LOST||p.time>NEVER&&p.distance>25?away():'';
  }
 };
 function resetTactics(){p.block=ram=null;nextBlock=nextRam=0;lost=false}
 function clear(){resetTactics();cars.length=trail.length=0;p.seen=p.visible=false;p.out=p.held=p.time=p.top=calls=0;p.distance=Infinity}
 // Once lost they do not come back in the same race.
 function away(){
  resetTactics();
  p.last={level:p.top,time:p.time};p.top=0;if(!p.race){trail.length=0;rest=REST}
  cars.length=0;p.seen=p.visible=false;p.out=p.held=p.time=0;p.distance=Infinity;p.heat=0;calls=p.race?9:0;return 'escaped'
 }
 /** The player's way. Put back on the road with R, it goes on from the nearest old point. */
 function mark({x,z}){
  const last=trail.at(-1);if(!last){trail.push([x,z]);return}
  const d=Math.hypot(x-last[0],z-last[1]);if(d<STEP)return;
  if(d>12){
   let at=-1,best=15;trail.forEach(([a,b],i)=>{const e=Math.hypot(a-x,b-z);if(e<=best){best=e;at=i}});
   trail.length=at+1;for(const c of cars)c.pilot.at=Math.min(c.pilot.at,Math.max(0,at));
  }
  trail.push([x,z]);
  if(trail.length>TRAIL){trail.splice(0,60);for(const c of cars)c.pilot.at=Math.max(0,c.pilot.at-60)}
 }
 /** A place on the trail that the player cannot see and where nobody stands. */
 function spot(player,near,from){
  const others=near.concat(cars.map(c=>c.car));
  for(let i=trail.length-1-Math.round(from/STEP);i>=2;i-=3){
   const [x,z]=trail[i],a=trail[i-2],b=trail[i+2],dir=Math.atan2(b[0]-a[0],a[1]-b[1]),d=Math.hypot(x-player.x,z-player.z);
   if(d<70||!free(x,z,dir)||others.some(o=>Math.hypot(o.x-x,o.z-z)<14))continue;
   // Ahead of the player he must be behind a house; behind him, simply far enough.
   const ahead=(x-player.x)*Math.sin(player.dir)-(z-player.z)*Math.cos(player.dir)>0;
   if((d<110||ahead)&&sees({x,z},player))continue;
   return {i,x,z,dir};
  }
  return null;
 }
 function join(player,near){
  const s=spot(player,near,90);if(!s)return false;
  const look=units[calls],car=vehicle(s,look.kind,snow);
  // Already rolling: he was on patrol, not parked.
  car.speed=8;cars.push({car,look,pilot:follower(car,trail,{snow,at:s.i})});calls++;return true;
 }
 // One officer at a time aims at a rear corner. Braking, turning away or
 // breaking contact cancels the attempt. Only bump() can impart an impulse.
 function tactics(player,near){
  if(!p.seen||p.level<3||!p.visible||player.speed<6){ram=null;return}
  if(!p.race&&!p.block&&!ram&&p.time>=nextBlock){
   nextBlock=p.time+1;
   const spot=roadblock(player,near.concat(cars.map(c=>c.car)),side,barrier.kind);
   if(spot){
    p.block=vehicle(spot,barrier.kind,snow);
    p.block.spec=van;p.block.braking=p.block.locked=true;
    dispatch('block',spot);
    side=-side;nextBlock=p.time+22;nextRam=Math.max(nextRam,p.time+4);
   }
  }
  if(ram){
   const c=ram.unit.car;
   if(p.time>ram.until||Math.abs(wrap(c.dir-player.dir))>.65||Math.hypot(c.x-player.x,c.z-player.z)>21)ram=null;
  }
  if(p.time<nextRam)return;
  const f=Math.sin(player.dir),g=-Math.cos(player.dir);
  for(const unit of cars){
   const c=unit.car,x=player.x-c.x,z=player.z-c.z,behind=x*f+z*g,across=x*g-z*f;
   if(behind<5||behind>16||Math.abs(across)>2.4||Math.abs(wrap(c.dir-player.dir))>.35||c.speed<player.speed-2)continue;
   ram={unit,offset:across<0?-.98:.98,until:p.time+2.6};
   nextRam=p.time+(p.level===5?7:11);
   dispatch('ram');break;
  }
 }
 function chase(c,dt,player,near){
  const {car,pilot}=c,mild=chaser(player.kind,p.level),attack=ram?.unit===c?ram.offset:0;
  car.spec=p.seen&&!attack?mild:snow?studded:eager;
  const input=pilot.step(dt,(snow?ICE:PACE)[p.seen?'chase':'hurry']+(p.seen?BOLDER*(p.level-1):0),player,attack?0:5.5,attack);
  drive(dt,input,undefined,snow,car);
  // Wedged somewhere: back on the trail, but only where the player does not see it.
  if(pilot.tries>2){
   const s=Math.hypot(car.x-player.x,car.z-player.z)>45&&!sees(car,player)?spot(player,near,70):null;
   if(s){Object.assign(car,{x:s.x,z:s.z,dir:s.dir,speed:0,slip:0,turn:0,steer:0,phys:null});pilot.at=s.i}
   pilot.tries=s?0:1;
  }
 }
 return p;
}
