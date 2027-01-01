import {PACKED_ICE} from './gramzda-ice.js';
import {CLAY} from './vecpils.js';
// Engine, turbo, clutch, gearbox, tyres and body for the cars in specs.js.
// Nothing here knows a target time or speed. Those follow from the spec files.
// u and w are the forward and rightward speed of the centre of mass, r the yaw
// rate; positive steering and yaw turn right.
// This runs a hundred times a second for every car, each time in five steps, and on a weak phone half of all garbage came from here:
// functions made anew inside move(), objects they returned, and numbers put into an object for a call too large to be unfolded.
// So move() makes no functions, lists or objects. What it hands on lies in TYRES, written over in every step.
const clamp=(a,b,c)=>a<b?b:a>c?c:a;
/** Math.hypot(), digit for digit as Chrome works it out, but without a call for which both numbers and the answer become objects. */
const length=(x,y)=>{const m=Math.max(Math.abs(x),Math.abs(y)),a=x/m,b=y/m;return m===0?0:Math.sqrt(a*a+b*b)*m};
/** Torque through the gears, `axles` is how fast the wheels turn: forwards the friction takes its share, backwards it adds one. */
const through=(t,ratio,axles,good)=>t*ratio*(t*ratio*axles>=0?good:1/good);
/** What an axle turns faster after a step by its `own` torque and by that of the `other`, which a closed clutch ties to it. */
const spun=(s,J,own,both,other,det)=>s*(J*own-both*other)/det;
const TYRES=[{fx:.1,fy:.1,stiff:.1},{fx:.1,fy:.1,stiff:.1}];
const G=9.81,RPM=60/(2*Math.PI),SUB=5,V0=5,ROLLS=3; // ROLLS: from this speed in m/s the front wheels steer with their whole angle
// Tyre grip, how much more slip the peak needs, and rolling resistance on
// asphalt, gravel and grass, dry and under snow, and on the ice of a pond.
const dry=[{mu:1,soft:1,roll:1,slide:1},{mu:.66,soft:1.9,roll:2.2,slide:1.12},{mu:.50,soft:2,roll:7.5,slide:1.12}];
const snowy=[{mu:.46,soft:1.4,roll:1.6,slide:1.1},{mu:.42,soft:1.7,roll:2.2,slide:1.1},{mu:.35,soft:1.9,roll:6,slide:1.1},{mu:.24,soft:1.3,roll:1.3,slide:1.1}];

// Dry packed clay takes less slip to bite. Dirt tyre upgrades apply to both
// dirt surfaces. Under snow the base makes no difference between the two.
dry[CLAY]={mu:.845,soft:1.35,roll:1.45,slide:1.05};
snowy[CLAY]=snowy[1];
// The scraped surface is rougher than wind-polished pond ice.
snowy[PACKED_ICE]={...snowy[3],mu:.32};
/** Both tables, for the panel in fizika.js. Outside it nothing changes them. */
export const grounds={dry,snowy};
const onIce=surface=>surface===3||surface===PACKED_ICE;
/** What these tyres hold on this ground: asphalt, gravel, grass, packed clay and in winter ice. A bought set, see tuning.js,
 *  has in `tyre.on` how many times more than the factory one, for every ground, `dry` and under `snow`. */
export const gripOn=(tyre,type,snow)=>tyre.grip*(snow?snowy:dry)[type].mu*((snow?tyre.on?.snow:tyre.on?.dry)?.[type===CLAY?1:type]??1);

// Two wheels on the verge: the share of the pull the driver does not hold against, and the speed in m/s above which it
// grows no more. All of it would turn the car round before a thumb on a key or on glass has caught it.
// How much more slip the ABS allows an axle for each share of the brakes moved to it in the workshop (`shift`), and how much less the other.
// Without it the ABS would hide the balance, as it brakes both axles to the limit. An estimate, set by measuring.
const BIAS=3;
const VERGE={pull:.3,fast:15};
// What lies under the axles: grip, the row of the table for each axle, resistance to rolling and soft soil as means of
// the four wheels, how much more of both on the right than on the left, and whether two or more wheels stand on loose
// ground. Each axle has one speed and one channel of ABS, so its two wheels share a mean. One object for every car, read at once.
const under={front:null,rear:null,muF:0,muR:0,roll:1,soil:0,pull:0,sink:0,loose:false},half=[{soft:1,slide:1},{soft:1,slide:1}];
function axleOn(out,a,b){out.soft=(a.soft+b.soft)/2;out.slide=(a.slide+b.slide)/2;return out}
/** `type` is one for the car, or a list: front left, front right, rear left, rear right. */
function stand(tyre,type,snow){
 const table=snow?snowy:dry,g=under;
 if(typeof type==='number'){
  g.front=g.rear=table[type];g.muF=g.muR=gripOn(tyre,type,snow);g.roll=table[type].roll;g.soil=type===2?1:0;g.pull=g.sink=0;g.loose=type>0;return g;
 }
 const fl=type[0],fr=type[1],rl=type[2],rr=type[3];
 g.front=axleOn(half[0],table[fl],table[fr]);g.rear=axleOn(half[1],table[rl],table[rr]);
 // Back on the road the front tyres bite first. The tail holds no less than they do, or it would come round at once.
 g.muF=(gripOn(tyre,fl,snow)+gripOn(tyre,fr,snow))/2;g.muR=Math.max(g.muF,(gripOn(tyre,rl,snow)+gripOn(tyre,rr,snow))/2);
 const left=table[fl].roll+table[rl].roll,right=table[fr].roll+table[rr].roll,deepL=(fl===2)+(rl===2),deepR=(fr===2)+(rr===2);
 g.roll=(left+right)/4;g.soil=(deepL+deepR)/4;g.pull=(right-left)/4;g.sink=(deepR-deepL)/4;
 g.loose=(fl>0)+(fr>0)+(rl>0)+(rr>0)>1;return g;
}

const isDirt=n=>n===1||n===CLAY;
/** The share of the wheels on gravel or packed clay, also under snow. `type` as in stand(). */
const dirtUnder=type=>typeof type==='number'?+isDirt(type):(isDirt(type[0])+isDirt(type[1])+isDirt(type[2])+isDirt(type[3]))/4;

/** Linear interpolation in a table of [x,y] rows. */
export function curve(table,x){
 if(x<=table[0][0])return table[0][1];
 for(let i=1;i<table.length;i++)if(x<=table[i][0]){
  const from=table[i-1],to=table[i],a=from[0],p=from[1];return p+(to[1]-p)*(x-a)/(to[0]-a);
 }
 return table[table.length-1][1];
}
/** Share of peak grip at combined slip s, where 1 is the peak. Smooth on both sides. */
export const hold=(s,slide)=>s<1?s*(1.5-.5*s*s):slide+(1-slide)/(1+(.55*(s-1))**2);

// Standing at the lights: seconds from idle to the fuel cut and back. After that how long a start is felt,
// and what is left of the grip under wheels that were spun up until the rubber smokes
// Four driven wheels hold too well to spin on asphalt, so there it is the clutch that is `burnt`. `slip` is where the tyres pull best, `touch` how finely he feels for it.
const LAUNCH={up:1.5,down:2,green:4,red:1.3,smoking:.72,burnt:.36,slip:1.1,touch:.8};
/** The handbrake is let go at the lights: `how` well the revs were chosen, see drag.js. */
export const letGo=(c,how)=>{const p=c.phys;if(!p)return;p.start={how,left:LAUNCH[how]||0};if(how==='early')p.throttle=0}; // from few revs he feeds in the throttle, not to stall

