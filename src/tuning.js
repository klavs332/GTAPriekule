import {clamp} from './height.js';
import {curve} from './dynamics.js';
import {piped,blower} from './engine-sound.js';
export {piped};
// What the workshops do to a car. A tune is {turbo,sprauslas,ecu}: two parts that
// are fitted or not, and the percentage of the last remap; the V8 takes {kompresors} instead of the
// diesel parts. Every percentage is added to the engine torque itself,
// so power, acceleration and the dyno all follow from it.
// Every `price` here is what it costs on a weak car. A stronger one pays more, see priceOf(): only the parts
// that go on a few cars alone (`only`) cost the same always.
// The prices follow what a part saves on 3.7 km of asphalt and three laps of clay together: some 2.5 to 4.5 s for every
// 1000 euros, measured with simulated drivers. The chip gives more, its price is spoken in Marta's recorded line.
export const parts={turbo:{gain:.07,price:600,diesel:true},sprauslas:{gain:.05,price:480,diesel:true},
 // The bigger parts take the place of the ones above, their gains do not add up. A hybrid turbo
 // wakes later and gives more. The V8 has no turbo: its supercharger counts as the big blower.
 hibrids:{gain:.12,price:1100,diesel:true,instead:'turbo'},lielsprauslas:{gain:.09,price:900,instead:'sprauslas'},
 // The straight pipe: louder, and `ps` horsepower more while it is on. With the quiet one back they are gone.
 izputejs:{gain:0,ps:8,price:500},
 // The open air filter: `ps` horsepower more, whatever the car. A petrol engine is heard breathing through it (`konuss` in its sound).
 // The camshaft: idle, limiter and on the M5 the torque as well are `sadale` in the car's spec.
 sadale:{gain:0,price:1800,only:['c5','m5e60']},
 konuss:{gain:0,ps:5,price:250},
 // The supercharger of the V8s: the factory's on the Mercedes, a tuner's kit on the 540i. Boost, lag and weight are in specs.js.
 kompresors:{gain:.38,price:4500,only:['cls500','e39']},
 // Four-wheel drive adds grip when pulling away, not power. The figures are in spec-golf.js.
 pilnpiedzina:{gain:0,price:2500,only:['bora']},
 // The Golf R32 has it from the factory. This keeps the Haldex closed all the time, half of the torque to each axle.
 blokets:{gain:0,price:600,only:['golf','bora']},
 // Off with the weight: `kg` each, they add up. Only the turbo workshop does it, and the suspension below.
 salons:{gain:0,price:400,kg:45},kausi:{gain:0,price:350,kg:30},stikli:{gain:0,price:250,kg:20},karbons:{gain:0,price:350,kg:25},
 kluci:{gain:0,price:180,braking:6},bremzuDiski:{gain:0,price:300,braking:10},
 // The adjustable brake balance: the driver sets `balansa`, percentage points of the brakes moved to the front, minus to the rear.
 balanss:{gain:0,price:350},
 // Suspension: how many times the factory's `roll`, `pitch` and `delay` of the weight are left, how many metres the
 // centre of mass comes down (`low`), and what the tyres gain on asphalt as they stand upright in a bend (`grip`)
 // and on gravel and clay as they stay pressed to the bumps (`loose`). Grass and winter are left alone.
 // `boss` is all that a boss of the career gets of it, on asphalt alone: balance.js was made with that.
 atsperes:{gain:0,price:400,ride:{roll:.8,pitch:.85,delay:.9,low:.02,grip:1.02,loose:1.015,boss:1.01}},
 amortizatori:{gain:0,price:1000,instead:'atsperes',ride:{roll:.62,pitch:.7,delay:.75,low:.035,grip:1.05,loose:1.04,boss:1.03}},
 // The anti-roll bars are adjustable as well: `sanslide` is which end slides first, plus the front, minus the rear, see bars().
 stabilizatori:{gain:0,price:400,ride:{roll:.75,pitch:1,delay:.95,low:0,grip:1.02,loose:1.01,boss:1.01}}};
