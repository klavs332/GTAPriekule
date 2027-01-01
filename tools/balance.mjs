// Balances the opponents for every car the player may bring, and writes src/balance.js.
//   node tools/balance.mjs          all cars, a few minutes
//   node tools/balance.mjs gatis    only this opponent (or several), the others stay
//   node tools/balance.mjs t5       only this car, printed
//   node tools/balance.mjs arvids2  the drag against him. Its row is [power, grip, grip on snow]
// A row is [power, pace, snow]: engine torque, always 1, and how well he drives in summer and in winter.
// Only the bosses are here. Their engines are what boss-cars.js says, as against the player's car from the factory, and only how well they
// drive is searched. The goal is the time of a good player in the car AIM names, the one he
// can have by then, and only the share OWN of it comes from the car he really brings. On snow it is WHITE, as
// grip decides there and not the engine. A drag against them is not balanced at all on dry asphalt, on snow
// GOAL is how many times the player's own time he needs.
// The strangers of the ordinary races need no row: they come in cars as quick as the player's, see src/field.js.
import fs from 'node:fs';
import os from 'node:os';
import {spawn} from 'node:child_process';
const GOAL={arvids2:1,barons2:.97,ralfs2:.97,skaidrite2:.97,komandieris2:.97},SNOW={arvids:1.04,arvids2:1.08,eduards:1.04,anda:1.03,barons2:1.03}; // SNOW: upgrades help little on snow, so there he gives some away. Mārtiņš meets somebody new on bare tyres, for whom studs are still too dear
const one={turbo:true,sprauslas:true},two={hibrids:true,lielsprauslas:true,stage2:37};
const AIM={arvids:['golf3',{},1.03,1.05],velta:['golf3',{...one,ecu:12},1.04,1.07],eduards:['bora',{...one,ecu:10},1.01,1.04],anda:['e91',{ecu:10},1.003,1.035],eriks:['e91',{ecu:10},1.01],tomass:['e91',{ecu:10},1,1.04],
 gatis:['audi80',{hibrids:true,lielsprauslas:true,stage2:35,riepas:'sporta'},1],klavs:['s4',{...one,ecu:15},.985],barons:['s4',{...one,ecu:15},.985],
 ralfs:['m4',two,1.01,1.04],skaidrite:['m4',two,1.01],komandieris:['m4',two,1,1.02]},OWN=.5,FIRM=['gatis','klavs'],WHITE=.5,CLUMSY=.62; // FIRM: in summer the car the player brings does not count for them, so he needs a good one. Klāvs cannot follow the S4 on gravel with two driven wheels and simply does his best. A fourth figure is the same for snow, where more courage only makes him slide. CLUMSY: how much more careful than his own pace he may get, his strong car makes up for it