// Rear-wheel drive held sideways: he changes down when the engine would drop below `lugs` of its fuel cut, if the lower gear
// stays under `tops` of it. Unless he burns rubber, which has its own figures, he keeps `foot` more of the throttle's leeway, until the car is `far` radians round.
const SLIDE={lugs:.47,tops:.87,foot:.3,far:1.15};
// The player's automatic gearbox under braking: it takes the lowest gear, down to second, that turns no faster than the revs a kick-down
// allows, so the engine is in its power before the foot is back on the throttle. `again` seconds
// between two changes. For `keep` seconds after the brake it does not change up early, only above `most` of the fuel cut,
// but for first: there every touch of the throttle would spin the wheels.
// At a crawl, once first turns slower than `first` of the revs of a relaxed change up, he puts it in at once from any gear, with or without the brake.
// The computer's drivers and the police are tuned to the plain gearbox.
const DOWN={again:.1,keep:2.5,most:.85,first:.9};
// Tapping the throttle in a slide he feathers it: off it the foot comes up over `off` seconds instead of a tenth, so the driven
// wheels spin on until the next tap. The brake, the handbrake or an open clutch cuts it at once.
const FEATHER={off:.45};
// Sideways, or with the wheel well round, a part of the pedal asks for wheelspin and not for a part of the engine: half a trigger
// would never break the tyres loose. He then gives the engine what it needs, from `hold` of the pedal in a slide and from `start`
// before it, fully `over` later, once the stick is `turn` of the way over, or a real wheel `wheel` of what the tyres can use. The wheels spin less for it, down to `least` of the full pedal's.
const PART={hold:.42,start:.52,over:.12,turn:.75,wheel:.5,least:.6,rise:.12};
// Rear-wheel drive on keys or a gamepad, from a doughnut one way straight into one the other way with the foot still down. With the
// wheels singing the tail would never let go of the old way. Once he has steered against the slide for `wait` seconds he eases off over
// `rise` more, to `least` of the wheelspin, until the car is within `far` radians of straight, and then the revs climb again. For the
// new ring (slower than `under` m/s, faster it is a slide he corrects), until the wheel has been straight for `stay` seconds, the tail may come right round from `ring` m/s more, so it is as tight as the old one.
const FLIP={wait:.12,rise:.12,least:.3,far:.3,ring:2,stay:.4,under:11};
// Rear-wheel drive on asphalt, on keys or a gamepad, with the wheel hard over and the foot down, `from` radians round and fully `over` more: more than
// a street corner, so he wants a doughnut, also when the car was rolling. Up to `ring` m/s more the tail may come right round, `angle` radians
// farther than else, he takes the lower gear, and while the car still runs he meets the tail `free` less, until it turns about its front axle.
// Only if it was slower than `entry` m/s when he began: thrown in faster he wants a long slide, see HOLD.
const RING={from:1.6,over:.6,ring:11,angle:.1,free:1,entry:11};
// A long slide: rear-wheel drive on asphalt, on keys or a gamepad with the foot down, faster than `under` m/s. Steering into it with the tail out
// `from` radians he takes the slide up within `rise` seconds: the front wheels hold the tail at `angle`, `turn` for how far it is off and `feel` for
// how fast it moves, the wheels go on spinning, `sings` as in a doughnut, and the gear is one with room for that: down only below `gear` of the fuel
// cut, up after `cut` seconds on it. With a key held the front wheels are
// his own. It fades within `stay` seconds with the wheel let go, and `away` when he steers out of it for good.
// The automatic gearbox does the same in every such slide, whatever the front wheels do, and changes up already when the road alone
// turns the engine at `room` of the cut and the wheels have it above `near`: the wheels must have revs left to spin with. Only if the next gear
// still pushes with `pull` of the car's weight; a weak engine stays in its gear as long as it can.
// The change then takes only `snap` of the usual time, or the tyres would grip again before the clutch is back.
const HOLD={angle:.6,from:.25,rise:.25,stay:.8,away:1,turn:1.6,feel:.6,sings:.9,under:8,gear:.6,cut:.2,room:.7,near:.92,pull:.45,snap:.3};
// A real wheel has no seat to feel the tail with, so with rear-wheel drive he is helped a little. Once the tail is, or in `feel` seconds
// will be, farther out than `from` radians (slow, faster than `ring` m/s), the front wheels turn `steer` of the rest towards the slide by
// themselves, `most` radians at the utmost. Only while the tail still runs away, faster than `runs[0]` rad/s and fully at `runs[1]`, he also
// eases off the throttle: over `over` radians more the wheelspin falls to `least` of it. In a slide that is held the engine sings on.
const CATCH={feel:.3,from:[.8,.2],ring:7,steer:.8,most:.3,over:.3,least:.25,runs:[.2,.8]};
// Four-wheel drive sideways on gravel or packed clay with the foot down: the spinning tyres dig in and the car goes more where its nose points
// instead of running wide. From `from` radians of slide, fully `over` later, the front and the rear tyres hold `front` and `rear` more and
// push `push` more along the car. The front more than the rear, or with the
// key held the tail would not come out and the revs would drop. Only for the player: his opponents and E.Z are tuned without it.
// Also under snow, but not on ice, on snowy streets or on the grass, where it would pay to leave the track. Each wheel off the track takes a quarter of it away.
const DIG={from:.3,over:.15,front:.46,rear:.305,push:.29};
// Rear-wheel drive off the asphalt with the foot down: the spinning rear tyres dig in and push that much more along the car, `push` on gravel and
// packed clay, `grass`, `snow` and `ice` there. With the key held into the bend or a slide only `held` of that is left, and the rear tyres hold
// `slack` of it less sideways: the slide stays as wide as without it and is only faster. `ease` seconds from one to the other. Only for the player and the bosses with driven rear wheels. Asphalt is left alone.
// `nose`: how much more driven front tyres push on gravel and packed clay, for the player alone. More than `push`, because the weight leaves them as the car pulls away:
// with it the same car is hardly slower with driven front wheels than with driven rear ones.
const PULL={push:.35,grass:.2,snow:.15,ice:.12,held:.4,slack:.28,ease:.2,nose:.55};
// The player sideways with the wheel turned from `turn[0]`, fully from `turn[1]`, and the pedal down from `gas[0]`, fully from `gas[1]`, wants all the
// revs there are: nobody eases off the throttle for him. It comes and goes within `rise` seconds. Every way of steering and every ground.
// Wheels that spin that fast would no longer hold the tail and turn the car round. So above the wheelspin that his foot would have allowed,
// `like` of the way to where it lets go altogether, the tyres push and hold as they do at that wheelspin: the slide stays as it was, only the revs climb.
// That lasts `stay` seconds after he lets go, until the wheels have slowed down again.
const SING={turn:[.6,.85],gas:[.85,.95],rise:.1,like:.5,stay:.5};
// All four wheels sliding sideways at once on gravel or packed clay: the tyres plough up a ridge of dirt along their side and lean on it, so
// the whole car runs less wide. Once the axle that slides less is `from` times past the angle of its best grip, fully `over` more, both axles hold
// that much more, by which wheels are driven (`awd` less, for it has DIG as well). That pushes across the way the car goes, so it takes no speed, and the rear axle
// turns the car back by only `tail` of it, `tails` with four driven wheels, so the tail stays as far out as without it. With driven front wheels the front axle alone tells, there the nose runs wide. Only for the player and the bosses with driven rear wheels, and not with the handbrake. Asphalt, grass, ice and snowy streets are left alone.
const PLOUGH={from:1,over:.6,front:.2,rear:.3,awd:.2,tail:.6,tails:.4};
/** What the driver does for the player in every car, for fizika.js like `grounds`. */
export const aids={SLIDE,PART,FEATHER,FLIP,RING,HOLD,CATCH,VERGE,DIG,PULL,PLOUGH,SING};
// Four-wheel drive on keys or a gamepad, hard round with the key held and the foot down. From `means[0]` seconds, fully `means[1]` later and once
// the tail is out, he keeps all of the throttle up to `foot[0]` radians of slide and `foot[2]` of it `foot[1]` later. `kick`: after `held` seconds
// he changes down without waiting, and if the revs are still low he kicks the clutch, see there. In every car the front wheels stay where he puts them, see `put`.
const KEYS={means:[.6,.4],foot:[.65,.5,.55],kick:{held:.25,under:.8,time:.2}};
// A burnout. With driven rear wheels the player stands on the brake with the throttle down: only the front brakes hold, the rear ones he leaves alone.
// With driven front wheels, also those of a four-wheel drive, he pulls the handbrake instead. It begins slower than `enter` m/s and lasts below `leave`.
// He revs to `revs` of the way from pulling away to the fuel cut and lets the clutch in at once. On asphalt the rubber melts within `melts` seconds,
// then `left` of its grip is left, and it is back `cools` seconds later. So the other axle can hold the car, if it has the weight for it.
// With driven rear wheels and the steering turned he eases the brake by `turn`, so the front wheels roll and the tail comes round them.
// `input.grid`: held at the start of a race, where the throttle only turns the engine.
const BURN={enter:2.5,leave:7,revs:.6,melts:1,left:.42,cools:1.5,pedal:.5,turn:.9};
const watts=new WeakMap();
/** Peak engine power per kilo of car, W/kg. */
function punch(spec){
 if(!watts.has(spec))watts.set(spec,Math.max(...spec.engine.torque.map(([n,t])=>n/RPM*t))/spec.mass.kg);
 return watts.get(spec);
}
const fresh=(id,spec)=>({id,v:0,wf:0,wr:0,af:0,ar:0,ax:0,ay:0,throttle:0,brake:0,demand:0,keep:0,close:1,next:0,ring:0,aft:false,
 ease:1,nose:0,noseRate:0,sing:0,even:0,feed:1,lock:false,fuel:0,since:9,limit:0,cuts:0,wait:0,joined:0,nmF:0,nmR:0,absF:1,absR:1,absOn:0,put:0,side:0,spun:false,rollRate:0,pitchRate:0,heaveRate:0,way:0,hold:0,drift:0,thrown:false,flung:false,push:0,pull:0,slack:0,flip:0,again:0,round:0,entry:0,long:0,short:0,kick:0,kicked:false,burns:false,heat:0,dump:false,held:0,lever:0,far:0,alert:0,
 engine:{rpm:spec.engine.idle,gear:0,shift:0,throttle:0,load:0,boost:0,cutting:false,limiting:false,time:0,events:[]},
 body:{roll:0,pitch:0,heave:0}});

/** The share of the fuel a soft limiter leaves: a little under what the pulses of a hard one let through, as the
 *  turbo has no gaps to recover from, so both cars are equally quick. 0 for a hard one. */
export const governed=limiter=>limiter.soft?limiter.on/(limiter.on+limiter.off)*.8:0;

/** Can gear `n` (-1 reverse, 0 neutral, 1, 2, …) be put in at speed u without breaking anything?
 *  Rolling backwards every forward gear goes in: the clutch slips until the car has turned round. */
export function fits(spec,u,n){
 const {gearbox:B,wheel:W,engine:E}=spec;
 return !n||(n<0?u<1.5:u/W.radius*B.ratios[n-1]*B.final*RPM<E.limiter.cut+250);
}
// The driver keeps the last gear that is still useful at this speed.
function gearFor(spec,u){
 const g=spec.gearbox;
 for(let i=0;i<g.ratios.length-1;i++)if(Math.abs(u)/spec.wheel.radius*g.ratios[i]*g.final*RPM<2600)return i;
 return g.ratios.length-1;
}

/** The player's lever. A gear that does not fit the speed yet leaves the clutch open until it does. */
function choose(spec,p,e,input,u){
 const B=spec.gearbox;
 const n=Math.max(-1,Math.min(B.ratios.length,input.gear)),to=n>0?n-1:n;
 e.free=p.free=!n||!fits(spec,u,n);
 if(p.free){e.shift=0;p.close=0;return}
 if(e.shift>0&&p.next===to||e.gear===to&&!e.shift)return;
 p.limit=p.cuts=0;
 if(to<0||e.gear<0){e.gear=to;e.shift=0;p.close=0}
 else{p.next=to;e.shift=B.time*(input.pace||1)} // in a drag it depends on the moment, see drag.js
}