/** How many percentage points the brake balance can be moved either way. */
export const BALANCE=10;
/** The balance of this car as it is set, 0 as from the factory or without the part. */
export const balance=t=>t?.balanss?clamp(Math.round(t.balansa||0),-BALANCE,BALANCE):0;
/** How far the anti-roll bars can be set either way, and the share of its grip across the road that one step takes from one axle and gives to the other. An estimate, set by measuring. */
export const BARS=10,BAR=.003;
/** The anti-roll bars of this car as they are set, 0 even or without the part. */
export const bars=t=>t?.stabilizatori?clamp(Math.round(t.sanslide||0),-BARS,BARS):0;
/** The parts of the categories of the turbo workshop beside its motors, in the order of the counter. */
export const brakeParts=Object.keys(parts).filter(p=>parts[p].braking);
export const braking=t=>brakeParts.reduce((sum,p)=>sum+(t?.[p]?parts[p].braking:0),0);
export const lighter=Object.keys(parts).filter(p=>parts[p].kg),rides=Object.keys(parts).filter(p=>parts[p].ride);
/** Kilos taken out of this car. */
export const shed=t=>lighter.reduce((sum,p)=>sum+(t?.[p]?parts[p].kg:0),0);
/**
 * A tyre that is pressed down less holds more for each kilo it carries. So with the weight parts a car of `kg` grips this many
 * times better on asphalt, gravel and clay, the more the lighter it was. Without it a lighter car only pulls and stops the same
 * or, with front drive on clay, even loses time. The power is an estimate, set by lap times. Opponents, `rival` in their tune, do not get it: they are matched to the player's car and balance.js was made without it.
 */
export const LIGHT=.25;
export const nimble=(kg,t)=>(kg/(kg-shed(t)))**LIGHT;
/** What the suspension fitted does in all, 1 and 0 for the factory one. A bigger part counts alone. */
export function ride(t){
 const r={roll:1,pitch:1,delay:1,low:0,grip:1,loose:1,boss:1};
 for(const p of rides)if(t?.[p]&&!rides.some(q=>parts[q].instead===p&&t[q])){const n=parts[p].ride;r.low+=n.low;for(const k of ['roll','pitch','delay','grip','loose','boss'])r[k]*=n[k]}
 return r;
}
/**
 * The tyres of “Ašās riepas”: how many times more than the factory ones they hold on asphalt, gravel and
 * grass, or under snow also pond ice, clay and ploughed ice. How much sooner the car stops and how much
 * faster it corners follows from that in dynamics.js. A summer set is worn or waits on the shelf, the
 * studded one goes on by itself in winter, when no summer set does anything.
 */
export const tyres={
 sporta:{price:1200,dry:[1.08,1.04,1]},
 trases:{price:1500,dry:[1.16,1,1]}, // semi-slicks: hardly any tread for loose ground
 radzes:{price:900,snow:[1.2,1.2,1.2,1.4,1.2,1.8]}
};
/** Does this part go on this car? The workshops show nothing else. */
// `diesel` parts go on every turbo engine, the petrol S4, TT and Passat as well: only the V8s and the V10 have no turbo to change.
export const fits=(kind,part)=>kind in tanks&&(!parts[part].only||parts[part].only.includes(kind))&&!(parts[part].diesel&&['cls500','e39','m5e60'].includes(kind));
/** A part that has to be there first: the lock of a Haldex wants the 4Motion, which the Golf R32 has from the factory. */
export const wants=(id,item)=>item==='blokets'&&fits(id,'pilnpiedzina')?'pilnpiedzina':undefined;
// `high` is the most there is, in the cars of the bosses. Gatis himself gives a `whole` engine a sure and good figure; the
// sicker it is, the lower and wider the range, down to `worst`. See remapRange() in condition.js.
export const remap={price:450,low:1,high:15,whole:[8,14],worst:[1,10]};
/** Stage 2 at Gatis': the figure within the range is pure luck, and it takes the place of the Stage 1 remap. */
export const stage2={price:1200,low:30,high:45,whole:[38,44],worst:[30,40]};
/** What this car still needs before Gatis writes a Stage 2; an empty list means it is ready. */
export const missing=(kind,t)=>[fits(kind,'kompresors')?'kompresors':fits(kind,'hibrids')?'hibrids':'sadale','lielsprauslas'].filter(p=>!t?.[p]);
/** Is there no point in this part, as it or a bigger one in its place is fitted? */
export const covered=(t,part)=>!!t[part]||Object.keys(parts).some(p=>parts[p].instead===part&&t[p]);
/** The program in the engine computer in per cent, whichever stage it is. */
export const program=t=>t.stage2||t.ecu||0;
// How much richer than the factory a program is, 1 = the keenest Stage 1.
const keen=t=>t.stage2?1+(t.stage2-stage2.low)/60:(t.ecu||0)/remap.high;
/**
 * What Gatis writes into the program besides power, the first one when nobody has chosen: flames after lifting off
 * (`liesmas`) or the fuel cut hard at the red line (`hardcut`) in a petrol car, the hard cut or the
 * factory's even limiter (`gluds`) in a diesel. The choice stays with the car, in `raksturs`.
 */
