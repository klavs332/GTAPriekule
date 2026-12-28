// Measures the duel without a screen: a computer driver sits in the player's seat, leads on a way of his own and follows and overtakes behind.
//   node tools/duelis_check.mjs                 in summer; also "winter", and "viegli" or "gruti" for the level
//   SRC=../old/src node tools/duelis_check.mjs  the same with another copy of the game, for "bija, ir"
//   SEEDS=20 duels of every kind. A process for each processor.
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {build} from 'esbuild';
const args=process.argv.slice(2),snow=args.includes('winter'),level=args.find(a=>['viegli','normali','gruti'].includes(a))||'normali',seeds=Number(process.env.SEEDS||12),PACES=[.62,.72,.82];
if(!args.includes('--one')){
 const jobs=Array.from({length:seeds},(_,i)=>i+1),all=[];
 await Promise.all(Array.from({length:os.availableParallelism()},async(_,w)=>{const mine=jobs.filter(j=>j%os.availableParallelism()===w);if(!mine.length)return;await new Promise((ok,fail)=>{
  const p=spawn(process.execPath,[process.argv[1],'--one',level,...snow?['winter']:[],...mine],{stdio:['ignore','pipe','inherit']});let text='';
  p.stdout.on('data',d=>text+=d);p.on('close',c=>{if(c)return fail(Error('duel'));all.push(...JSON.parse(text));ok()})})}));
 const sum=(l,k)=>l.reduce((a,o)=>a+o[k],0),row=l=>{const t=sum(l,'time');return {duels:l.length,won:l.filter(o=>o.won).length,'seconds':+(t/l.length).toFixed(0),'within 15 m %':+(sum(l,'close')/t*100).toFixed(1),'side by side %':+(sum(l,'beside')/t*100).toFixed(1),
  'lead changes':+(sum(l,'swaps')/l.length).toFixed(1),hits:+(sum(l,'hits')/l.length).toFixed(1),'hard ones':+(sum(l,'hard')/l.length).toFixed(2),'he fights %':+(sum(l,'moves')/t*100).toFixed(1)}};
 const table=Object.fromEntries(PACES.map(p=>['pace '+p,row(all.filter(o=>o.pace===p))]));table.ALL=row(all);console.table(table);
 const why={};for(const o of all)why[(o.won?'player ':'opponent ')+o.why]=(why[(o.won?'player ':'opponent ')+o.why]||0)+1;console.log(why);process.exit();
}
const src=path.resolve(process.env.SRC||'src'),dice=n=>()=>(n=n*16807%2147483647)/2147483647;
const out=await build({stdin:{resolveDir:src,contents:"export * from './leader.js';export {follower} from './police.js';export {roam} from './roam.js';export {car,drive,wrap,specs} from './town.js';export {restoreObjects,takeHits,advanceImpacts} from './impacts.js'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
const G=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64')),rows=[];
for(const seed of args.filter(a=>/^\d+$/.test(a)).map(Number))for(const pace of PACES){
 G.restoreObjects();const r=G.leader({id:seed%2?'lideris1':'anda2',snow,seed:seed*31+7,level,first:seed%4<2?'me':'he'}),me={...G.car,...r.grid,speed:0,slip:0,turn:0,steer:0,kind:'bmw',spec:G.specs.bmw,phys:null},his=r.cars[0].car,random=dice(seed*991);
 const o={pace,time:0,close:0,beside:0,swaps:0,hits:0,hard:0,moves:0};let way=[],plan=null,pilot=null,leads=null,run=0,pass=0,rest=3,quiet=0;
 while(r.state!=='done'&&o.time<400){
  if(r.state!=='run'){G.drive(.01,r.rolling||{forward:0,back:1,left:0,right:0,hand:true},undefined,snow,me);r.step(.01,me);G.advanceImpacts(.01);G.takeHits();if(r.state==='run'){way=[];plan=pilot=null;leads=null}continue}
  o.time+=.01;const d=r.duel,last=way.at(-1);if(!last||Math.hypot(his.x-last[0],his.z-last[1])>=2)way.push([his.x,his.z]);
  if(leads!==null&&d.leads!==leads&&d.run===run)o.swaps++;if(d.leads!==leads||d.run!==run){plan=pilot=null;pass=0}leads=d.leads;run=d.run;
  const f=Math.sin(me.dir),g=-Math.cos(me.dir),dx=his.x-me.x,dz=his.z-me.z,along=dx*f+dz*g,side=dz*f-dx*g,far=Math.hypot(dx,dz);rest-=.01;
  if(!leads&&pass<=0&&rest<0&&along>4&&along<14&&me.speed>8&&Math.abs(G.wrap(his.dir-me.dir))<.12){pass=5;rest=9;plan=pilot=null}
  if(pass>0&&((pass-=.01)<=0||along>5&&Math.abs(G.wrap(his.dir-me.dir))>.3)){pass=0;plan=pilot=null}
  if(leads||pass>0){if(!plan){plan=G.roam(me.x,me.z,me.dir,leads?random:null).grow(600);pilot=G.follower(me,plan.points,{snow,keen:true})}if(plan.points.length-pilot.at<150)plan.grow(400)}
  else if(!pilot||pilot.trail!==way){let at=0,best=1e9;way.forEach(([x,z],i)=>{const q=Math.hypot(x-me.x,z-me.z);if(q<best){best=q;at=i}});if(way.length<4||best>25)way.unshift([me.x,me.z]),at=0;pilot=G.follower(me,way,{snow,at,keen:true});pilot.trail=way}
  pilot.side=pass>0&&along>-6?(side>0?-1:1)*2.4:0;
  const input=pilot.step(.01,pace,!leads&&pass<=0?his:null,5.5);
  if(Math.abs(along)<5&&Math.abs(side)>1.2&&Math.abs(side)<2.4){if(side>0)input.right=0;else input.left=0} // nobody steers into the one beside him
  G.drive(.01,input,undefined,snow,me);const hit=r.step(.01,me);G.advanceImpacts(.01);G.takeHits();quiet-=.01;
  if(hit>1&&quiet<0){o.hits++;quiet=.5;if(hit>3)o.hard++}if(r.move)o.moves+=.01;if(far<15)o.close+=.01;if(Math.abs(along)<4.5&&Math.abs(side)>1.4&&Math.abs(side)<4.5)o.beside+=.01;
 }
 o.won=!!r.result?.won;o.why=r.result?.why||'none';rows.push(o);
}
console.log(JSON.stringify(rows));
