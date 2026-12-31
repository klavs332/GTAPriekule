// Who drives what in an ordinary race. The strangers of rivals.js keep their names, colours and manners, but before every
// race each of them picks a car that is slower than the player's as it left the factory, and then parts from the same workshops
// until it is at most a twentieth slower, and never quicker than his. Nobody is ever made weaker, only stronger. How quick is quick: rating.js says. A boss keeps his own car and only gets more parts, see raised().
// No drawing here, and nothing of the rating is ever shown.
import {specs} from './specs.js';
import {tuned,fits,peak} from './tuning.js';
import {rating} from './rating.js';
import {gripOn} from './dynamics.js';
/** `behind`: how much slower than the player's a stranger's car may be, and what it is aimed at, as a share of the time. It is never quicker, and rather
 *  at least `clear` slower. On snow the engine hardly tells, so there he must not be slower than that on a dry road either, and there at most `dry` quicker. `short`: how much slower a boss may be and still count as equal, which nobody can feel. `home`: how many times likelier he comes in his own
 *  kind of car than in any other that fits. `spare`: with nothing equal, how much worse than the best he takes to be in a car of his own. */
export const FAIR={behind:.05,clear:.025,dry:.03,short:.003,home:3,spare:.02};
// What a car can have had done to it, from the factory to everything there is, each step quicker than the last.
// The last one is a program like the one Gatis keeps for himself: only somebody with the quickest car of all meets it.
const big={hibrids:true,lielsprauslas:true},blown={kompresors:true,lielsprauslas:true},light={salons:true,kausi:true},rest={amortizatori:true,stabilizatori:true,...light,stikli:true,karbons:true};
const steps=[{},{ecu:5},{ecu:10},{turbo:true,ecu:7},{turbo:true,sprauslas:true,ecu:8},{turbo:true,sprauslas:true,ecu:13},
 {turbo:true,sprauslas:true,ecu:15,atsperes:true,salons:true},{...big,stage2:32,atsperes:true},{...big,stage2:37,amortizatori:true},{...big,stage2:41,amortizatori:true,...light},
 {...big,stage2:45,...rest},{...big,stage2:45,...rest,torque:1.15},{...big,stage2:45,...rest,torque:1.3}];
/** The same for the V8s, which have no turbo to change. */
const blowers=[{},{ecu:5},{ecu:10},{lielsprauslas:true,ecu:10},{lielsprauslas:true,ecu:15,atsperes:true,salons:true},{kompresors:true,ecu:5,atsperes:true},
 {kompresors:true,ecu:12,amortizatori:true,salons:true},{...blown,stage2:33,amortizatori:true},{...blown,stage2:39,amortizatori:true,...light},{...blown,stage2:45,...rest}];
/** The M5 has neither turbo nor supercharger: bigger camshafts take their place. */
const cam={sadale:true,lielsprauslas:true},cams=[{},{ecu:5},{ecu:10},{lielsprauslas:true,ecu:10},{sadale:true,ecu:5,atsperes:true},{sadale:true,ecu:12,atsperes:true,salons:true},{...cam,ecu:15,amortizatori:true},
 {...cam,stage2:33,amortizatori:true},{...cam,stage2:39,amortizatori:true,...light},{...cam,stage2:45,...rest},{...cam,stage2:45,...rest,torque:1.15},{...cam,stage2:45,...rest,torque:1.3}];
const stepsOf=kind=>fits(kind,'kompresors')?blowers:fits(kind,'hibrids')?steps:cams;
// The computer cannot hold any amount of torque on two rear wheels: past this many times what they grip in second gear he ends up
// beside the road. Such a car stays the player's alone. [the V8s, which pull from the lowest revs; the turbos], in a drag and on a course.
const TAME={drags:[1.05,1.6],aplis:[1.35,1.6]};
const strain=spec=>{
 const {tyre:T,gearbox:B,mass:M,engine:E}=spec,L=M.a+M.b,mu=gripOn(T,0,false),nm=Math.min(E.clutch,Math.max(...E.torque.map(q=>q[1])));
 return spec.drive!=='rear'||spec.coupling?0:nm*B.ratios[1]*B.final*B.efficiency/spec.wheel.radius/(M.kg*9.81*mu*M.a/L/(1-mu*M.height/L));
};
/** What can be done to this kind of car, on these tyres, for this race. */
const stages=(kind,tyres,drag)=>{
 const big=fits(kind,'kompresors'),most=TAME[drag?'drags':'aplis'][big?0:1];
 return stepsOf(kind).filter(t=>strain(fit(kind,{...t,...tyres}))<=most);
};
// The two Golf 3 are one car, the Superb belongs to the police and the van to the baker. The Volvo is for the player alone.
const pool=Object.keys(specs).filter(k=>!['golf3','superb','t5','getz','xc60'].includes(k));