export const characters=spec=>spec?.engine.fuel==='petrol'?['liesmas','hardcut']:['hardcut','gluds'];
/** What this car has of it, null without a program. */
export const characterOf=(spec,t)=>!spec||!t||!program(t)?null:characters(spec).includes(t.raksturs)?t.raksturs:characters(spec)[0];
// Without the hard cut the fuel is eased off evenly. With it a petrol car's driver holds the beats as long as a diesel's.
const limiter=(spec,t)=>(spec.id==='civic'&&program(t)||characterOf(spec,t)==='hardcut')?{...spec.engine.limiter,hold:Math.max(.15,spec.engine.limiter.hold)}:{...spec.engine.limiter,soft:true};
export const stock=()=>({turbo:false,sprauslas:false,ecu:0,sadale:false,izputejs:false,klusais:false,konuss:false,pilnpiedzina:false,blokets:false,kompresors:false,hibrids:false,lielsprauslas:false,stage2:0,raksturs:null,
 ...Object.fromEntries([...lighter,...rides,...brakeParts].map(p=>[p,false])),
 balanss:false,balansa:0,sanslide:0,sporta:false,trases:false,radzes:false,riepas:null}); // the sets he owns, and the summer one that is on
const factory=new WeakMap(),stockPs=spec=>{if(!factory.has(spec))factory.set(spec,peak(spec).ps);return factory.get(spec)};
/** The coilovers: only the height of the car, see career.js. */
export const coilovers={price:200};
/** Up to this much horsepower from the factory a car pays the plain prices: all three first cars do. */
export const PLAIN=90;
/** How many times dearer the parts of this car are, in proportion to its power from the factory. Never less than once. */
export const dearness=spec=>Math.max(1,stockPs(spec)/PLAIN);
/** Euros for `item`, one of parts, tyres, remap, stage2 or coilovers, on this car: round figures, whatever is fitted already. */
export const priceOf=(spec,item)=>{
 if(item.only)return item.price;
 const euro=item.price*dearness(spec),step=euro<1000?10:50;return Math.round(euro/step)*step;
};
/** Added power as a share: .07 + .05 + a Stage 1 remap, .27 at the very most.
 *  The open filter and the straight pipe add horsepower, so their share depends on the car: leave out `spec` and they are not counted.
 *  With the bigger parts .12 + .09 + Stage 2, up to .66; the V8 .38 + .09 + Stage 2, up to .92. */
export const turboGain=(spec,t)=>spec?.id==='civic'?(t.hibrids?2.14:t.turbo?.85:0):(t.hibrids?parts.hibrids.gain:t.turbo?parts.turbo.gain:0);
const camGain=(t,spec)=>t.sadale&&spec?.sadale?.gain||0;
export const gain=(t,spec)=>camGain(t,spec)+(spec?((t.konuss?parts.konuss.ps:0)+(piped(t)?parts.izputejs.ps:0))/stockPs(spec):0)+turboGain(spec,t)+(t.lielsprauslas?parts.lielsprauslas.gain:t.sprauslas?parts.sprauslas.gain:0)+(t.kompresors?parts.kompresors.gain:0)
 +(t.stage2?clamp(t.stage2,0,stage2.high):clamp(t.ecu||0,0,remap.high))/100;