/**
 * Advances speed, slip angle, yaw rate, steering, engine and body of `c`.
 * Returns the heading change; the caller moves the car and tests collisions. `type` is the ground, see stand().
 */
export function move(c,dt,input,type,slope,spec,snow=false){
 // A new car, or a fresh start from standstill, forgets the pedals and the boost.
 // The engine's clock runs on, the sound is scheduled by it.
 if(c.phys?.id!==spec.id||!c.speed&&Math.abs(c.phys.v)>.3){
  const time=c.phys?.engine.time||0;c.phys=fresh(spec.id,spec);c.phys.engine.time=time;
 }
 // A scooter that can do it: with the throttle on, the handbrake is no brake but the pull at the bars.
 const Z=spec.wheelie,lifts=!!Z&&!!input.hand&&!!input.forward&&!input.back;
 const hand=lifts?false:input.hand;if(lifts)c.locked=false;
 const p=c.phys,e=p.engine,{engine:E,gearbox:B,wheel:W,tyre:T,mass:M,brakes:K,suspension:S,aero:A}=spec;
 c.engine=e;c.body=p.body;
 let u=c.speed*Math.cos(c.slip),w=c.speed*Math.sin(c.slip),r=c.turn||0;
 // A crash or a new start changed the speed from outside: let the wheels follow.
 // Shoved by another car or along a wall he stays in the gear he has if it still pulls, and in a slide the rear wheels spin on.
 const knocked=Math.abs(c.speed-p.v)>.3;
 if(knocked&&p.drift&&!input.racing&&e.gear>=0&&u>3&&Math.abs(c.speed-p.v)<6){if(!spec.coupling)p.wf=u/W.radius}
 else if(knocked){
  const revs=e.gear<0||input.racing?0:u/W.radius*B.ratios[e.gear]*B.final*RPM;
  p.drift=0;p.wf=p.wr=u/W.radius;p.af=p.ar=p.ax=p.ay=p.limit=e.shift=0;p.close=p.absF=p.absR=1;p.flung=false;
  if(!(revs>E.launch[1]&&revs<E.limiter.cut))e.gear=u<-.4?-1:gearFor(spec,u);
  e.rpm=clamp(Math.abs(u)/W.radius*(B.ratios[e.gear]||B.reverse)*B.final*RPM,E.idle,E.limiter.cut);
 }
 const {front:groundF,rear:groundR,muF,muR,roll,soil,pull:tugs,sink,loose}=stand(T,type,snow),ground=spec.drive==='front'?groundF:groundR; // the last one under the driven wheels
 // Keep the drag and pull of the soft verge until the car is fully on grass.
 const grass=!snow&&soil===1,rolls=grass?5:roll,soilDrag=grass?A.soil*.7:A.soil;
 // Under power on packed clay, the rear tyres of a four-wheel drive
 // have a little less grip across the road. Count each rear wheel separately.
 const clayRear=spec.coupling&&!snow?(typeof type==='number'?+(type===CLAY):((type[2]===CLAY)+(type[3]===CLAY))/2):0;
 const digging=spec.coupling&&loose&&!input.racing&&!input.patrol&&!c.braking&&!hand&&u>4?dirtUnder(type)*p.throttle*clamp((Math.abs(c.slip)-DIG.from)/DIG.over,0,1):0;
 // A boss with driven rear wheels has the same tyres off the asphalt as the player, see fitted() in rivals.js: PULL and PLOUGH.
 const equal=!input.racing||!!spec.digs;
 const ploughs=loose&&equal&&!input.patrol&&!hand&&u>4?dirtUnder(type)*(spec.coupling?PLOUGH.awd:PLOUGH[spec.drive]):0;
 // On gravel and grass it does so only once the handbrake has thrown the tail out, until the car is straight again.
 p.thrown=!!spec.coupling&&!snow&&loose&&(p.thrown?Math.abs(c.slip)>.05&&u>2:!!hand&&Math.abs(c.slip)>.12&&u>4);
 // Front-wheel drive thrown round by the handbrake: until it is straight again he wants the front wheels to spin
 // and drag the nose out, also when the car already slides backwards.
 const pulls=spec.driver.fling&&!spec.coupling;
 p.flung=!!pulls&&!input.back&&(p.flung?length(u,w)>1&&Math.abs(Math.atan2(w,u))>.12:!!hand&&Math.abs(c.slip)>.12&&u>4);
 // He does not yank the lever and wait to see what happens: he looks `feel` seconds ahead at how far the tail will
 // be out and lets the rear wheels roll again before it is farther than he wants. That is `far`: `first` radians
 // at the pull and `more` for every second he keeps holding, so a short pull is a slide and only a long one turns
 // the car round. When the tail is to go nowhere, pulled straight, he keeps it behind the car.
 const swing=pulls&&spec.driver.swing,sliding=length(u,w)>2?Math.atan2(w,u):0,out=Math.abs(sliding);
 if(swing){
  const steered=input.wheel!=null?Math.abs(input.wheel)>.1:!!(+input.right- +input.left);
  if(!hand)p.lever=p.far=0;
  else{
   p.far=p.far?p.far+(steered?swing.more*dt:0):Math.min(out,1)+swing.first;
   const ahead=out+swing.feel*Math.sign(sliding)*clamp(p.ay/Math.max(4,length(u,w))-r,-3,3);
   const want=p.far>swing.over?1:clamp(1-(ahead-p.far)/swing.soft,0,1);
   p.lever+=clamp(want-p.lever,-dt/swing.time,dt/swing.time);
  }
 }
 p.alert=p.flung||swing&&hand&&out>.035&&u>4?1:Math.max(0,p.alert-dt/1.5); // and a moment longer, or the tail swings over to the other side
 // Four-wheel drive has another driver and another clutch on each surface. Thrown sideways on gravel is like snow.
 // `player` is another set of the three for a car that the player drives, see spec-sports.js.
 const hands=spec.coupling&&(!input.racing&&!input.patrol&&spec.coupling.player||spec.coupling),play=hands&&(snow||p.thrown?hands.snow:loose?hands.gravel:hands.dry);
 const speed=length(u,w);
 const {length:L,a,b,height:h}=M,m=M.kg;
 // What presses the car down beside its weight: the air, `press` times the weight at 200 km/h, and a made-up pull of `load` g.
 // No car of the game has either, see fizika.js. The tyres take it like weight, but the car gets no heavier to move.
 const down=A.press||A.load?m*G*((A.press||0)*u*u/3086+(A.load||0)):0,noseDown=A.pressFront??b/L,held=1+down/(m*G);
 // With his own gear lever (input.gear) the player has a brake that only brakes, and may use both
 // pedals at once. Otherwise the gearbox shifts by itself and the brake is also the way back.
 const clutch=clamp(((input.clutch||0)-.25)/.5,0,1);
 const manual=input.gear!=null;e.manual=manual;
 const rearOnly=spec.drive==='rear',able=!input.racing&&!input.patrol&&!input.grid&&input.rev==null&&+input.forward>BURN.pedal&&(!manual||input.gear>0&&!p.free)&&u>-1;
 const burns=able&&(rearOnly?+input.back>.3&&!hand:!!hand&&!input.back)&&speed<(p.burns?BURN.leave:BURN.enter);
 if(burns!==p.burns){p.burns=burns;p.dump=p.lock=false}
 c.braking=!!(burns||hand||(manual?input.back:(input.forward&&u<-.4&&!p.flung)||(input.back&&u>.4)));
 const wants=manual||burns?!!input.forward:!c.braking&&(input.forward||input.back);c.gas=wants&&!(manual&&!input.gear)?1:0;
 // Feet are not switches: the pedals travel, the brake pressure builds up.
 // A key asks for the whole pedal, the trigger of a gamepad for a part of it.
 const asked=+(manual?input.back:input.forward||input.back)||0;
 // Gas and handbrake together, also at a standstill: clutch down, revs up, ready for the way out.
 const poised=!manual&&!burns&&!!hand&&!!input.forward&&!input.back;
 // Held at the lights of a drag, `input.rev` is the pedal: the clutch is open and it only turns the engine.
 const revving=input.rev!=null;
 if(revving)p.start=null;
 const mu0=(muF+muR)/2,peakF=T.front*groundF.soft,peakR=T.rear*groundR.soft;
 const own=input.wheel!=null,turn=own?input.wheel:+input.right- +input.left,lock=Math.min(.61,L*mu0*G*held/Math.max(1,speed*speed)+peakF*spec.steering.past);
 const pressed=revving?input.rev:manual?(e.gear<0&&u<-7?0:+input.forward||0):poised?asked:wants?(input.back&&u<-7?0:asked):0;
 // The player's foot on a part of the throttle, see PART. On snow the engine breaks the tyres loose without this.
 const partly=pressed<1&&!!input.forward&&!input.back&&!c.braking&&!revving&&!poised&&!input.racing&&!input.patrol&&(spec.drive==='rear'||!!spec.coupling);
 const enters=snow||speed<4?0:clamp(((own?Math.abs(turn)*.61/lock:Math.abs(turn))-(own?PART.wheel:PART.turn))/.2,0,1);
 const push=partly?Math.max(p.drift*clamp((pressed-PART.hold)/PART.over,0,1),enters*clamp((pressed-PART.start)/PART.over,0,1)):0;
 p.push+=clamp(push-p.push,-dt/PART.rise,dt/PART.rise);
 const pedal=partly?pressed+(1-pressed)*p.push:pressed,meant=partly?1-(1-PART.least)*(1-pressed)/(1-PART.hold)*p.push:1;
 const lets=p.drift>.4&&!input.racing&&!input.patrol&&!c.braking&&!hand&&!input.back&&!revving&&!p.free;
 p.throttle+=clamp(pedal-p.throttle,-dt/(lets?FEATHER.off:.10),dt/.10);
 const icing=snow&&(typeof type==='number'?onIce(type):onIce(type[2])||onIce(type[3]));
 // The same for driven front wheels, only on gravel and packed clay without snow. The nose holds sideways as before.
 const clawing=spec.drive==='front'&&!spec.coupling&&!snow&&loose&&equal&&!input.patrol&&!c.braking&&!hand&&u>-1?PULL.nose*dirtUnder(type)*p.throttle:0;
 const biting=spec.drive==='rear'&&!spec.coupling&&(snow||loose)&&equal&&!input.patrol&&!c.braking&&!hand&&u>-1;
 const into=turn*c.slip<=.02?Math.min(1,Math.abs(own?turn*.61/lock:turn)):0,most=dt*.35/PULL.ease,digsIn=biting?icing?PULL.ice:snow?PULL.snow:PULL.push+(PULL.grass-PULL.push)*soil:0;
 p.pull+=clamp(digsIn*(1-(1-PULL.held)*into)-p.pull,-most,most);p.slack+=clamp(digsIn*PULL.slack*into-p.slack,-most,most);
 const pulled=biting?p.pull*p.throttle:0,slack=biting?p.slack*p.throttle:0;
 const felt=lets?Math.max(pedal,p.throttle):pedal; // what the car still gets of it
 const foot=burns?rearOnly?input.back*(1-BURN.turn*Math.min(1,Math.abs(turn))):0:c.braking&&asked&&!poised?asked:!wants&&!hand&&speed<.6?.35:0;
 // Sustained hard braking, for the player and on asphalt for his opponents alike (`firm`). A pedal tap or a pull on the
 // handbrake keeps the usual response, as does the patrol.
 const emergency=p.brake>=.95&&foot>=.75&&u>1.5&&!hand&&!burns&&(!input.racing||input.firm)&&!input.patrol&&input.abs!==false; // without ABS the wheels lock and nothing steadies the car
 p.brake+=clamp(foot-p.brake,-dt/.08,dt/.12);
 // How hard the driver has been asking lately decides when to change gear.
 // Hard round on the throttle for longer than a tap he wants the revs at once, so he changes down without waiting. With a real wheel only in a car with `kick`.
 const mine=!!play&&!input.racing&&!input.patrol,kick=play?.kick||KEYS.kick;
 const round=mine&&(!own||!!play.kick)&&!manual&&pedal>.9&&+input.forward>(own?0:.9)&&!input.back&&!c.braking&&!revving&&!poised&&Math.abs(turn)>(own?.35:.7)&&speed>5&&!p.ring;
 p.held=round?p.held+dt:0;const hard=round&&p.held>kick.held;
 const deep=clamp((p.held-KEYS.means[0])/KEYS.means[1],0,1);
 p.demand+=(pedal-p.demand)*(1-Math.exp(-dt/(pedal>p.demand?hard?.1:.45:1.3)));

 // Slowing down with the brake pedal he already wants the gear for the way out, see DOWN.
 const calm=!manual&&!clutch&&!revving&&!hand&&(!input.racing||input.firm)&&!input.patrol,slows=calm&&c.braking&&!!input.back&&p.brake>.15&&u>1;
 p.keep=slows?DOWN.keep:Math.max(0,p.keep-dt);

 // Steering. Lock is limited to a little past the grip peak, so it narrows with
 // speed. In a slide the castor turns the front wheels to where the car goes.
 const slipping=speed>1.5&&u>0?Math.atan2(w,u):0;
 // Rear-wheel drive on asphalt: steering in on the throttle asks for a slide or a doughnut with the engine singing.
 // `sings` is how much of it he asks for. At walking pace he lets the tail come further round than at speed.
 // Four-wheel drive cuts one only with an engine that can spin all four, `power` watts per kilo, on dry asphalt slower than
 // `enter` m/s with the wheel all the way round. `ring` is how much of it is on. It ends when he lets go or runs past `leave`.
 // The Torsen then sends the torque to the rear axle, `aft`, and only `front` Nm of it help the nose round.
 const spins=play?.burn;
 if(spins){
  const asks=felt>.8&&!c.braking&&!input.racing&&punch(spec)>spins.power&&(p.aft?(Math.abs(turn)>.35||own&&Math.abs(slipping)>.3)&&speed<spins.leave:Math.abs(turn)>.8&&speed<spins.enter);
  p.ring=clamp(p.ring+(asks?dt/spins.rise:-dt/.25),0,1);
 }else p.ring=0;
 const aft=p.ring>(p.aft?0:.5);if(aft!==p.aft){p.aft=aft;p.lock=false} // the engine meets the other axle through the clutch
 const holds=spec.drive==='rear'&&!own&&!input.racing&&!input.patrol&&!hand&&!c.braking&&!revving&&felt>.8&&Math.abs(turn)>.8;
 p.round=holds?Math.min(9,Math.max(0,p.round+Math.sign(turn)*r*dt)):Math.max(0,p.round-dt*8);
 p.entry=!holds&&p.round<.2||speed<RING.entry*.6?speed:p.entry;
 const tight=clamp((RING.entry-p.entry)/1.5,0,1),rings=clamp((p.round-RING.from)/RING.over,0,1)*tight;
 const keeper=spec.drive==='rear'&&!own&&!input.racing&&!input.patrol&&!snow&&!loose&&!hand&&!c.braking&&!revving&&felt>.8&&u>0&&speed>HOLD.under;
 p.long=!keeper||out<.1?0:clamp(p.long+(turn*slipping<0?out>HOLD.from||p.long?dt/HOLD.rise:0:turn?out>HOLD.angle*.85?0:-dt/HOLD.away:-dt/HOLD.stay),0,1);
 const keep=p.long*(1-tight*+holds)*clamp((speed-HOLD.under)/2,0,1);
 const burn=spins?p.ring?spins:null:spec.drive==='rear'&&!snow&&!loose&&felt>.3&&!c.braking&&spec.driver.burn||null;
 const sings=spins?p.ring:burn?clamp(Math.max(Math.abs(turn),own?Math.abs(slipping)*4:0)*1.6-.2,keep*HOLD.sings,1):0;
 const flips=spec.drive==='rear'&&!own&&!input.racing&&!input.patrol&&!hand&&!c.braking&&!revving&&u>-1&&speed>1&&felt>.3&&Math.abs(turn)>.7&&turn*slipping>.1;
 p.flip=flips&&speed<FLIP.under?Math.min(1,p.flip+dt):Math.max(0,p.flip-dt*4);
 const flip=flips?clamp((p.flip-FLIP.wait)/FLIP.rise,0,1)*clamp((Math.abs(slipping)-.1)/FLIP.far,0,1):0;
 p.again=!input.forward||hand?0:flip?FLIP.stay:turn?p.again:Math.max(0,p.again-dt);
 const angle=burn?burn.angle[1]+(burn.angle[0]+RING.angle*rings-burn.angle[1])*clamp((burn.ring+Math.max(p.again?FLIP.ring:0,RING.ring*rings)-speed)/4,0,1):0;
 // Rear- or four-wheel drive sideways, on any ground: from the pull at the handbrake until a moment after the slide, from one bend to the next, he keeps the engine
 // in its power. `drift` is what is left of that moment. The computer lifts off to catch a slide, so not in his car, nor in that of the police.
 // In a tight bend at walking pace the middle of the car goes sideways too, but its rear wheels roll or are pushed the other way. That is no slide.
 const drifter=(spec.drive==='rear'||spec.coupling)&&!input.racing&&!input.patrol&&speed>4,slides=drifter&&Math.min(Math.abs(slipping),Math.sign(slipping)*Math.atan2(w-b*r,Math.max(1,u)))>.16;
 // On ice the last quarter of the pedal lets the driven wheels run freer.
 // Use the actual pedal, before the part-throttle drift assist. Lifting restores the catch.
 const icy=snow&&drifter&&u>0&&input.forward&&!c.braking&&!revving&&!p.free&&!clutch
  &&(typeof type==='number'?onIce(type):onIce(type[2])&&onIce(type[3]));
 const iceGas=icy?clamp((pressed-.75)*4,0,1):0;
 const icePower=iceGas*clamp((e.rpm/E.limiter.cut-.48)/.34,0,1);
 // On grass let the driven wheels spin up under a heavy foot. Keep the usual
 // traction control with just two wheels on the verge or the car far sideways.
 const grassGas=grass&&input.forward&&!c.braking&&!revving&&!input.racing&&!input.patrol&&u>=0
  ?clamp((pressed-.65)/.35,0,1)*clamp((.55-out)/.35,0,1):0;
 p.drift=slides||drifter&&hand?1:Math.max(0,p.drift-dt/.9);
 const sung=!input.racing&&!input.patrol&&!c.braking&&!hand&&!revving&&!poised&&!input.back&&e.gear>=0;
 const allOut=sung&&(p.drift||p.flung||(spec.drive==='rear'||spec.coupling)&&Math.abs(slipping)>.1)?clamp((Math.abs(turn)-SING.turn[0])/(SING.turn[1]-SING.turn[0]),0,1)*clamp((pressed-SING.gas[0])/(SING.gas[1]-SING.gas[0]),0,1):0;
 p.sing+=clamp(allOut-p.sing,-dt/SING.rise,dt/SING.rise);p.even=hand?0:Math.max(p.sing,p.even-dt/SING.stay);
 const digs=p.drift&&Math.max(asked,pedal)>.5&&!!input.forward&&!input.back;
 // Four-wheel drive on snow: `hold` tells that the player wants the slide. It builds up while he steers into it
 // on the throttle and fades in `keep` seconds after he lets go, so a tap on a straight does not start one.
 // An `eager` car does not wait for the slide, and is calm again at once when he lets go before it has begun.
 // With a real wheel he countersteers himself, so there the angle tells, and it is over as soon as he is straight.
 if(play){
  const asks=felt>.3&&!c.braking&&(own?Math.abs(slipping)>.1:turn*slipping<(play.eager?Math.abs(turn)*play.eager:-.03)&&turn);
  p.hold+=clamp(asks*(play.power?clamp((punch(spec)-play.power[0])/(play.power[1]-play.power[0]),0,1):1)-p.hold,-dt/(own?.25:play.eager&&!turn&&Math.abs(slipping)<.25?.2:pedal>.3&&turn*slipping<=0?play.keep:.5),dt/(own?1:play.rise));
 }else p.hold=0;
 // The gear is too tall for the engine to spin four wheels: on keys or a gamepad he kicks the clutch. It is open for `kick.time` seconds,
 // the revs fly up and their momentum breaks the tyres loose. Only below `kick.under` of the fuel cut, and once in a slide.
 p.kick=hard?Math.max(0,p.kick-dt):0;if(p.hold<.3)p.kicked=false;if(hard)p.wait=Math.min(p.wait,.1);
 if(hard&&!own&&!p.kicked&&p.close===1&&!p.aft&&e.gear>=0&&!e.shift&&p.hold>.5&&turn*slipping<0&&Math.abs(slipping)<KEYS.foot[0]&&!(e.gear&&u/W.radius*B.ratios[e.gear-1]*B.final*RPM<E.limiter.cut*.82)&&e.rpm<E.limiter.cut*kick.under){p.kick=kick.time;p.kicked=true}
 p.peak=(spec.steering.feedbackPeak??T.front)*groundF.soft; // for the force in a real wheel
 // On snow he also feels how fast the tail is moving and meets it: no overshoot, no snap back.
 // On gravel and asphalt not under braking: there the wheels stay where he turns them.
 // The same once the handbrake has thrown a front-driven car round.
 const care=play?!(play.power&&c.braking)&&play:p.alert&&swing;
 const going=slipping+(burn?burn.feel*sings*clamp(p.ay/Math.max(4,speed)-r,-1,1)*clamp((Math.abs(slipping)-angle)/.2,0,1):0)+(care&&speed>4&&u>0?(care.feel+(spins?(spins.care-care.feel)*p.ring:0))*clamp(p.ay/speed-r,-1,1)*clamp(Math.abs(slipping)/.15,0,1):0);
 const beyond=Math.sign(slipping)*Math.max(0,going*Math.sign(slipping)-.055);
 const caught=clamp(beyond*(turn?spec.steering.castorHeld+(care?care.save*clamp((going*Math.sign(slipping)-.1-.2*p.hold)/.25,0,1):0):spec.steering.castor+(play?p.hold*(play.castor-spec.steering.castor):0)),-.6,.6);
 // Past that angle he unwinds the wheel and meets the tail before it comes round.
 const over=burn&&turn*slipping<0?sings*clamp((going*Math.sign(slipping)-angle)/burn.save,0,1):0;
 // A real wheel sets the angle of the front wheels, but for the little help of CATCH. With a key held only the foot of it helps. Thrown round on purpose, by the handbrake, there is none.
 const helped=spec.drive==='rear'&&(own||!!turn&&turn*slipping<0&&!input.patrol&&!(burn&&speed<9))&&!input.racing&&!hand&&speed>4&&u>0;
 const swings=helped?p.ay/speed-r:0,tail=slipping+CATCH.feel*clamp(swings,-1.5,1.5);
 const wide=helped&&tail*slipping>0?Math.max(0,Math.abs(tail)-CATCH.from[1]-(CATCH.from[0]-CATCH.from[1])*clamp((CATCH.ring-speed)/3,0,1)):0;
 const saved=1-(1-CATCH.least)*clamp(wide/CATCH.over,0,1)*clamp((Math.sign(tail)*swings-CATCH.runs[0])/(CATCH.runs[1]-CATCH.runs[0]),0,1);
 // AWD normally has extra automatic countersteer on snow. Ease it off near the limiter.
 const assist=turn*slipping<0?1-icePower*(spec.coupling?.85:.14):1;
 const target=own?clamp(turn*.61+Math.sign(tail)*Math.min(CATCH.most,wide*CATCH.steer),-.61,.61):clamp((turn*lock+caught*assist*(1-(burn?RING.free*rings*clamp((speed-5)/3,0,1):0)))*(1-over)+clamp(going,-.66,.66)*over,-.66,.66);
 const bend=-Math.sign(slipping),steady=slipping+bend*HOLD.turn*(HOLD.angle-out)-HOLD.feel*(r-p.ay/Math.max(4,speed)),kept=target+(clamp(steady,-.66,.66)-target)*(turn?0:keep);
 // As long as he holds the key the front wheels stay where he has put them: nothing turns them back or against the slide but his other key.
 // Without a slide they still follow `lock`, which narrows with speed. In a slide they do not come back at all.
 const way=Math.sign(turn),puts=!own&&!input.racing&&!input.patrol&&turn&&u>0;
 p.put=puts&&way===p.side?Math.abs(slipping)>.1&&turn*slipping<0?Math.max(p.put,lock):lock:lock;if(way!==p.side){p.side=way;p.spun=!!(spins||burn)&&speed<9}
 // A stick only part of the way over is still helped as before. Only in a doughnut, begun slower than 9 m/s, he plays with the wheel as before: it needs that to stay round.
 const rounds=burn&&p.spun?spins?sings:sings*clamp((10-speed)/2,0,1):0,aim=puts?target+way*clamp((Math.abs(turn)-.4)/.4,0,1)*(1-rounds)*Math.max(0,Math.abs(turn)*p.put-target*way):kept;
 c.steer+=(aim-c.steer)*(1-Math.exp(-dt*(own?25:turn?spec.steering.quick/(1+speed/45):spec.steering.quick*1.4)));

 // How much of the torque goes to the front axle. With a centre differential, `split`, it is always the same share, and
 // the engine turns with the mean of both axles. Otherwise one axle has it all and a clutch passes some on to the other.
 const centre=spec.coupling?.split,ahead=p.aft?0:burns&&!rearOnly?1:centre??(spec.drive==='front'?1:0),behind=1-ahead;
 const soft=governed(E.limiter),s=dt/SUB;
 const melts=snow||loose?0:p.heat;
 let heading=0,spinning=(ahead*p.wf+behind*p.wr)*W.radius-u;
 const area=.6*A.area*(1-(c.tow||0));if(c.tow)c.tow=0; // `tow`: the hole in the air behind another car, given anew every step of a race, see racecraft.js
 for(let step=0;step<SUB;step++){
  e.time+=s;
  // --- gearbox: which gear, and is the clutch closed
  const reverse=!manual&&input.back&&!burns&&!c.braking&&u<.5;
  if(manual)choose(spec,p,e,input,u);
  else if(reverse&&e.gear>=0&&u<.5){e.gear=-1;p.close=0;e.shift=0}
  else if(e.gear<0&&input.forward&&u>-.4){e.gear=0;p.close=0;e.shift=0}
  const ratio=(e.gear<0?-B.reverse:B.ratios[e.gear])*B.final;
  const axles=ahead*p.wf+behind*p.wr;let line=axles*ratio*RPM; // engine speed the wheels would dictate
  const full=p.demand>.80&&p.throttle>.9,sideways=Math.abs(slipping)>.16&&speed>4;
  if(e.shift>0){
   e.shift=Math.max(0,e.shift-s);p.close=0;
   if(!e.shift){p.wait=slows&&p.next<e.gear?DOWN.again:.35;e.gear=p.next;p.limit=p.cuts=0}
  }else{
   if(burns&&!manual&&e.gear>0){e.gear=0;p.dump=p.lock=false}
   if(burns&&!p.lock){if(e.rpm>E.launch[1]+(E.limiter.cut-E.launch[1])*BURN.revs)p.dump=true;else if(e.rpm<E.launch[0])p.dump=false}
   p.close=poised||p.kick||burns&&!p.dump?0:Math.min(1,p.close+s/B.bite);p.wait=Math.max(0,p.wait-s);
   const crawls=calm&&e.gear>0&&!sideways&&!p.drift&&!p.flung&&u>-1&&u/W.radius*B.final*RPM*B.ratios[0]<B.early*DOWN.first;
   if(burns);
   else if(crawls){p.next=0;e.shift=B.time*.8;p.limit=0}
   else if(!manual&&!clutch&&e.gear>=0&&!p.wait&&(u>1||p.flung)){
    const road=u/W.radius*B.final*RPM; // times a ratio: rpm without wheelspin
    // Flat out the driver runs into the fuel cut and holds it for a moment. While
    // drifting he stays in gear much longer. Otherwise he changes up early.
    // If the pull fades before the cut, he does not wait for it either.
    const taller=B.ratios[e.gear+1],faded=full&&!p.cuts&&p.ax<.4&&taller&&!sideways&&e.rpm>3800
     &&curve(E.torque,e.rpm*taller/B.ratios[e.gear])*taller>curve(E.torque,e.rpm)*B.ratios[e.gear];
    // In a slide held with four driven wheels, thrown round with two in front or burning rubber with two behind, he wants revs: he takes the
    // lower gear if the car is slow enough for it, also with the handbrake still up, and does not give it up again just because the wheels have run into the cut.
    const glides=full&&spec.drive==='rear'&&!own&&!snow&&!loose&&!input.racing&&!input.patrol&&!c.locked&&sideways&&rings<.3&&speed>HOLD.under,settles=keep>.3||glides;
    const tight=glides&&road*B.ratios[e.gear]>E.limiter.cut*HOLD.room&&e.rpm>E.limiter.cut*HOLD.near&&taller
     &&curve(E.torque,e.rpm*taller/B.ratios[e.gear])*taller*B.final/W.radius>HOLD.pull*G*spec.mass.kg;
    p.short=tight?p.short+s:glides?Math.max(0,p.short-s):0;
    const keen=full&&(p.hold>.5||hard&&Math.abs(slipping)>.06||p.flung||sings>.5&&(sideways||rings>.3)||grassGas>.8),low=E.limiter.cut*(settles?HOLD.gear:.82);
    const up=p.short>HOLD.cut||(full||p.drift?faded&&!keen&&!p.drift||p.cuts>1&&p.limit>(settles&&road*B.ratios[e.gear]>low?HOLD.cut:(keen||digs&&slides)&&road*B.ratios[e.gear]<low?rings>.5||p.sing>.5?Infinity:4:sideways||c.locked||road*B.ratios[e.gear]<E.limiter.cut*.75?1.6:E.limiter.hold)
     :e.rpm>(p.keep&&e.gear?E.limiter.cut*DOWN.most:B.early+(E.limiter.cut-600-B.early)*p.demand**2)&&(!c.braking)&&road*B.ratios[e.gear+1]>E.idle*1.45);
    const lower=e.gear>0?road*B.ratios[e.gear-1]:Infinity;
    const down=lower<(full?B.kick:B.lug*B.ratios[Math.max(0,e.gear-1)]/B.ratios[e.gear])&&!sideways||slows&&!sideways&&e.gear>1&&lower<B.kick||keen&&lower<low||digs&&slides&&(poised||road*B.ratios[e.gear]<E.limiter.cut*SLIDE.lugs)&&lower<E.limiter.cut*(settles?HOLD.gear*.9:SLIDE.tops);
    // Let road speed catch up with the spinning wheels before changing up.
    const spinningOnGrass=grassGas>.8&&road*B.ratios[e.gear]<E.limiter.cut*.86;
    if(up&&!poised&&!spinningOnGrass&&e.gear<B.ratios.length-1){p.next=e.gear+1;e.shift=B.time*(settles?HOLD.snap:1);p.limit=0}
    else if(down){p.next=e.gear-1;if(slows)while(p.next>1&&road*B.ratios[p.next-1]<B.kick)p.next--;e.shift=B.time*.8;p.limit=0}
   }
  }
  // --- fuel: hard cut in pulses at the limiter. The factory's diesel governor is `soft`: it holds the revs with
  // the same fuel on average, but evenly, so there is nothing to hear in beats. See tuning.js.
  p.since+=s;
  if(p.fuel){if(p.since>=E.limiter.off-1e-9){p.fuel=0;p.since=0;if(!soft)e.events.push([e.time,0])}}
  else if(e.rpm>=E.limiter.cut&&p.throttle>.5&&!e.shift&&p.since>=E.limiter.on-1e-9){p.fuel=1;p.since=0;p.cuts++;if(spec.id==='civic'&&!soft)e.lastCut=e.time;if(!soft)e.events.push([e.time,1])}
  const held=soft&&(p.fuel||p.cuts&&p.since<E.limiter.on),cut=soft?held:p.fuel;
  e.limiting=p.fuel===1||(p.since<E.limiter.on*2.5&&e.rpm>E.limiter.cut-120&&p.throttle>.5&&!e.shift);
  p.limit=e.limiting?p.limit+s:Math.max(0,p.limit-.25*s);if(!p.limit)p.cuts=p.fuel;
  // With the wheels spinning up he eases off. Steering into it means he wants the
  // slide: then much later, unless the angle grows too large.
  // Holding a slide with four driven wheels he keeps his foot down: `rev` m/s more, so the engine revs out.
  const D=play||spec.driver,free=(1+.26*iceGas)*meant*saved*(1-flip*(1-FLIP.least))*(p.flung?D.fling*(1+ground.soft)/2+Math.max(0,-u):
   sings?(D.slide+(burn.rev-D.slide)*sings+T.along*Math.abs(u)*1.2)*clamp(1-(Math.abs(slipping)-1)/.4,burn.floor,1):((turn?D.slide+(play?play.rev*p.hold:0):sideways?D.slide*.2:D.spin)+T.along*Math.abs(u)*1.2)*(1+ground.soft)/2*clamp(1.75-Math.abs(slipping)*2,.12+(digs?SLIDE.foot*clamp((SLIDE.far-Math.abs(slipping))/.25,0,1):0),1));
  // After revving far too high at the lights he has no feel for the wheels until they grip.
  const start=p.start,wild=start?.how==='red';
  const ease=wild||burns?1:1-D.ease*(1-grassGas)*clamp((Math.abs(spinning)-free)/(free*.5+.9),0,1);
  const least=deep&&!own&&!wild&&turn*slipping<0?deep*clamp((Math.abs(slipping)-.15)/.15,0,1)*(1-(1-KEYS.foot[2])*clamp((Math.abs(slipping)-KEYS.foot[0])/KEYS.foot[1],0,1)):0;
  p.ease+=(Math.max(ease,least,p.sing)-p.ease)*(1-Math.exp(-s/.03));
  const like=(free+SING.like*(free*.5+.9))/T.along,even=p.even*(1-least);
  // Pulling away he holds the revs and lets the clutch in, he does not let it scream.
  const apart=revving||(manual&&p.free)?1:clutch;
  const launching=!wild&&!burns&&!p.flung&&apart<1&&e.gear<1&&(line<E.launch[0]||start?.how==='green');
  const rise=e.rpm<E.idle+(E.limiter.cut+(soft?0:60)-E.idle)*p.throttle;
  const pull=(Z&&p.nose>0?p.feed:1)*(p.fuel&&!soft||e.shift?0:poised?p.throttle*clamp(((E.launch[1]+E.limiter.cut)/2-e.rpm)/400,0,1):revving?(rise?.25:.05)*Math.min(1,p.throttle*3):p.throttle*p.ease*(held?soft:1)*(launching?clamp((E.launch[1]+(start?.how==='green'?900:450)-e.rpm)/400,.3,1):1));
  // --- turbo: exhaust flow spins it up, slowly at low engine speed
  let air=1;
  if(E.spool){
   const fullBoost=curve(E.boost,e.rpm),goal=pull*fullBoost;
   const lag=goal>e.boost?curve(E.spool,e.rpm)*(e.boost>.35?.7:1):cut||e.shift?E.coast:.24;
   e.boost+=(goal-e.boost)*(1-Math.exp(-s/lag));
   // Smoke limit: without boost there is air for only part of the torque.
   air=E.breathe+(1-E.breathe)*Math.min(1,e.boost/Math.max(.05,fullBoost));
  }
  const made=pull*curve(E.torque,e.rpm)*air,loss=(E.friction[0]+E.friction[1]*e.rpm/1000)*(1-pull);
  e.load=pull*air;
  // Idle governor, also what keeps the engine alive while the clutch bites.
  const governor=clamp((E.idle-e.rpm)*.9,0,E.governor)*(p.fuel?0:1);
  // --- clutch and driven axle
  // Good revs: he lets in just as much clutch as keeps the driven tyres at the peak of their grip.
  // Too many: all of it at once. Either way he does not let the engine die.
  const dumped=start&&start.how!=='early'&&p.throttle>.5&&!e.shift&&e.gear===0;let bite=0;
  if(dumped&&!wild){
   const share=spec.coupling?1:(spec.drive==='front'?b*G-p.ax*h:a*G+p.ax*h)/L/G,best=Math.max(V0,Math.abs(u))*T.along*ground.soft*LAUNCH.slip*(spec.coupling?2.5:1);
   bite=(spec.coupling?mu0:spec.drive==='front'?muF*(1+clawing):muR*(1+pulled))*m*G*share*W.radius/(ratio*B.efficiency)*clamp(1+LAUNCH.touch*(1-spinning/best),.3,1.4);
  }
  // Thrown round he lets it bite only where the engine pulls, so it does not bog down.
  const bites=p.flung&&p.throttle>.5?E.launch[1]:E.launch[0];
  const cap=dumped?(wild?spec.coupling?Math.min(E.clutch,T.grip*m*G*W.radius/(ratio*B.efficiency)*LAUNCH.burnt):E.clutch:Math.min(E.clutch,bite))*clamp((e.rpm-E.launch[0])/(E.launch[1]-E.launch[0]),0,1)*(hand?0:1)*(1-apart):(e.gear<1&&!p.flung&&!burns?E.pullAway+(E.clutch-E.pullAway)*clamp((line-E.launch[0])/800,0,1):E.clutch)*(hand&&!burns&&(spec.drive==='rear'||centre!=null)?0:p.close)*(1-apart)*clamp(Math.max((e.rpm-bites)/(E.launch[1]-E.launch[0]),p.throttle>.5?(line-E.launch[0])/300:(line-E.idle*.95)/(E.idle*.35)),0,1);
  let we=e.rpm/RPM;
  const net=made+governor-loss;
  if(e.shift>0&&e.rpm>E.idle){ // rev match for the coming gear
   const match=Math.max(E.idle,axles*B.ratios[p.next]*B.final*RPM)/RPM;
   we+=(match-we)*(1-Math.exp(-s/.11));
  }
  if(cap<1)p.lock=false;
  // Closed, engine and wheels turn as one. Slipping, the clutch passes its friction
  // torque to both sides until their speeds meet, see below.
  let joint=p.lock?net:Math.sign(we-line/RPM)*cap;

  // --- loads: weight moves with the accelerations the body has felt
  const shift=m*p.ax*h/L,up=Z?p.nose:0,onFront=down*noseDown*(up?Math.max(0,1-up/Z.flat):1),Nf=up?m*G*.004:Math.max(m*G*(Z?.004:.08),m*G*b/L-shift+onFront),Nr=up?m*G+down-down*noseDown+onFront:Math.max(m*G*.08,m*G*a/L+shift+down*(1-noseDown));
  const side=Math.abs(m*p.ay*h/M.track),corner=(m*G+down)/4;
  // The laden outer tyre gains less grip than the unladen inner one loses.
  const dF=Math.min(Nf/2,side*S.frontRoll),dR=Math.min(Nr/2,side*(1-S.frontRoll));
  let gripF=muF*T.balance[0]*(1+T.loss-T.loss*(Nf*Nf/2+2*dF*dF)/(Nf*corner)),gripR=muR*T.balance[1]*(1+T.loss-T.loss*(Nr*Nr/2+2*dR*dR)/(Nr*corner));
  if(melts){const left=1-(1-BURN.left)*melts;if(rearOnly)gripR*=left;else gripF*=left}
  if(wild){if(spec.drive==='front'||spec.coupling)gripF*=LAUNCH.smoking;if(spec.drive==='rear'||spec.coupling)gripR*=LAUNCH.smoking}
  // --- slip of both axles; the angle builds up over a short rolling distance
  // A turned front wheel pushes sideways only once it rolls, or the car would creep sideways and backwards as it pulls away.
  const way=clamp(u/ROLLS,-1,1),fast=Math.max(V0,Math.abs(u));
  const pulling=spec.drive==='front'?joint*ratio/W.radius/(m*G)*(centre??1):0;
  const tug=spec.steering.torqueSteer*pulling*(.65+.35*Math.sin(p.way*1.1)+.5*Math.min(1,Math.abs(spinning)/3));
  const steer=c.steer+tug+(spec.steering.bent||0); // `bent`: a knocked arm or a flat tyre, see condition.js
  p.way+=u*s;
  const relax=1-Math.exp(-s*Math.max(V0,speed)/T.relax);
  p.af+=(Math.atan2(w+a*r,fast)-steer*way-p.af)*relax;
  p.ar+=(Math.atan2(w-b*r,fast)-p.ar)*relax;
  for(let i=0;i<2;i++){
   const rear=i===1,omega=rear?p.wr:p.wf,peak=rear?peakR:peakF,below=rear?groundR:groundF,N=rear?Nr:Nf,power=spec.drive===(rear?'rear':'front')||rear&&!!spec.coupling;
   const slid=(omega*W.radius-u)/fast/(T.along*below.soft),kx=even&&power&&slid>0?slid-even*Math.max(0,slid-like/fast/below.soft):slid,ky=Math.tan(clamp(rear?p.ar:p.af,-1.3,1.3))/peak;
   const q=length(kx,ky),k=(rear?gripR*(1+DIG.rear*digging):gripF*(1+DIG.front*digging))*N*(q>1e-6?hold(q,T.slide*Math.min(1.12,below.slide))/q:1.5);
   // An open differential passes on only what the unladen inner wheel can hold.
   const open=power&&kx*u>0?1-B.open*(rear?dR:dF)/(N/2):1;
   // ABS already limits wheel torque. Apply the extra longitudinal force only under pedal braking.
   const longitudinal=K.boost&&p.brake&&kx*u<0&&!hand?open*(1+K.boost*p.brake):digging&&kx*u>0?open*(1+DIG.push*digging):rear&&pulled&&kx>0?open*(1+pulled):!rear&&clawing&&kx>0?open*(1+clawing):open,out=TYRES[i];
   out.fx=k*kx*longitudinal;out.fy=-k*ky;out.stiff=k*longitudinal/(fast*T.along*below.soft)*W.radius*(kx<slid?kx/slid:1);
  }
  const f=TYRES[0],q=TYRES[1];let ridge=0;const tail=spec.coupling?PLOUGH.tails:spec.drive==='front'?1:PLOUGH.tail;
  if(clayRear&&u>0&&joint>0)q.fy*=1-.035*clayRear*p.throttle;
  if(slack&&u>0)q.fy*=1-slack;
  if(icePower)q.fy*=1-.32*icePower*clamp(((p.wr*W.radius-u)/fast-.16)/.35,0,1);
  if(ploughs){
   const front=Math.abs(p.af)/peakF,rear=Math.abs(p.ar)/peakR;
   ridge=ploughs*clamp(((spec.drive==='front'&&!spec.coupling?front:Math.min(front,rear))-PLOUGH.from)/PLOUGH.over,0,1);
  }
  // --- wheels. Solved implicitly, the tyre is far stiffer than the time step.
  // A closed clutch ties the engine's inertia to both axles, to each by its share, so they are solved together.
  const mass=p.lock?E.inertia*ratio*ratio:0,both=mass*ahead*behind;
  const Jf=W.inertia*2+mass*ahead*ahead+s*f.stiff*W.radius,Jr=W.inertia*2+mass*behind*behind+s*q.stiff*W.radius,det=Jf*Jr-both*both;
  // Friction only brings the two sides together. All of it for a whole step would throw the light wheels past the engine and
  // tear them back in the next one, and a car would pull away by luck: it gives no more than makes them meet in this step.
  let met=false;
  if(!p.lock&&cap&&!(e.shift>0)){
   const tf=-f.fx*W.radius,tr=-q.fx*W.radius,gap=we+s*net/E.inertia-line/RPM-ratio*(ahead*spun(s,Jr,tf,both,tr,det)+behind*spun(s,Jf,tr,both,tf,det)),way=Math.sign(gap);
   joint=clamp(gap/(ratio*(ahead*spun(s,Jr,ahead,both,behind,det)+behind*spun(s,Jf,behind,both,ahead,det))*through(way,ratio,axles,B.efficiency)*way+s/E.inertia),-cap,cap);met=Math.abs(joint)<cap;
  }
  const given=through(joint,ratio,axles,B.efficiency);
  p.nmF=given*ahead;p.nmR=given*behind; // what each axle gets, for the tests
  const pushF=given*ahead-f.fx*W.radius,pushR=given*behind-q.fx*W.radius,of=p.wf+spun(s,Jr,pushF,both,pushR,det),or=p.wr+spun(s,Jf,pushR,both,pushF,det);
  // ABS, one channel per axle. Below walking pace it leaves the brakes alone.
  p.absOn=Math.max(0,p.absOn-s);
  const press=p.brake*K.force*W.radius;
  let stopF=press*K.front,stopR=hand?K.hand*W.radius*(swing?p.lever:1):burns?0:press*(1-K.front);
  for(let i=0;i<(hand?1:2);i++){
   const rear=i===1,request=rear?stopR:stopF,below=rear?groundR:groundF;let bled=rear?p.absR:p.absF,stop=request;
   if(!request||input.abs===false||burns||p.brake<.02||speed<1.5)bled=1;
   else{
    // The balance set in the workshop: the axle that brakes more may slip more, so it has less left for the bend.
    const side=((rear?p.ar:p.af)/(rear?peakR:peakF))**2,share=1+(rear?-1:1)*BIAS*(K.shift||0);
    if(emergency){
     // Predict slip from the speed without braking and the response to one Nm.
     // Keep the front braking in a bend, ease off the rear earlier for lateral grip.
     const most=rear?.97*Math.sqrt(clamp(1-2*side,.01,1)):Math.sqrt(clamp(1-.35*side,.75,1));
     const target=(u-fast*T.along*below.soft*most*share)/W.radius;
     stop=clamp(((rear?or:of)-target)/(rear?spun(s,Jf,1,both,0,det):spun(s,Jr,1,both,0,det)),0,request);
     if(stop<request)p.absOn=.12;
     bled=stop/request;
    }else{
     // Under normal braking bleed pressure as the wheel slows and rebuild it as it recovers.
     const omega=rear?p.wr:p.wf,lag=(Math.abs(u)-Math.max(0,omega*Math.sign(u))*W.radius)/fast/(T.along*below.soft);
     const most=Math.sqrt(clamp(1-side*(rear?1.3:.6),rear?.08:.2,1))*(rear?.9:1)*share;
     if(lag>most*1.1){bled=Math.max(.04,bled-s*18*Math.min(3,lag/most));p.absOn=.12}
     else if(lag<most*.95)bled=Math.min(1,bled+s*7);
     stop=request*bled;
    }
   }
   if(rear){p.absR=bled;stopR=stop}else{p.absF=bled;stopF=stop}
  }
  const bf=stopF*Math.sign(of),br=stopR*Math.sign(or),lessF=spun(s,Jr,bf,both,br,det),lessR=spun(s,Jf,br,both,bf,det);
  p.wf=stopF&&Math.abs(of)<=Math.abs(lessF)?0:of-lessF;p.wr=stopR&&Math.abs(or)<=Math.abs(lessR)?0:or-lessR;
  // Four-wheel drive: the clutch to the rear axle closes on the throttle, opens for the brakes and the
  // handbrake, and carries torque from the faster axle to the slower one. Solved implicitly as well.
  if(spec.coupling){
   // A centre differential has no such clutch: it always drives both axles, only the brakes and the handbrake free them.
   // It also lets go as the rear tyres near their sideways limit, or the throttle would throw the tail out.
   // On snow it stays closed far into a slide (`play`), and there the throttle steers the car.
   const H=spec.coupling,first=play?.calm??H.calm,calm=play?first+(play.deep-first)*p.hold:first,most=p.aft||centre!=null&&!hand&&!c.braking?1:centre==null&&p.throttle>.05&&!c.braking?clamp((calm-Math.abs(p.ar)/peakR)/calm*1.5,0,1):0;
   p.joined+=clamp(most-p.joined,-s*3/H.time,s/H.time);
   if(p.joined){
    // While the player holds a slide the rear axle is geared to run `lead` faster than the front one. Then it
    // gets most of the torque and the front tyres keep their grip for steering. It fades by `far` radians.
    const lead=play&&!p.aft?1+play.lead*p.hold*clamp((play.far-Math.abs(slipping))/.2,0,1):1;
    // The friction of a centre differential grows with the torque in it, by `bias`: that much more it can send to the axle that grips.
    const can=p.aft?spins.front:centre!=null?(H.preload+H.bias*Math.abs(given))*p.joined:H.most*p.joined;
    const front=-spun(s,Jr,-lead,both,1,det),back=spun(s,Jf,1,both,-lead,det),torque=clamp((p.wf*lead-p.wr)/(1/(H.gain*p.joined)+front*lead+back),-can,can);
    p.wf-=torque*front;p.wr+=torque*back;p.nmF-=torque*lead;p.nmR+=torque;
   }
  }
  if(Math.abs(p.wf)>400)p.wf=400*Math.sign(p.wf);
  if(Math.abs(p.wr)>400)p.wr=400*Math.sign(p.wr);
  const turns=ahead*p.wf+behind*p.wr;spinning=turns*W.radius-u;
  line=turns*ratio;
  if(p.lock){
   // More than the clutch can hold, as after a sudden wheel lock: it slips again.
   if(Math.abs(net-E.inertia*(line-we)/s)>cap*1.02)p.lock=false;else we=line;
  }
  if(start&&((start.left-=s)<=0||!wild&&(p.lock||e.gear!==0||e.shift)))p.start=null;
  if(revving){
   // Without a load an engine is too quick for a finger on a key, so he feeds it in gently.
   const span=(E.limiter.cut-E.idle)/RPM;
   if((soft||!p.fuel)&&rise)we+=span*s/LAUNCH.up;else we=Math.max(E.idle/RPM,we-span*s/LAUNCH.down);
  }else if(!p.lock&&!(e.shift>0)){
   const before=we-line;we+=s*(net-joint)/E.inertia;
   if(cap>=1&&((we-line)*before<=0||met)){we=line;p.lock=true}
  }
  // A high-overlap cam catches quickly and coasts down in the pauses.
  if(E.cam&&!p.lock&&!e.shift&&p.throttle<.08&&Math.abs(u)<.5&&we*RPM<1120){
   const phase=e.time*3.25+.035*Math.sin(e.time*7),cycle=phase%1,x=cycle<.26?cycle/.26:(1-cycle)/.74;
   const target=E.idle+118*(2*x*x*(3-2*x)-1)+19*Math.sin(phase*3.33);
   we+=(target/RPM-we)*(1-Math.exp(-s*74));
  }
  e.rpm=clamp(we*RPM,E.idle*.6,E.limiter.cut+350);

  // --- the car itself
  const cs=Math.cos(steer),sn=Math.sin(steer),v=length(u,w),i=v>.02?1/v:0;
  const rolling=A.roll*rolls*m*G*Math.min(1,v),plough=soil?m*v*soilDrag*soil:0,resist=(rolling+area*v*v+plough)*i;
  // The side in the softer ground is held back and draws the car over to it, see VERGE. On the brakes the tyres of the
  // other side hold more and draw it the opposite way, so then only a little of it is left.
  const drawn=tugs||sink?VERGE.pull*mu0*(rolling*tugs/rolls+m*Math.min(v,VERGE.fast)*A.soil*sink)*u*i*M.track/2*(1-.95*p.brake):0;
  const lean=ridge*(f.fy*cs+q.fy); // across the way the car goes, so it bends the way and takes no speed
  const X=f.fx*cs-f.fy*sn+q.fx-resist*u-lean*w*i,Y=f.fy*cs+f.fx*sn+q.fy-resist*w+lean*u*i;
  const ax=X/m,ay=Y/m;
  u+=s*(ax+w*r-G*slope/length(1,slope)*Math.min(1,v*2+(c.gas?1:0)));
  w+=s*(ay-u*r);
  // At a stand the locked tyres stick to the road, as long as they carry more than the spinning ones push.
  if(burns&&Math.abs(u)<.35&&(rearOnly?!p.wf&&Math.abs(q.fx)<gripF*Nf*.9:!p.wr&&Math.abs(f.fx)<gripR*Nr*.9))u*=Math.exp(-s*25);
  p.heat=clamp(p.heat+(burns&&Math.abs(spinning)>2?s/BURN.melts:-s/BURN.cools),0,1);
  // Stability control: look .18 s ahead at rear slip. Moving up to 38% of
  // front braking from the inner to the outer wheel produces a restoring moment.
  const bias=emergency?clamp((p.ar+.18*(p.ay*i-r))/peakR,-1,1)*p.brake:0;
  const steady=bias*Math.max(0,-f.fx)*M.track*.38;
  r+=s*(a*(f.fy*cs*(1+ridge)+f.fx*sn)-b*q.fy*(1+ridge*tail)+drawn+steady)/M.yaw;
  if(Z){
   // The front wheel off the ground: the push of the rear tyre lifts the body about the rear axle, its weight and the air on the shield bring it
   // down. The rider feeds the throttle, and past the angle he wants the rear brake, so that it stays there. Without his pull it hardly rises.
   let hoist=false;const tip=p.nose,cosT=Math.cos(tip),sinT=Math.sin(tip),lever=b*cosT-h*sinT,tall=h*cosT+b*sinT,turns=M.yaw*.8+m*(b*b+h*h);
   const weight=m*G*lever+onFront*L,most=Math.atan2(b,h),want=(lifts||(hoist=!hand&&!c.braking&&e.gear>=0&&e.gear<Z.gears&&p.throttle>.85&&input.forward>.85&&Math.abs(c.steer)<Z.straight))&&u>-.5?most*(lifts?Z.hold:Z.alone):.02;
   const tug=(lifts||hoist)&&p.throttle>.5?Z.pull*m*G*clamp((want-tip)/.2,0,1):0;
   const asks=turns*(Z.firm*(want-tip)-Z.calm*p.noseRate),force=(weight-tug*tall+asks)/tall+resist*u;
   const gives=Math.max(1,curve(E.torque,e.rpm)*Math.abs(ratio)*B.efficiency/W.radius);
   p.feed+=(clamp(force/gives,0,1)-p.feed)*(1-Math.exp(-s/.02));
   const stops=tip>want+.03?clamp(-asks/tall,0,m*G*.8):0;
   const turning=(q.fx-stops)*tall+tug*tall-weight;
   if(tip>0||turning>0&&e.gear>=0&&u>-.5){
    p.noseRate+=s*turning/turns;p.nose=tip+s*p.noseRate;
    if(stops&&u>1)u-=s*stops/m;
    if(p.nose<=0){p.nose=p.noseRate=0;p.feed=1}
   }else{p.noseRate=0;p.feed=1}
   // On one wheel he steers by leaning.
   if(p.nose>0){const lean=clamp(u*c.steer/L,-Z.turn*G/Math.max(u,3),Z.turn*G/Math.max(u,3));r+=s*((lean-r)*9*clamp(p.nose/.05,0,1)+b*q.fy/M.yaw)}
   // On the brakes the light rear wheel would step out at the first touch of the bars. The rider holds the scooter in line with
   // his weight and turns it no faster than the tyres can follow. The handbrake still throws the tail out.
   else if(p.brake>.05&&!hand&&u>1){
    const most=Z.steady*(muF+muR)/2*G*held/u,goal=clamp(u*c.steer/L,-most,most)+5*Math.atan2(w,u);
    r+=(goal-r)*(1-Math.exp(-s*Z.hands*Math.min(1,p.brake*3)));
   }
   p.body.nose=p.nose;
  }
  // Springs and dampers pass the weight on with a short delay.
  const settle=1-Math.exp(-s/S.delay);p.ax+=(ax-p.ax)*settle;p.ay+=(ay-p.ay)*settle;
  // At parking speed the tyres roll without sliding.
  const crawl=clamp(1-(v-.6)/2.2,0,1)*(Math.abs(spinning)>2.5?.15:1);
  if(crawl){
   const k=1-Math.exp(-s*14*crawl);
   r+=(u*Math.tan(c.steer)/L-r)*k;w+=(b*r-w)*k;
  }
  r*=Math.exp(-s*spec.steering.steady);
  heading+=r*s;
  // --- body on its springs: leans outwards, squats and dives
  const z=p.body,o=2*Math.PI*S.hz;
  p.rollRate+=s*(o*o*(-clamp(p.ay,-12,12)*S.roll-z.roll)-2*S.damp*o*p.rollRate);z.roll+=s*p.rollRate;
  p.pitchRate+=s*(o*o*(clamp(p.ax,-12,8)*S.pitch-z.pitch)-2*S.damp*o*p.pitchRate);z.pitch+=s*p.pitchRate;
 }
 if(!wants&&length(u,w)<.06){u=w=r=0;p.wf=p.wr=p.af=p.ar=0}
 if(!Number.isFinite(u)||!Number.isFinite(w)||!Number.isFinite(r))u=w=r=0;
 const total=length(u,w),sign=u<0?-1:1;
 c.speed=p.v=sign*total;c.slip=total>.04?Math.atan(w/(Math.abs(u)<1e-4?sign*1e-4:u)):0;c.turn=r;
 // For the wheels, tyre marks and squeal: surface speed of the driven wheels, or
 // minus the car's own speed while the handbrake holds the rear ones.
 const first=p.aft||centre!=null?p.wf*W.radius-u:spinning; // with four driven wheels these are the front ones, also while `aft`
 c.spin=burns?Math.abs(spinning)>.35?spinning:0:hand?-c.speed*(swing?1-clamp(p.wr*W.radius/(u||1),0,1):1):wants&&Math.abs(first)>.35?first:0;
 const rear=spec.coupling&&(c.spin||p.aft)&&!hand?p.wr*W.radius-u:0;c.spinRear=burns?-c.speed:Math.abs(rear)>.35?rear:0;c.burns=burns&&c.spin>1; // the axle behind, with four-wheel drive
 // How far past the peak the tyres work, which is what squeals.
 const stuck=input.abs===false&&p.brake>.1&&u>1&&Math.min(p.wf,p.wr)*W.radius<u*.5; // a wheel locked by the pedal
 c.scrub=c.burns&&!loose&&!snow?clamp(spinning/8,0,.8):total<1?0:clamp(Math.max(Math.abs(p.af)/peakF,Math.abs(p.ar)/peakR,c.gas?Math.abs(spinning)/Math.max(V0,total)/T.along*.6:0,p.brake>.8?.9:0,hand||stuck?1.6:0)-.8,0,1);
 c.abs=p.absOn>0&&total>1.5;
 e.throttle=p.throttle;e.cutting=!!p.fuel&&!soft;
 if(e.events.length>64)e.events.splice(0,e.events.length-64);
 return heading;
}
