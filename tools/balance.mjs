// Balances the opponents for every car the player may bring, and writes src/balance.js.
//   node tools/balance.mjs          all cars, one process each
//   node tools/balance.mjs gatis    only this opponent (or several), the others stay
//   node tools/balance.mjs t5       only this car, printed
//   node tools/balance.mjs arvids2  the drag against him. Its row is [power, grip, grip on snow]
// A row is [power, pace, snow]: engine torque, corner pace in summer and in winter. They are
// searched so that alone on the road the opponent needs GOAL times what a good player
// needs in that car as it left the factory. (The computer cannot slide the red coupe on
// snow, so its double in rivals.js does that.) Below 1 it takes upgrades or a better drive.
// A drag is measured without a mistake, start and gears in the green, so there he loses more often than it says.
// Nobody hides his engine: he keeps at least LEAST of what his car really has, so a 90 PS car does not
// simply drive past one with 150. He gets more than his car has only when he would lose by more than EASY.
// The bosses of the career are different: their engines are what boss-cars.js says, whatever the player drives. Only how
// well they drive is searched. The goal there is the time of a good player in the car AIM names, the one he
// can have by then, and only the share OWN of it comes from the car he really brings. On snow it is WHITE, as
// grip decides there and not the engine. A drag against them is not balanced at all on dry asphalt.
import fs from 'node:fs';
import {spawn} from 'node:child_process';
const GOAL={maiznieks:1.07,vietejais:1.045,lauksaimnieks:1.03,liepajnieks:1.03,vainodnieks:1.01,pensionars:1.02,leisis:.995,
 arvids2:1,velta2:.995,anda2:.99,gatis2:.975,barons2:.97,
 rihards2:1,lauma2:.99,vilnis2:.985,kristaps2:.98,darjus2:.975,ilze:1.04,ivo:1.02};
const LEAST={maiznieks:.8,vietejais:.75,lauksaimnieks:.75,liepajnieks:.78,vainodnieks:.82,pensionars:.85,leisis:.88,
 rihards2:.75,lauma2:.8,vilnis2:.85,kristaps2:.82,darjus2:.95,ilze:.75,ivo:.75},EASY=1.03,SLOW=.80; // SLOW: how much more careful than his own pace he may get
const SNOW={gatis2:1.04,barons2:1.03,darjus2:1.03}; // upgrades help little on snow, so there he gives a little away
const one={turbo:true,sprauslas:true},two={hibrids:true,lielsprauslas:true,stage2:37};
const AIM={arvids:['golf3',{},1.1],velta:['golf3',{...one,ecu:12},1.04],eduards:['bora',{...one,ecu:10},1.08],anda:['golf',{...one,ecu:10},1.02],eriks:['e91',{ecu:10},1.01],tomass:['e91',{ecu:10},1.015],
 gatis:['e46t',two,1.005],klavs:['s4',{...one,ecu:15},.985],barons:['s4',{...one,ecu:15},.985]},OWN=.15,WHITE=.5,CLUMSY=.62; // CLUMSY: SLOW for a boss, whose strong car makes up for his corners
