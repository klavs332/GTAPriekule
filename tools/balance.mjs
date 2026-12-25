// Balances the opponents for every car the player may bring, and writes src/balance.js.
//   node tools/balance.mjs          all cars, one process each
//   node tools/balance.mjs gatis    only this opponent (or several), the others stay
//   node tools/balance.mjs t5       only this car, printed
//   node tools/balance.mjs arvids2  the drag against him. Its row is [power, grip, grip on snow]
// A row is [power, pace, snow]: engine torque, corner pace in summer and in winter. They are
// searched so that alone on the road the opponent needs GOAL times what a good player
// needs in that car as it left the factory. (The computer cannot slide the red coupe on
// snow, so its double in rivals.js does that.) Below 1 it takes upgrades or a better drive.
import fs from 'node:fs';
import {spawn} from 'node:child_process';
const GOAL={arvids:1.09,velta:1.075,eduards:1.06,eriks:1.03,tomass:1.035,klavs:1.005,gatis:.985,barons:.998,
 maiznieks:1.10,vietejais:1.075,lauksaimnieks:1.055,liepajnieks:1.06,vainodnieks:1.04,pensionars:1.05,leisis:1.02,
 arvids2:1.06,velta2:1.045,gatis2:.99,barons2:1};
// Its driver loses little by being careful, so in the bus the later bosses are a little keener.
const KEEN={t5:{eriks:.97,tomass:.97,klavs:.97,gatis:.98,barons:.98}};
// The remapped 335d stands in every garage from the start, so against it the others may get more engine.
const MOST={e90:2.6};
const SNOW={barons:1.015,gatis2:1.04,barons2:1.03}; // upgrades help little on snow, so there he gives a little away
const known=['bmw','golf'],kinds=['t5','classic','xc60','e91','e46t','bmw','golf','bora','cls500','e90'];
const file='src/balance.js',only=kinds.includes(process.argv[2])?process.argv[2]:null,chosen=process.argv.slice(2).filter(a=>a in GOAL);
if(only){
 const {lap,tools:T}=await import('./race_check.mjs');
 const good={pace:.86,slip:.03},rows={},mean=f=>(f(1)+f(2))/2,done=new Set(),times={};
 for(const {id,rivals,drag} of T.races)for(const name of rivals){
  const who=drag?name+'2':name;
  if(done.has(who)||chosen.length&&!chosen.includes(who))continue;done.add(who);
  if(drag){
   // A straight: the engine alone decides, on snow the tyres.
   const kind=T.bosses[name].kind,route=T.routes[id],mine=snow=>Math.min(...[false,true].map(flat=>lap(route,only,T.specs[only],T.SPRINT,snow,1,flat,true)));
   const his=(power,grip,snow)=>lap(route,kind,T.dragSpec(name,only,snow,[power,grip,grip]),T.SPRINT,snow,1);
   const find=(f,goal,low,high)=>{for(let k=0;k<11;k++){const m=(low+high)/2;f(m)>goal?low=m:high=m}return (low+high)/2};
   const goal=mine(false)*GOAL[who],white=mine(true)*GOAL[who]*(SNOW[who]??1);
   // Too much engine only spins the wheels, so past half as much again he gets better tyres.
   const power=find(p=>his(p,1,false),goal,.3,MOST[only]??1.5),tyres=his(power,1,false)>goal*1.004?find(g=>his(power,g,false),goal,1,1.6):1,grip=find(g=>his(power,g,true),white,.3,2.5);
   rows[who]=[power,tyres,grip].map(v=>Math.round(v*1000)/1000);
   console.log('#',only,who,rows[who].join(' '),'goal',goal.toFixed(2),'has',his(power,tyres,false).toFixed(2),'snow',white.toFixed(2),his(power,grip,true).toFixed(2));continue;
  }
  // The BMW and the Golf keep the figures that were set by hand.
  if(known.includes(only)&&T.bosses[who].power)continue;
  const b=T.bosses[who],route=T.routes[id],base=b.pace.bmw??b.pace;
  const mine=snow=>times[id+snow]??=mean(i=>lap(route,only,T.specs[only]||(snow?T.bases.classic:null),good,snow,i));
  const his=(power,pace,snow)=>mean(i=>lap(route,b.kind,T.tune(T.bases[b.kind],'try',{torque:power,boost:b.boost||Math.max(1,power),spool:b.spool||1,grip:b.tyres?.[only]??T.SOFT[only]??1}),{pace:base*pace,slip:b.slip},snow,i));
  // Time falls smoothly with either figure: two ends, then the straight line between them.
  const solve=(f,goal,low,high)=>{
   let a=f(low),b=f(high);if(a<=goal)return low;if(b>=goal)return high;
   for(let k=0;k<3;k++){const m=low+(high-low)*Math.min(.9,Math.max(.1,(a-goal)/(a-b))),t=f(m);if(Math.abs(t/goal-1)<.004)return m;t>goal?(low=m,a=t):(high=m,b=t)}
   return low+(high-low)*(a-goal)/(a-b);
  };
  // The engine alone first. When even a weak or a strong one misses, the driver changes.
  const wish=GOAL[who]*(KEEN[only]?.[who]??1),goal=mine(false)*wish;let power=solve(p=>his(p,1,false),goal,.35,1.5),pace=1;
  // Still too slow: more engine as long as it helps. Beyond that it only spins the wheels.
  if(MOST[only]&&power===1.5){let t=his(1.5,1,false);for(let p=1.75;t>goal&&p<=MOST[only];p+=.25){const next=his(p,1,false);if(next>=t)break;power=p;t=next}}
  if(Math.abs(his(power,1,false)/goal-1)>.012)pace=solve(p=>his(power,p,false),goal,.6,1.25);
  const white=mine(true)*wish*(SNOW[who]??1);
  // On snow too much courage costs time again, so the first pace that is quick enough counts, else the quickest.
  let snow=.36,quickest=[Infinity,snow],before=null;
  for(let p=.36;p<=1.15;p+=.09){
   const t=his(power,p,true);if(t<quickest[0])quickest=[t,p];
   if(t<=white){snow=before?before[1]+(p-before[1])*(before[0]-white)/(before[0]-t):p;break}
   before=[t,p];snow=quickest[1];
  }
  rows[who]=[power,pace,snow].map(v=>Math.round(v*1000)/1000);
  console.log('#',only,who,rows[who].join(' '),'goal',goal.toFixed(1),'has',his(power,pace,false).toFixed(1),'snow',white.toFixed(1),his(power,snow,true).toFixed(1));
 }
 console.log(JSON.stringify(rows));process.exit();
}
const all=Object.fromEntries(kinds.map(k=>[k,{}])),old=chosen.length?(await import('../src/balance.js')).balance:{};
for(const w in old)for(const k in old[w])all[k][w]=old[w][k];
await Promise.all(kinds.map(kind=>new Promise((ok,fail)=>{
 const p=spawn(process.execPath,['tools/balance.mjs',kind,...chosen],{stdio:['ignore','pipe','inherit']});let text='';
 p.stdout.on('data',d=>text+=d);p.on('close',code=>{if(code)return fail(Error(kind));const lines=text.trim().split('\n');console.log(lines.slice(0,-1).join('\n'));Object.assign(all[kind],JSON.parse(lines.at(-1)));ok()});
})));
const who=[...new Set(kinds.flatMap(k=>Object.keys(all[k])))];
fs.writeFileSync(file,`// Made by tools/balance.mjs. Opponent: {the player's car: [power, pace, snow]}, see rivals.js.\nexport const balance={\n${who.map(w=>` ${w}:{${kinds.filter(k=>all[k][w]).map(k=>k+':['+all[k][w].join()+']').join()}}`).join(',\n')}\n};\n`);
console.log('written',file);