// Every boss has studs on snow. The first two are met before the player can pay for his own, from then on the goal is his time with them.
const BARE=['arvids','velta'],studded=(T,spec,name)=>BARE.includes(name)?spec:T.tune(spec,spec.id,{grip:T.tyres.radzes.snow[0]});
const kinds=['zigulis','twingo','t5','golf3','golf3t','gc8','gsx','c5','civic','xc60','e91','e91d','e46t','bmw','golf','bora','cls500','s4','audi80','passat','b6','a4','tt','superb','e36','e36ti','e39','e90','m4','m5e60','g63'];
const FIRSTS=['zigulis','twingo'];
const file='src/balance.js',only=kinds.includes(process.argv[2])?process.argv[2]:null,chosen=process.argv.slice(2).filter(a=>a in GOAL||a in AIM);
if(only){
 const {lap,tools:T}=await import('./race_check.mjs');
 const good={pace:.9,slip:.03},rows={},mean=f=>(f(1)+f(2))/2,done=new Set(),times={};
 for(const {id,rivals,drag} of T.races)for(const name of rivals){
  const who=drag?name+'2':name;
  if(done.has(who)||chosen.length&&!chosen.includes(who))continue;done.add(who);
  if(!T.bosses[name].real)continue;
  if(drag){
   // A straight: the engine alone decides, on snow the tyres.
   const kind=T.bosses[name].kind,route=T.routes[id],mine=snow=>Math.min(...[false,true].map(flat=>lap(route,only,snow?studded(T,T.specs[only],name):T.specs[only],T.SPRINT,snow,1,flat,true)));
   const his=(power,grip,snow)=>lap(route,kind,T.dragSpec(name,only,snow,[power,grip,grip]),T.SPRINT,snow,1,false,true);
   const find=(f,goal,low,high)=>{for(let k=0;k<11;k++){const m=(low+high)/2;f(m)>goal?low=m:high=m}return (low+high)/2};
   const white=mine(true)*GOAL[who]*(SNOW[who]??1),grip=find(g=>his(1,g,true),white,.3,2.5);
   rows[who]=[1,1,grip].map(v=>Math.round(v*1000)/1000);
   console.log('#',only,who,rows[who].join(' '),'alone',mine(false).toFixed(2),his(1,1,false).toFixed(2),'snow',white.toFixed(2),his(1,grip,true).toFixed(2));continue;
  }
  const b=T.bosses[who],route=T.routes[id],base=b.pace.bmw??b.pace;
  const mine=snow=>times[id+snow]??=mean(i=>lap(route,only,T.specs[only],good,snow,i));
  const his=(pace,snow)=>mean(i=>lap(route,b.kind,T.rivalSpec(name,only,snow),{pace:base*pace,slip:b.slip,bold:b.bold},snow,i));
  // The first two are met in the car the game begins with: a weak one must be enough for them.
  const [,parts,share,cold=share]=AIM[who],kind=BARE.includes(who)&&FIRSTS.includes(only)?only:AIM[who][0],spec=T.tuned(T.specs[kind],parts),aim=(snow,own)=>(snow?cold:share)*mean(i=>lap(route,kind,snow?studded(T,spec,name):spec,good,snow,i))**(1-own)*mine(snow)**own;
  // Past the grip of his tyres more courage only makes him slide, so the first pace that is quick enough counts, else the quickest.
  const first=(goal,snow,low,high,step)=>{
   let quickest=[Infinity,low],before=null;
   for(let p=low;p<=high;p+=step){const t=his(p,snow);if(t<quickest[0])quickest=[t,p];if(t<=goal)return before?before[1]+(p-before[1])*(before[0]-goal)/(before[0]-t):p;before=[t,p]}
   return quickest[1];
  };
  const goal=aim(false,FIRM.includes(who)?0:OWN),pace=first(goal,false,CLUMSY,Math.max(1.25,.98/base),.07),white=aim(true,WHITE)*(SNOW[who]??1),snow=first(white,true,.38,1.35,.12);
  rows[who]=[1,pace,snow].map(v=>Math.round(v*1000)/1000);
  console.log('#',only,who,rows[who].join(' '),'goal',goal.toFixed(1),'has',his(pace,false).toFixed(1),'snow',white.toFixed(1),his(snow,true).toFixed(1));
 }
 console.log(JSON.stringify(rows));process.exit();
}
const all=Object.fromEntries(kinds.map(k=>[k,{}])),old=chosen.length?(await import('../src/balance.js')).balance:{};
for(const w in old)for(const k in old[w])all[k][w]=old[w][k];
const queue=[...kinds]; // a process for each processor: all the cars at once need more memory than 16 GB
await Promise.all(Array.from({length:os.availableParallelism()},async()=>{for(let kind;kind=queue.shift();)await new Promise((ok,fail)=>{
 const p=spawn(process.execPath,['tools/balance.mjs',kind,...chosen],{stdio:['ignore','pipe','inherit']});let text='';
 p.stdout.on('data',d=>text+=d);p.on('close',code=>{if(code)return fail(Error(kind));const lines=text.trim().split('\n');console.log(lines.slice(0,-1).join('\n'));Object.assign(all[kind],JSON.parse(lines.at(-1)));ok()});
})}));
const who=[...new Set(kinds.flatMap(k=>Object.keys(all[k])))];
fs.writeFileSync(file,`// Made by tools/balance.mjs. Opponent: {the player's car: [power, pace, snow]}, see rivals.js.\nexport const balance={\n${who.map(w=>` ${w}:{${kinds.filter(k=>all[k][w]).map(k=>k+':['+all[k][w].join()+']').join()}}`).join(',\n')}\n};\n`);
console.log('written',file);