// Every boss has studs on snow. The first two are met before the player can pay for his own, from then on the goal is his time with them.
const BARE=['arvids','velta'],studded=(T,spec,name)=>!spec||BARE.includes(name)?spec:T.tune(spec,spec.id,{grip:T.tyres.radzes.snow[0]});
const kinds=['t5','golf3','golf3t','classic','xc60','e91','e46t','bmw','golf','bora','cls500','s4','audi80','passat','tt','superb','e39'];
const file='src/balance.js',only=kinds.includes(process.argv[2])?process.argv[2]:null,chosen=process.argv.slice(2).filter(a=>a in GOAL||a in AIM);
if(only){
 const {lap,tools:T}=await import('./race_check.mjs');
 const good={pace:.86,slip:.03},rows={},mean=f=>(f(1)+f(2))/2,done=new Set(),times={};
 for(const {id,rivals,drag} of T.races)for(const name of rivals){
  const who=drag?name+'2':name;
  if(done.has(who)||chosen.length&&!chosen.includes(who))continue;done.add(who);
  const real=T.bosses[name].real;
  if(drag){
   // A straight: the engine alone decides, on snow the tyres.
   const kind=(T.dragCar(name)||T.bosses[name]).kind,route=T.routes[id],mine=snow=>Math.min(...[false,true].map(flat=>lap(route,only,snow&&real?studded(T,T.specs[only],name):T.specs[only],T.SPRINT,snow,1,flat,true)));
   const his=(power,grip,snow)=>lap(route,kind,T.dragSpec(name,only,snow,[power,grip,grip]),T.SPRINT,snow,1,false,true);
   const find=(f,goal,low,high)=>{for(let k=0;k<11;k++){const m=(low+high)/2;f(m)>goal?low=m:high=m}return (low+high)/2};
   const goal=mine(false)*GOAL[who],white=mine(true)*GOAL[who]*(SNOW[who]??1);
   // Too much engine only spins the wheels, so past half as much again he gets better tyres.
   const least=LEAST[who],own=his(1,1,false),easy=goal*EASY,power=real?1:own<=goal?his(least,1,false)<=goal?least:find(p=>his(p,1,false),goal,least,1):own<=easy?1:find(p=>his(p,1,false),easy,1,1.5);
   const tyres=!real&&his(power,1,false)>easy*1.004?find(g=>his(power,g,false),easy,1,1.6):1,grip=find(g=>his(power,g,true),white,.3,2.5);
   rows[who]=[power,tyres,grip].map(v=>Math.round(v*1000)/1000);
   console.log('#',only,who,rows[who].join(' '),'goal',goal.toFixed(2),'has',his(power,tyres,false).toFixed(2),'snow',white.toFixed(2),his(power,grip,true).toFixed(2));continue;
  }
  const b=T.bosses[who],route=T.routes[id],base=b.pace.bmw??b.pace;
  const mine=snow=>times[id+snow]??=mean(i=>lap(route,only,T.specs[only]||(snow?T.bases.classic:null),good,snow,i));
  const his=(power,pace,snow)=>mean(i=>lap(route,b.kind,real?T.rivalSpec(name,only,snow):T.tune(T.bases[b.kind],'try',{torque:power,boost:Math.max(1,power)}),{pace:base*pace,slip:b.slip,bold:b.bold},snow,i));
  // Time falls smoothly with either figure: two ends, then the straight line between them.
  const solve=(f,goal,low,high)=>{
   let a=f(low),b=f(high);if(a<=goal)return low;if(b>=goal)return high;
   for(let k=0;k<3;k++){const m=low+(high-low)*Math.min(.9,Math.max(.1,(a-goal)/(a-b))),t=f(m);if(Math.abs(t/goal-1)<.004)return m;t>goal?(low=m,a=t):(high=m,b=t)}
   return low+(high-low)*(a-goal)/(a-b);
  };
  // The engine alone first. When even a weak or a strong one misses, the driver changes.
  if(real){
   const [kind,parts,times]=AIM[who],spec=T.tuned(T.specs[kind],parts),aim=(snow,own)=>times*mean(i=>lap(route,kind,snow?studded(T,spec,name):spec,good,snow,i))**(1-own)*mine(snow)**own;
   // Past the grip of his tyres more courage only makes him slide, so the first pace that is quick enough counts, else the quickest.
   const first=(goal,snow,low,high,step)=>{
    let quickest=[Infinity,low],before=null;
    for(let p=low;p<=high;p+=step){const t=his(1,p,snow);if(t<quickest[0])quickest=[t,p];if(t<=goal)return before?before[1]+(p-before[1])*(before[0]-goal)/(before[0]-t):p;before=[t,p]}
    return quickest[1];
   };
   const goal=aim(false,OWN),pace=first(goal,false,CLUMSY,1.25,.07),white=aim(true,WHITE),snow=first(white,true,.38,1.35,.12);
   rows[who]=[1,pace,snow].map(v=>Math.round(v*1000)/1000);
   console.log('#',only,who,rows[who].join(' '),'goal',goal.toFixed(1),'has',his(1,pace,false).toFixed(1),'snow',white.toFixed(1),his(1,snow,true).toFixed(1));continue;
  }
  const wish=GOAL[who],first=mine(false)*wish,own=his(1,1,false),goal=own>first?Math.max(first,Math.min(own,first*EASY)):first;let power=own>first?own>goal?solve(p=>his(p,1,false),goal,1,1.5):1:solve(p=>his(p,1,false),goal,LEAST[who],1),pace=1;
  if(Math.abs(his(power,1,false)/goal-1)>.012)pace=solve(p=>his(power,p,false),goal,SLOW,1.25);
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