/** What changes in a spec with the 4Motion fitted, `locked` or not: `coupling` is what dynamics.js looks for. */
function fourWheels(spec,locked){
 const H=spec.haldex,M=spec.mass;
 return {coupling:locked?{...H,...H.locked}:H,mass:{...M,kg:M.kg+H.kg,a:M.a+H.back,b:M.b-H.back,yaw:M.yaw+H.yaw},
  gearbox:{...spec.gearbox,efficiency:H.efficiency},steering:{...spec.steering,torqueSteer:spec.steering.torqueSteer*H.torqueSteer}};
}
/** Rims an inch bigger or smaller each step in a tyre of the same height outside, how many steps either way. */
export const INCHES=2;
const made=new Map();
// Asked for in every step of the drive, so the last answer for a tune waits with all it was made of.
const ASKED=['straujupite','sadale','diski','turbo','sprauslas','ecu','pilnpiedzina','blokets','kompresors','hibrids','lielsprauslas','konuss','izputejs','klusais','stage2','riepas','radzes','raksturs','balanss','balansa','sanslide','rival',...lighter,...rides,...brakeParts],answers=new WeakMap();
/** The spec of this very car. The same tune gives the same object, so it can be compared. */
export function tuned(spec,t,empty=false){
 const last=answers.get(t);
 if(last&&last.spec===spec&&last.empty===empty){let i=0;while(i<ASKED.length&&t[ASKED[i]]===last.had[i])i++;if(i===ASKED.length)return last.result}
 const result=make(spec,t,empty);answers.set(t,{spec,empty,had:ASKED.map(p=>t[p]),result});return result;
}
function make(spec,t,empty){
 const key=[spec.id,+!!t.straujupite,+!!t.sadale,t.diski||0,+!!t.turbo,+!!t.sprauslas,t.ecu||0,+empty,+!!t.pilnpiedzina,+!!t.blokets,+!!t.kompresors,+!!t.hibrids,+!!t.lielsprauslas,+!!t.konuss,+piped(t),t.stage2||0,t.riepas||'',+!!t.radzes,balance(t),bars(t),+!!t.rival,characterOf(spec,t),...[...lighter,...rides,...brakeParts].map(p=>+!!t[p])].join();
 if(made.has(key))return made.get(key);
 const C=t.sadale&&spec.sadale,K=t.kompresors&&spec.kompresors,E=K?{...spec.engine,boost:K.boost,spool:K.spool,breathe:K.breathe,coast:K.coast}:blower(t)&&spec.turbina&&!spec.engine.boost.some(p=>p[1])?{...spec.engine,boost:spec.turbina.boost.map(([n,v])=>[n,v*(t.hibrids?1.3:1)]),spool:spec.turbina.spool}:C?.torque?{...spec.engine,torque:C.torque}:spec.engine,all=gain(t,spec),turbo=turboGain(spec,t),kit=spec.id==='civic'&&turbo>0;
 // A larger turbo has little to give before it is awake; the rest works everywhere.
 // The belt turns the supercharger from idle, but slowly at first.
 const wake=kit?[t.hibrids?2900:2100,2300]:t.hibrids?[1400,1000]:[1200,900];
 // The torque of the bigger camshafts has their own share in it already; the other parts add to the factory's figure, not to theirs.
 const cam=camGain(t,spec),at=rpm=>1+(all-cam)/(1+cam)-turbo*(1-clamp((rpm-wake[0])/wake[1],t.hibrids?0:kit?.04:.35,1))-(K?parts.kompresors.gain*(1-clamp((rpm-300)/1700,.2,1)):0);
 const weak=empty?.26:1; // an empty tank: the last drops, enough to crawl to a pump
 const result={...spec,engine:{...E,limiter:limiter(spec,t),
  torque:E.torque.map(([n,v])=>[n,v*at(n)*weak*(t.straujupite&&!empty?1.05:1)]),
  boost:E.boost.map(([n,v])=>[n,v*(1+turbo+.6*program(t)/100)*(empty?.5:1)]),
  // The bigger wheel takes longer to spin up.
  ...(t.hibrids?{spool:E.spool.map(([n,v])=>[n,v*1.25])}:{}),
  // Stronger plates, or the clutch would swallow the gain.
  clutch:E.clutch*(1+all),pullAway:E.pullAway*(1+all*.5)}};
 if(C)Object.assign(result.engine,{idle:C.idle,cam:true,limiter:{...result.engine.limiter,cut:C.cut}});
 if(kit){
  const bar=t.hibrids?2.1:.84;
  Object.assign(result.engine,{boost:[[900,0],[wake[0],.08],[wake[0]+wake[1],bar],[8200,bar*.92]],breathe:1/(1+turbo),spool:[[1500,.75],[3500,t.hibrids?.33:.24],[5200,.135],[8000,.084]]});
  result.driver={...spec.driver,ease:.74,spin:t.hibrids?6:3};
 }
 if(t.riepas||t.radzes)result.tyre={...spec.tyre,on:{set:t.riepas||null,dry:tyres[t.riepas]?.dry,snow:t.radzes?tyres.radzes.snow:undefined}};
 if(spec.haldex&&spec.coupling){if(t.blokets)result.coupling={...spec.haldex,...spec.haldex.locked}}
 else if(t.pilnpiedzina&&spec.haldex)Object.assign(result,fourWheels(spec,t.blokets));
 if(K)result.mass={...spec.mass,kg:spec.mass.kg+K.kg,a:spec.mass.a-K.front,b:spec.mass.b+K.front,yaw:spec.mass.yaw+K.yaw};
 if(t.diski){
  // The wheel stays as tall, so gearing and brakes do not change. More metal far from the axle is heavier to turn, and a
  // lower wall of rubber bends less: the tyre answers the steering sooner. Estimates.
  const W=spec.wheel,Y=result.tyre;
  result.wheel={...W,inertia:W.inertia*(1+.05*t.diski)};result.tyre={...Y,relax:Y.relax*(1-.07*t.diski)};
 }
 const M=result.mass,less=shed(t),R=ride(t);
 const boost=braking(t)/100;
 if(boost)result.brakes={...spec.brakes,force:spec.brakes.force*(1+boost),boost};
 const shift=balance(t)/100;
 if(shift)result.brakes={...result.brakes,front:spec.brakes.front+shift,shift};
 if(less){
  result.mass={...M,kg:M.kg-less,yaw:M.yaw*(1-less/M.kg)};
  if(!t.rival){const on=result.tyre.on,n=nimble(M.kg,t);result.tyre={...result.tyre,on:{...on,dry:(on?.dry||[1,1,1]).map((v,i)=>i>1?v:v*n)}}}
 }
 if(rides.some(p=>t[p])){
  const S=spec.suspension,on=result.tyre.on;
  result.mass={...result.mass,height:M.height-R.low};
  result.suspension={...S,roll:S.roll*R.roll,pitch:S.pitch*R.pitch,delay:S.delay*R.delay};
  result.tyre={...result.tyre,on:{...on,dry:(on?.dry||[1,1,1]).map((v,i)=>v*[R.grip,R.loose,1][i])}};
  const n=bars(t)*BAR;if(n){const [front,rear]=result.tyre.balance;result.tyre.balance=[front*(1-n),rear*(1+n)]}
 }
 made.set(key,result);return result;
}
/** Strongest point of the torque curve: {kw,ps,rpm,nm,at}. */
export function peak(spec){
 const r={kw:0,ps:0,rpm:0,nm:0,at:0};
 for(let n=1000;n<=spec.engine.limiter.cut;n+=10){
  const nm=curve(spec.engine.torque,n),kw=nm*n/9549.3;
  if(kw>r.kw)Object.assign(r,{kw,rpm:n});if(nm>r.nm)Object.assign(r,{nm,at:n});
 }
 r.ps=r.kw*1.35962;return r;
}

