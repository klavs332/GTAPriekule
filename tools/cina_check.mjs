// Measures how the opponents fight for places, without a screen: a computer driver sits in the player's seat.
//   node tools/cina_check.mjs                    all of RACES in summer
//   node tools/cina_check.mjs gatis izkrit1      only these; also "winter", and "viegli" or "gruti" for the level
//   SRC=../old/src node tools/cina_check.mjs     the same with another copy of the game, for "bija, ir"
//   "cinas": the player fights back as an opponent does, otherwise he only drives his line
//   PLAYER=src      with SRC: the player is driven by this copy in both, so that only the opponents differ
//   WHO=expert      only this driver, CAR=golf his car. "ace" is a person who is better than any computer: he gets 5 % more out of his tyres
//   SEEDS=4 repeats every race. A process for each processor.
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {build} from 'esbuild';
const RACES=['eduards','anda','dubults','klavs','gatis','barons','dzirnavas','kiwi','diena1','nakts2','radars1','izkrit1','lauku','vecpils'];
const TUNES=[['average',null],['good',null],['good',{turbo:true,sprauslas:true,ecu:12}],['expert',null],['expert',{turbo:true,sprauslas:true,ecu:12}],['ace',null],['ace',{turbo:true,sprauslas:true,ecu:12}],['ace',{hibrids:true,lielsprauslas:true,stage2:41,amortizatori:true}]].filter(([w])=>!process.env.WHO||process.env.WHO.split(',').includes(w)),players={average:{pace:.70,slip:.09},good:{pace:.86,slip:.03},expert:{pace:.95,slip:.015},ace:{pace:.98,slip:.01,hold:1.05}};
const args=process.argv.slice(2),snow=args.includes('winter'),fighter=args.includes('cinas'),level=args.find(a=>['viegli','normali','gruti'].includes(a))||'normali',seeds=Number(process.env.SEEDS||2);
let ids=args.filter(a=>!['winter','cinas','viegli','normali','gruti'].includes(a)&&!a.startsWith('--'));if(!ids.length)ids=RACES;
if(!args.includes('--one')){
 const queue=[...ids],all=[];
 await Promise.all(Array.from({length:+(process.env.W||os.availableParallelism())},async()=>{while(queue.length){const id=queue.shift();await new Promise((ok,fail)=>{
  const p=spawn(process.execPath,[process.argv[1],'--one',id,level,...snow?['winter']:[],...fighter?['cinas']:[]],{stdio:['ignore','pipe','inherit']});let text='';
  p.stdout.on('data',d=>text+=d);p.on('close',c=>{if(c)return fail(Error(id));all.push(...JSON.parse(text));ok()});
 })}}));
 const sum=(l,k)=>l.reduce((a,o)=>a+(o[k]??0),0),row=l=>{const t=sum(l,'time'),r=sum(l,'driven');return {
  races:l.length,won:l.filter(o=>o.won).length,'player ahead s':+(sum(l,'lead')/l.length).toFixed(2),'m ahead at 12 s':+(sum(l,'early')/l.length).toFixed(1),'margin s':+(sum(l,'margin')/l.length).toFixed(1),'places changed':+(sum(l,'swaps')/l.length).toFixed(1),
  'answered within 20 s':+(sum(l,'answers')/l.length).toFixed(2),'within 15 m %':+(sum(l,'close')/t*100).toFixed(1),'side by side %':+(sum(l,'beside')/t*100).toFixed(1),'fighting %':+(sum(l,'fought')/t*100).toFixed(1),'longest fight s':+(sum(l,'longest')/l.length).toFixed(1),
  'hits on player':+(sum(l,'hits')/l.length).toFixed(1),'hard ones':+(sum(l,'hard')/l.length).toFixed(2),'rivals touching %':+(sum(l,'touch')/t*100).toFixed(2),'off road %':+(sum(l,'off')/r*100).toFixed(2),'wheel turns /s':+(sum(l,'turns')/r).toFixed(2),'us a step':+(sum(l,'us')/l.length).toFixed(0)}};
 const table=Object.fromEntries(ids.map(id=>[id,row(all.filter(o=>o.id===id))]));table.ALL=row(all);for(const w of new Set(all.map(o=>o.who)))table[w]=row(all.filter(o=>o.who===w));console.table(table);
 const moves={};for(const o of all)for(const k in o.moves)moves[k]=(moves[k]||0)+o.moves[k];
 const driven=sum(all,'driven');console.log('moves, % of the time of an opponent:',Object.entries(moves).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+(v/driven*100).toFixed(1)).join(', '));
 for(const [what,key] of [['hits on the player, by what the other one was doing','blows'],['seconds off the road','offs']]){const l={};for(const o of all)for(const k in o[key])l[k]=(l[k]||0)+o[key][k];console.log(what+':',Object.entries(l).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+v.toFixed(0)).join(', '))}
 process.exit();
}
const src=path.resolve(process.env.SRC||'src');
const load=async src=>{const out=await build({stdin:{resolveDir:src,contents:"export * from './town.js';export * from './rivals.js';export {tuned} from './tuning.js';export {restoreObjects,takeHits,advanceImpacts} from './impacts.js'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});return import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'))};
const T=await load(src),P=process.env.PLAYER?await load(path.resolve(process.env.PLAYER)):T,rows=[],long={},tally=(o,k,v)=>o[k||'none']=(o[k||'none']||0)+v;
for(const [who,tune] of TUNES)for(let seed=1;seed<=seeds;seed++){
 T.restoreObjects();
 const kind=process.env.CAR||'bmw',spec=tune||snow?T.tuned(T.specs[kind],{...tune,...snow&&tune&&{radzes:true}}):T.specs[kind],car={...T.car,speed:0,slip:0,turn:0,steer:0,kind,spec,phys:null},{hold=1}=players[who],r=T.race({id:ids[0],snow,seed:seed*77+5,player:car,level});Object.assign(car,r.grid);if(hold>1)car.spec={...spec,tyre:{...spec.tyre,grip:spec.tyre.grip*hold}};
 let n=seed;const random=()=>(n=(n*16807)%2147483647)/2147483647;random();
 const me=P.pilot(car,r.route,{...players[who],...fighter&&{bold:.6}},{snow,random,at:r.route.first,...fighter&&{style:'balanced',standing:()=>null}}),o={id:ids[0],who,swaps:0,answers:0,fought:0,close:0,beside:0,longest:0,hits:0,hard:0,touch:0,off:0,turns:0,driven:0,moves:{},offs:{},blows:{},us:0};
 const line=T.racingLine(r.route),away=a=>{const i=a.c.pilot.index,l=(a.car.x-line.x[i])*line.cx[i]+(a.car.z-line.z[i])*line.cz[i]+line.off[i];return Math.max(line.low[i]-l,l-line.high[i])}; // metres past where the middle of his car belongs
 const all=[{car,far:()=>r.route.length-r.left},...r.cars.map(c=>({car:c.car,c,far:()=>c.track.metres}))],order=new Map();let fight=0,lost=0,steps=0,sincehit=1,film=[],beside=[];
 while(r.state!=='done'&&steps<60000){
  steps++;const run=r.state==='run',input=me.step(.01,1,r.cars.filter(c=>!c.gone).map(c=>c.car),run&&r.time>.25);
  // The driver of the career drives as if nobody were beside him. A person does not steer into the car next to him, so this one does not either.
  for(const [k,{car:c,gone}] of r.cars.entries())if(!gone&&car.speed>4){
   const dx=c.x-car.x,dz=c.z-car.z,along=dx*Math.sin(car.dir)-dz*Math.cos(car.dir),side=dz*Math.sin(car.dir)+dx*Math.cos(car.dir),near=Math.abs(side),comes=((beside[k]??near)-near)/.01;beside[k]=near;
   if(Math.abs(along)<5&&near>1.2&&near<4.5){
    const to=Math.sign(side),push=Math.min(1,Math.max(0,.6*(2.5-near)+.35*comes)),now=(input.right-input.left)*to,then=Math.min(now,Math.max(-.12,now-push))*to;
    input.right=Math.max(0,then);input.left=Math.max(0,-then);
   }
  }
  if(r.state!=='countdown')T.drive(.01,input,undefined,snow,car);
  if(process.env.WHY&&steps%15===0){const c=r.cars.reduce((a,b)=>Math.hypot(b.car.x-car.x,b.car.z-car.z)<Math.hypot(a.car.x-car.x,a.car.z-car.z)?b:a),f=Math.sin(car.dir),g=-Math.cos(car.dir),dx=c.car.x-car.x,dz=c.car.z-car.z,L=T.racingLine(r.route),lat=(k,c)=>((c.x-L.x[k])*L.cx[k]+(c.z-L.z[k])*L.cz[k]+L.off[k]).toFixed(1);
   film.push(c.id+' '+(c.pilot.move||'-')+' a'+(dx*f+dz*g).toFixed(1)+' s'+(dz*f-dx*g).toFixed(1)+' v'+c.car.speed.toFixed(0)+'/'+car.speed.toFixed(0)+' lat'+lat(c.pilot.index,c.car)+'/'+lat(me.index,car)+' road'+L.low[c.pilot.index].toFixed(1)+'..'+L.high[c.pilot.index].toFixed(1));if(film.length>12)film.shift()}
  const from=performance.now(),hit=r.step(.01,car);o.us+=performance.now()-from;sincehit+=.01;if(hit>.3)for(const a of all)if(a.c&&Math.hypot(a.car.x-car.x,a.car.z-car.z)<6)a.bumped=true;if(hit>1&&sincehit>.5){o.hits++;if(hit>3){o.hard++;if(process.env.WHY)console.error('HARD',o.id,seed,who,'t',r.time.toFixed(1),hit.toFixed(1),(film||[]).filter((_,i)=>i%2===0).join(' | '))}sincehit=0;const c=r.cars.reduce((a,b)=>Math.hypot(b.car.x-car.x,b.car.z-car.z)<Math.hypot(a.car.x-car.x,a.car.z-car.z)?b:a),ahead=(c.car.x-car.x)*Math.sin(car.dir)-(c.car.z-car.z)*Math.cos(car.dir);tally(o.blows,(c.pilot.move||'none')+(ahead>2.5?' in front':ahead<-2.5?' behind':' beside'),1)}
  T.advanceImpacts(.01);T.takeHits();if(!run||r.time<4)continue;
  if(o.early==null&&r.time>=12)o.early=all[0].far()-Math.max(...all.slice(1).map(a=>a.far()));
  let close=false,pair=false,touch=false;
  all.forEach((a,i)=>{
   if(a.c&&(a.c.gone||a.c.track.time!==null))return;
   if(a.c){o.driven+=.01;const m=a.c.pilot.move;if(steps%30===0){(a.trail??=[]).push((m||'-')+(a.c.pilot.craft?.slip?'!'+a.c.pilot.craft.slip:'')+(a.bumped?'*':''));a.bumped=false;if(a.trail.length>10)a.trail.shift()}if(m)o.moves[m]=(o.moves[m]||0)+.01;
    if(steps%10===0&&away(a)>1){o.off+=.1;tally(o.offs,m,.1);if(process.env.WHY&&!(a.quiet>steps))console.error(o.id,seed,who,a.c.id,'t',r.time.toFixed(1),'v',a.car.speed.toFixed(1),'slip',a.car.slip.toFixed(2),'before:',(a.trail||[]).join(' '));a.quiet=steps+300;if(process.env.WHY)tally(long,o.id+' '+seed+' '+who+' '+a.c.id+' '+a.c.kind+' '+Math.floor(r.time/12)*12,.1)}
    const w=a.car.steer/.3,s=w>.08?1:w<-.08?-1:0;if(s&&a.was&&s!==a.was&&steps-a.at<60)o.turns++;if(s){if(s!==a.was)a.at=steps;a.was=s}}
   for(let j=0;j<i;j++){const b=all[j];if(b.c&&(b.c.gone||b.c.track.time!==null))continue;
    const dx=b.car.x-a.car.x,dz=b.car.z-a.car.z,f=Math.sin(a.car.dir),g=-Math.cos(a.car.dir),along=Math.abs(dx*f+dz*g),side=Math.abs(dx*-g+dz*f);
    if(!b.c&&along<15&&side<8)close=true;if(along<4.5&&side>1.4&&side<4.5)pair=true;if(b.c&&along<4.3&&side<1.8)touch=true;
    // A place has changed hands when the other one has been five metres ahead for a second.
    const d=a.far()-b.far(),key=i*9+j,q=order.get(key)||{ahead:Math.sign(d),t:0};if(Math.abs(d)>5&&Math.sign(d)!==q.ahead){if((q.t+=.01)>1){q.ahead=Math.sign(d);q.t=0;o.swaps++;if(r.time-(q.last??-99)<20)o.answers++;q.last=r.time}}else q.t=0;order.set(key,q)}
  });
  if(close)o.close+=.01;
  // A fight is less than 1.2 seconds apart, however fast they are, and ends when it is more for three seconds.
  const mine_=r.route.length-r.left,duel=r.cars.some(c=>!c.gone&&c.track.time===null&&Math.abs(c.track.metres-mine_)<Math.max(8,1.2*car.speed));
  if(duel){o.fought+=.01;fight+=.01;lost=0;o.longest=Math.max(o.longest,fight)}else if((lost+=.01)>3)fight=0;if(pair)o.beside+=.01;if(touch)o.touch+=.01;
 }
 const times=r.result?.order?.filter(x=>!x.me).map(x=>x.time??999)||[999],mine=r.result?.time;
 o.time=r.time;o.us=o.us/steps*1000;o.won=!!r.result?.won;o.margin=mine==null||!r.result.order||r.knock||r.table?0:Math.min(30,Math.abs(Math.min(...times)-mine));o.lead=mine==null||!r.result.order||r.knock||r.table?0:Math.max(-30,Math.min(30,Math.min(...times)-mine));rows.push(o);
}
if(process.env.WHY)for(const k in long)if(long[k]>1.5)console.error('LONG',k,long[k].toFixed(1));
console.log(JSON.stringify(rows));
