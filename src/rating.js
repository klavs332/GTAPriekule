// The hidden rating of a car: how quick this very car is with everything that has been done to it. The player never sees
// it; field.js uses it to give the strangers cars as good as his. It is the time in seconds over an imagined course, so
// LESS is quicker, and it follows from the spec alone: engine, gears, weight, drive, tyres and brakes. No drawing here.
import {curve,gripOn} from './dynamics.js';
const G=9.81,RPM=60/(2*Math.PI),STEP=2;
// The courses: metres of straight, then the radius of the bend and the metres through it. One like the streets of the
// town, and the quarter of a mile of a drag from a standstill.
const COURSE={
 aplis:[[180,16,24],[120,30,40],[260,14,22],[90,45,50],[420,18,28],[150,24,36],[320,60,60],[200,15,24],[240,0,0]],
 drags:[[402,0,0]]
};
// How it is driven. The figures are fitted to what the computer driver of tools/race_check.mjs really needs in the cars of the
// game with five stages of tuning: `node tools/rating.mjs` shows how near the ratings are to his times.
const HOLD=.5,WIDE=.78,BRAKE=1; // shares of the tyres' grip in a bend, how much of that front drive leaves, and on the brakes
const SPIN=.85; // of what the rear wheels could put down on snow is left when the engine makes them spin
const known={},key=(drag,snow)=>(drag?'d':'a')+(snow?1:0);

/** The pull at the wheels in m/s2 for whole m/s, as far as the engine and then the tyres allow. */
function pulls(spec,mu,snow){
 const E=spec.engine,B=spec.gearbox,M=spec.mass,W=spec.wheel,A=spec.aero,L=M.a+M.b,list=[];
 const behind=M.a/L,rise=M.height/L; // the share of the weight on the rear axle, and what moves there for every g
 const spun=r=>M.kg+(W.inertia*4+E.inertia*r*r)/W.radius**2; // the wheels and the engine have to be spun up too
 for(let v=0;v<=75;v++){
  let best=-Infinity;
  for(const g of B.ratios){
   const r=g*B.final,rpm=v/W.radius*r*RPM;if(rpm>E.limiter.cut)continue;
   // Pulling away the clutch slips, so the engine never has less than the revs he starts with.
   const n=Math.max(rpm,g===B.ratios[0]?E.launch[1]:0);if(n<E.idle)continue;
   const nm=Math.min(E.clutch,curve(E.torque,n));
   let force=nm*r*B.efficiency/W.radius;
   // What the driven wheels can put down grows as the weight moves back, for front drive it shrinks.
   const kg=M.kg*G*mu,most=spec.coupling?kg*1.05:spec.drive==='front'?kg*(1-behind)/(1+mu*rise):kg*behind/(1-mu*rise);
   if(force>most)force=most*(snow&&spec.drive==='rear'&&!spec.coupling?SPIN:1);
   best=Math.max(best,(force-.6*A.area*v*v-A.roll*M.kg*G)/spun(r));
  }
  list.push(best);
 }
 return list;
}
/** Where he changes up it costs the time of the gearbox: metres a second at which each gear ends. */
const changes=spec=>spec.gearbox.ratios.slice(0,-1).map(r=>spec.engine.limiter.cut*.95/(r*spec.gearbox.final*RPM)*spec.wheel.radius);

function measure(spec,drag,snow){
 const mu=gripOn(spec.tyre,0,snow),pull=pulls(spec,mu,snow),shift=changes(spec),bend=mu*HOLD*(spec.drive==='front'?WIDE:1);
 const brake=Math.min(mu*BRAKE*G,spec.brakes.force/spec.mass.kg);
 const top=[],course=COURSE[drag?'drags':'aplis'];
 for(const [straight,radius,through] of course){
  for(let d=0;d<straight;d+=STEP)top.push(75);
  for(let d=0;d<through;d+=STEP)top.push(Math.sqrt(bend*G*radius));
 }
 for(let i=top.length-2;i>=0;i--)top[i]=Math.min(top[i],Math.sqrt(top[i+1]**2+2*brake*STEP));
 let v=0,t=0;
 for(const most of top){
  const k=Math.min(74,Math.floor(v)),a=pull[k]+(pull[k+1]-pull[k])*(v-k),next=Math.min(most,Math.sqrt(Math.max(1,v*v+2*a*STEP)));
  t+=2*STEP/(v+next);
  if(next>v)for(const s of shift)if(v<s&&next>=s)t+=spec.gearbox.time*.6;
  v=next;
 }
 return t;
}
/** The rating of this spec: seconds, less is quicker. The same tune gives the same spec, so it is worked out once. */
export function rating(spec,{drag=false,snow=false}={}){
 const all=known[key(drag,snow)]??=new WeakMap();
 if(!all.has(spec))all.set(spec,measure(spec,drag,snow));
 return all.get(spec);
}