/** How black the exhaust gets, 0 to about 1: fuel without air, so spool and the limiter. */
export function soot(e,spec,t){
 if(!e||!spec||spec.engine.fuel==='petrol')return 0;
 const full=curve(spec.engine.boost,e.rpm),short=clamp(1-e.boost/Math.max(.05,full),0,1);
 const rich=.24+(t.hibrids?.12:t.turbo?.10:0)+(t.lielsprauslas?.28:t.sprauslas?.24:0)+keen(t)*.42;
 const pull=Math.max(e.load,e.throttle*.8);
 return clamp(rich*(e.throttle>.3?pull*(.16+.95*short**1.2)+(e.limiting&&!spec.engine.limiter.soft?.55:0):0),0,1);
}

export const tanks={zigulis:39,twingo:40,gc8:60,gsx:64,c5:70,civic:45,bmw:63,golf:55,bora:55,golf3:55,golf3t:55,xc60:70,e91:60,e91d:61,e46t:63,e36:65,e36ti:52,cls500:80,t5:80,s4:62,audi80:64,passat:62,b6:70,a4:66,tt:62,superb:66,e39:70,e90:61,m4:60,m5e60:70,g63:100};
// Town trips are short, so the engine drinks as if they were this many times longer.
const STRETCH=5.6,PETROL=.30;export const LITRES=.256; // litres of diesel and of petrol for a kilowatt hour
/** Litres burnt in `dt` seconds. A keen remap injects more than the power alone explains. */
export function burn(dt,e,spec,t){
 if(!e)return 0;
 const kw=Math.max(0,e.load)*curve(spec.engine.torque,e.rpm)*e.rpm/9549.3;
 return (.7+kw*(spec.engine.fuel==='petrol'?PETROL:LITRES)*(1+(spec.engine.fuel==='petrol'?0:1.3)*(t.stage2?remap.high*keen(t):t.ecu||0)/100))*STRETCH*dt/3600;
}