/** The kind of tyres in a spec: the strangers come on the same as the player. */
export const rubber=(spec,snow)=>{const on=spec.tyre.on;return snow?on?.snow?{radzes:true}:{}:on?.set?{riepas:on.set}:{}};
const made=new WeakMap();
/** A spec with these parts. The secret program, `torque`, is no part of a workshop, so it is not in tuning.js. */
export function fit(kind,{torque=1,...parts}){
 const spec=tuned(specs[kind],{...parts,rival:true});if(torque===1)return spec;
 if(!made.has(spec))made.set(spec,{});
 return made.get(spec)[torque]??=scaled(spec,torque);
}
function scaled(spec,k){
 const E=spec.engine,times=t=>t.map(([n,v])=>[n,v*k]);
 return {...spec,engine:{...E,torque:times(E.torque),boost:times(E.boost),clutch:E.clutch*k,pullAway:E.pullAway*k**.5}};
}
/** How this car compares with the player's: `off` in this race and `dry` on a dry road, above 0 when it is slower. */
function compare(kind,tune,spec,how){
 const mine=fit(kind,tune),off=h=>rating(mine,h)/rating(spec,h)-1,o=off(how);return {kind,tune,off:o,dry:how.snow?off({...how,snow:false}):o};
}
// Being slower than what is aimed at, `aim`, counts three times as much as being quicker: a boss aims at the player's own time, a stranger at a little more.
const far=v=>v>0?3*v:-v,miss=(c,aim=0)=>far(c.off-aim)+far(c.dry-aim)*.5,weaker=(c,by=FAIR.short)=>Math.max(c.off,c.dry)>by;
const EVEN=1e-9,lost=c=>miss(c,FAIR.behind),slow=c=>weaker(c,FAIR.behind),ahead=c=>c.off<-EVEN||c.dry<-FAIR.dry,fair=c=>!slow(c)&&!ahead(c);
/** This kind of car at the first stage at which it is near enough to the player's, or with everything there is. */
function nearest(kind,spec,tyres,how){
 // From the factory upwards. On snow more power can make a car slower again, so there a stage that is too quick is no reason to stop, and without one that fits it is the best one that counts.
 let best=null;
 for(const t of stages(kind,tyres,how.drag)){const c=compare(kind,{...t,...tyres},spec,how);if(fair(c))return c;if(!best||lost(c)<lost(best))best=c;if(!how.snow&&ahead(c))break}
 return best;
}
// The same race with the same car gives the same answer, so the card before the race and the race itself agree.
function dice(text){
 let n=2166136261;for(const c of text)n=Math.imul(n^c.charCodeAt(0),16777619);
 return ()=>{n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
}
/**
 * The cars for these strangers against the player's `spec`: a list of {kind,tune,off,dry}. `home` are the kinds they like
 * best. `turn` counts the wins so far, so that after every win they come in something else. `only` limits the kinds.
 */
export function field(id,home,spec,{drag=false,snow=false,turn=0,only=null}={}){
 const how={drag,snow},tyres=rubber(spec,snow),random=dice([id,turn,rating(spec,how).toFixed(2)].join()),taken=new Set();
 return home.map(own=>{
  const kinds=[...new Set([own,...pool])].filter(k=>k===own||!only||only(specs[k])),every=kinds.map(k=>nearest(k,spec,tyres,how)).sort((a,b)=>lost(a)-lost(b)),behind=every.filter(c=>!ahead(c)),all=behind.length?behind:every;
  const free=all.filter(c=>!taken.has(c.kind)),good=free.filter(fair),best=good.filter(c=>c.off>=FAIR.clear),any=all.filter(fair);
  // With nothing near enough it is the nearest there is, in a car nobody else has if that costs little, and rather one that is not too slow.
  const spare=free.filter(c=>lost(c)<lost(all[0])+FAIR.spare);
  const list=best.length?best:good.length?good:any.length?any:[spare.find(c=>!slow(c))||spare[0]||all[0]],weight=c=>c.kind===own?FAIR.home:1;
  let left=random()*list.reduce((sum,c)=>sum+weight(c),0),got=list[0];
  for(const c of list){got=c;if((left-=weight(c))<0)break}
  taken.add(got.kind);return got;
 });
}

// Two lists of parts on one car: of each the bigger one.
const joined=(own,more)=>{const all={...own};for(const k in more)all[k]=typeof more[k]==='number'?Math.max(own[k]||0,more[k]):own[k]||more[k];return all};
/**
 * What a boss puts into his own car against the player's `spec`: {tune,even,left}. The car stays the one he is known for, and its parts, `own`, are the least he comes with.
 * He adds the steps of the strangers until he is as quick, or as near as this car can come. `make(tune,snow)` is his spec with these parts on the tyres of this race.
 * `stock` is the player's car from the factory. `even` says how far the player has come from there to the boss: 0 with nothing done to it, 1 when the cars are equal. `left` is how many times quicker the parts have made the player than the boss, at least 1.
 */
export function raised(kind,own,spec,stock,make,{drag=false,snow=false}={}){
 const how={drag,snow},grip=drag||snow?{}:rubber(spec,false),big=fits(kind,'kompresors');
 const at=tune=>{const car=make(tune,snow),off=rating(car,how)/rating(spec,how)-1;return {tune,car,off,dry:snow?rating(make(tune,false),{drag})/rating(spec,{drag})-1:off}};
 const base=at(own),most=Math.max(strain(base.car),TAME[drag?'drags':'aplis'][big?0:1]),mine=rating(spec,how),was=rating(stock,how),his=rating(base.car,how);
 const even=mine<=his?1:was>mine?(was-mine)/(was-his):0;
 const done=(c,even)=>({tune:c.tune,even,left:Math.max(1,was/mine*rating(c.car,how)/his)});
 if(!weaker(base))return done(base,even);
 let best=null;
 for(const t of [{},...stepsOf(kind),rest]){ // `rest`: a car that cannot put more power down can still get lighter
  const c=at(joined(own,{...t,...grip}));if(strain(c.car)>most)continue;
  if(!weaker(c))return done(c,1);
  if(!best||miss(c)<miss(best))best=c;
 }
 return done(best&&miss(best)<miss(base)?best:base,1);
}

/** How a car is driven, with any all-wheel drive as one kind. */
export const driveOf=spec=>spec.coupling?'awd':spec.drive;
/** `ps`: how far the horsepower of a twin may be from the player's, `off`: with too few of those, how far from his the rating of the others may be. */
export const TWIN={ps:.08,off:.05};
/**
 * `count` cars for a race of like against like: the same driven wheels as the player's and about the same horsepower, each of them
 * another kind of car. Where the engines give too few of those the ones that are as quick as his come too, and only then the same kind twice.
 */
export function twins(id,count,spec,{snow=false,turn=0}={}){
 const how={drag:false,snow},tyres=rubber(spec,snow),drive=driveOf(spec),mine=peak(spec).ps,random=dice([id,turn,Math.round(mine),drive].join()),list=[];
 for(const kind of pool){
  const extra=drive==='awd'&&!specs[kind].coupling&&fits(kind,'pilnpiedzina')?{pilnpiedzina:true}:{};
  if(driveOf(fit(kind,extra))!==drive)continue;
  // Of the stages with his horsepower the one that is as quick as he is, otherwise the one nearest to him.
  const all=stages(kind,tyres,false).map(t=>{const tune={...t,...extra,...tyres},car=fit(kind,tune);return {kind,tune,ps:peak(car).ps/mine-1,off:rating(car,how)/rating(spec,how)-1}});
  const near=all.filter(c=>Math.abs(c.ps)<=TWIN.ps),by=near.length?c=>Math.abs(c.off):c=>Math.abs(c.ps);
  if(all.length)list.push((near.length?near:all).reduce((a,b)=>by(b)<by(a)?b:a));
 }
 const same=list.filter(c=>Math.abs(c.ps)<=TWIN.ps),rest=list.filter(c=>!same.includes(c)).sort((a,b)=>Math.abs(a.ps)-Math.abs(b.ps)),quick=rest.filter(c=>Math.abs(c.off)<=TWIN.off);
 const from=same.length>=count?same:[...same,...quick].slice(0,count),free=[...from.length?from:rest.slice(0,1)],got=[];
 while(got.length<count&&free.length)got.push(...free.splice(Math.floor(random()*free.length),1));
 for(let i=0;got.length<count;i++)got.push(got[i]);
 return got;
}
