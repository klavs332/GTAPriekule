import {clamp} from './height.js';
import {curve} from './dynamics.js';
// What the workshops do to a car. A tune is {turbo,sprauslas,ecu}: two parts that
// are fitted or not, and the percentage of the last remap; the V8 takes {kompresors} instead of the
// diesel parts. The exhaust adds no power. Every percentage is added to the engine torque itself,
// so power, acceleration and the dyno all follow from it.
export const parts={turbo:{gain:.07,price:900,diesel:true},sprauslas:{gain:.05,price:650,diesel:true},
 // The straight pipe is bought for its sound alone. The red coupe takes it too, and nothing else.
 izputejs:{gain:0,price:500,every:true},
 // The factory supercharger of the V8, as on the AMG. Boost, lag and weight are in specs.js.
 kompresors:{gain:.38,price:4500,only:'cls500'},
 // Four-wheel drive adds grip when pulling away, not power. The figures are in spec-golf.js.
 pilnpiedzina:{gain:0,price:2500,only:'golf'}};
/** Does this part go on this car? The workshops show nothing else. */
export const fits=(kind,part)=>parts[part].every?kind in tanks||kind==='classic':kind in tanks&&(!parts[part].only||parts[part].only===kind)&&!(parts[part].diesel&&kind==='cls500');
export const remap={price:450,low:4,high:15};
export const stock=()=>({turbo:false,sprauslas:false,ecu:0,izputejs:false,klusais:false,pilnpiedzina:false,kompresors:false});
export {piped} from './engine-sound.js';
/** Added power as a share: .07 + .05 + the remap, .27 at the very most; the V8 .38 + the remap. */
export const gain=t=>(t.turbo?parts.turbo.gain:0)+(t.sprauslas?parts.sprauslas.gain:0)+(t.kompresors?parts.kompresors.gain:0)+clamp(t.ecu||0,0,remap.high)/100;

/** What changes in a spec with the 4Motion fitted: `coupling` is what dynamics.js looks for. */
function fourWheels(spec){
 const H=spec.haldex,M=spec.mass;
 return {coupling:H,mass:{...M,kg:M.kg+H.kg,a:M.a+H.back,b:M.b-H.back,yaw:M.yaw+H.yaw},
  gearbox:{...spec.gearbox,efficiency:H.efficiency},steering:{...spec.steering,torqueSteer:spec.steering.torqueSteer*H.torqueSteer}};
}
const made=new Map();
/** The spec of this very car. The same tune gives the same object, so it can be compared. */
export function tuned(spec,t,empty=false){
 const key=[spec.id,+!!t.turbo,+!!t.sprauslas,t.ecu||0,+empty,+!!t.pilnpiedzina,+!!t.kompresors].join();
 if(made.has(key))return made.get(key);
 const K=t.kompresors&&spec.kompresors,E=K?{...spec.engine,boost:K.boost,spool:K.spool,breathe:K.breathe,coast:K.coast}:spec.engine,all=gain(t),turbo=t.turbo?parts.turbo.gain:0;
 // A larger turbo has little to give before it is awake; the rest works everywhere.
 // The belt turns the supercharger from idle, but slowly at first.
 const at=rpm=>1+all-turbo*(1-clamp((rpm-1200)/900,.35,1))-(K?parts.kompresors.gain*(1-clamp((rpm-300)/1700,.2,1)):0);
 const weak=empty?.26:1; // an empty tank: the last drops, enough to crawl to a pump
 const result={...spec,engine:{...E,
  torque:E.torque.map(([n,v])=>[n,v*at(n)*weak]),
  boost:E.boost.map(([n,v])=>[n,v*(1+turbo+.6*(t.ecu||0)/100)*(empty?.5:1)]),
  // Stronger plates, or the clutch would swallow the gain.
  clutch:E.clutch*(1+all),pullAway:E.pullAway*(1+all*.5)}};
 if(t.pilnpiedzina&&spec.haldex)Object.assign(result,fourWheels(spec));
 if(K)result.mass={...spec.mass,kg:spec.mass.kg+K.kg,a:spec.mass.a-K.front,b:spec.mass.b+K.front,yaw:spec.mass.yaw+K.yaw};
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
 const rich=.24+(t.turbo?.10:0)+(t.sprauslas?.24:0)+(t.ecu||0)/15*.42;
 const pull=Math.max(e.load,e.throttle*.8);
 return clamp(rich*(e.throttle>.3?pull*(.16+.95*short**1.2)+(e.limiting?.55:0):0),0,1);
}

export const tanks={bmw:63,golf:55,xc60:70,e91:60,e46t:63,cls500:80,t5:80};
// Town trips are short, so the engine drinks as if they were this many times longer.
const STRETCH=9,LITRES=.256,PETROL=.30; // litres of diesel and of petrol for a kilowatt hour
/** Litres burnt in `dt` seconds. A keen remap injects more than the power alone explains. */
export function burn(dt,e,spec,t){
 if(!e)return 0;
 const kw=Math.max(0,e.load)*curve(spec.engine.torque,e.rpm)*e.rpm/9549.3;
 return (.7+kw*(spec.engine.fuel==='petrol'?PETROL:LITRES)*(1+(spec.engine.fuel==='petrol'?0:1.3)*(t.ecu||0)/100))*STRETCH*dt/3600;
}
