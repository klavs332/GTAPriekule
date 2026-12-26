// How near the hidden rating of src/rating.js is to what the computer driver really needs, for every car at five stages.
//   node tools/rating.mjs    about 40 seconds. Run it after a change of the physics or with a new car.
import os from 'node:os';
import {spawn} from 'node:child_process';
const [part,of]=process.argv.slice(2).map(Number),TRACKS=['diena1','nakts1','radars1'];
if(of){
 const {lap,tools:T}=await import('./race_check.mjs'),all={hibrids:true,lielsprauslas:true,kompresors:true};let i=0;
 const rest={radzes:true,riepas:'trases',salons:true,kausi:true,stikli:true,karbons:true,amortizatori:true,stabilizatori:true};
 for(const kind in T.specs)if(!['getz','golf3t'].includes(kind)&&i++%of===part)for(const [stage,t] of [{},{ecu:10},{turbo:true,sprauslas:true,ecu:12},{...all,stage2:38},{...all,...rest,stage2:45}].entries()){
  const spec=T.tuned(T.specs[kind],Object.fromEntries(Object.entries(t).filter(([p])=>!(p in T.parts)||T.fits(kind,p)))),row={name:kind+' '+stage};
  for(const snow of [false,true])for(const drag of [false,true])row[(drag?'drags':'aplis')+(snow?', ziema':'')]=[T.rating(spec,{drag,snow}),
   ...drag?[lap(T.routes.drags1,kind,spec,T.SPRINT,snow,1,false,true)]:TRACKS.map(id=>lap(T.routes[id],kind,spec,{pace:snow?.7:.86,slip:0},snow,1))];
  console.log(JSON.stringify(row));
 }
 process.exit();
}
const n=Math.max(1,Math.min(4,os.availableParallelism())),rows=(await Promise.all(Array.from({length:n},(_,k)=>new Promise((ok,fail)=>{
 const p=spawn(process.execPath,['tools/rating.mjs',k,n],{stdio:['ignore','pipe','inherit']});let text='';
 p.stdout.on('data',d=>text+=d);p.on('close',code=>code?fail(Error('part '+k)):ok(text.trim().split('\n').map(l=>JSON.parse(l))));
})))).flat(),middle=l=>[...l].sort((a,b)=>a-b)[l.length>>1];
for(const what of Object.keys(rows[0]).filter(k=>k!=='name')){
 // Every track counts the same: a time is a share of the middle one there.
 const mid=rows[0][what].map((_,i)=>middle(rows.map(r=>r[what][i]))),x=rows.map(r=>Math.log(r[what][0]/mid[0])),y=rows.map(r=>Math.log(r[what].slice(1).reduce((s,t,i)=>s+t/mid[i+1],0)/(mid.length-1)));
 const off=x.map((v,i)=>y[i]-v),m=middle(off),worst=off.map((v,i)=>[(v-m)*100,rows[i].name]).sort((a,b)=>Math.abs(b[0])-Math.abs(a[0]));
 console.log(what.padEnd(14),'parasti garām par',middle(worst.map(w=>Math.abs(w[0]))).toFixed(1)+' %, visvairāk',worst.slice(0,5).map(([v,name])=>name+' '+(v>0?'+':'')+v.toFixed(1)+' %').join(', '));
}
