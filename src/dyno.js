import {clamp} from './height.js';
import {curve,governed} from './dynamics.js';
// A pull on the rolling road at Gatis'. The engine is the one from the car's spec with
// its turbo lag and smoke limit, so the graph shows what the car really has.
// `engine` looks like car.engine, which is why the sound and the smoke work by themselves.
const FROM=1300,SWEEP=8.5;
export function dyno(spec){
 const E=spec.engine,cut=E.limiter.cut,soft=governed(E.limiter);
 const engine={rpm:E.idle,gear:3,shift:0,throttle:0,load:0,boost:0,cutting:false,limiting:false,time:0,events:[]};
 const run={engine,phase:'start',time:0,points:[],kw:0,ps:0,rpm:0,nm:0,at:0,now:{kw:0,nm:0},wheel:0,progress:0};
 let since=9,held=0;
 run.step=dt=>{
  for(let k=0;k<5;k++)tick(dt/5);
  if(engine.events.length>64)engine.events.splice(0,engine.events.length-64);
  return run.phase!=='done';
 };
 function tick(s){
  engine.time+=s;run.time+=s;since+=s;
  let pull=0;
  if(run.phase==='start'){
   engine.rpm+=(FROM-engine.rpm)*(1-Math.exp(-s*2.4));pull=.12;
   if(run.time>1.9)run.phase='sweep';
  }else if(run.phase==='sweep'){
   pull=1;engine.rpm=Math.min(cut,engine.rpm+s*(cut-FROM)/SWEEP);
   if(engine.rpm>=cut)run.phase='cut';
  }else if(run.phase==='cut'){
   held+=s;pull=soft||(engine.cutting?0:1);
   if(soft);
   else if(engine.cutting&&since>=E.limiter.off){engine.cutting=false;since=0;engine.events.push([engine.time,0])}
   else if(!engine.cutting&&since>=E.limiter.on){engine.cutting=true;since=0;engine.events.push([engine.time,1])}
   engine.rpm=cut-(engine.cutting?40:0);
   if(held>1.1){run.phase='coast';if(engine.cutting)engine.events.push([engine.time,0]);engine.cutting=false}
  }else{
   engine.rpm+=(E.idle-engine.rpm)*(1-Math.exp(-s*1.5));
   if(engine.rpm<E.idle+60)run.phase='done'; // and idles on until the driver leaves
  }
  engine.limiting=run.phase==='cut';
  const goal=pull*curve(E.boost,engine.rpm);
  engine.boost+=(goal-engine.boost)*(1-Math.exp(-s/(goal>engine.boost?curve(E.spool,engine.rpm):.3)));
  const air=E.breathe+(1-E.breathe)*Math.min(1,engine.boost/Math.max(.05,curve(E.boost,engine.rpm)));
  engine.throttle+=clamp((run.phase==='sweep'||run.phase==='cut'?1:pull)-engine.throttle,-s*8,s*8);engine.load=pull*air;
  const nm=pull*curve(E.torque,engine.rpm)*air,kw=nm*engine.rpm/9549.3;
  run.now={nm,kw};run.wheel=engine.rpm/9.5493/(spec.gearbox.ratios[3]*spec.gearbox.final)*spec.wheel.radius;
  if(run.phase!=='sweep')return;
  run.progress=(engine.rpm-FROM)/(cut-FROM);
  if(kw>run.kw)Object.assign(run,{kw,ps:kw*1.35962,rpm:engine.rpm});
  if(nm>run.nm)Object.assign(run,{nm,at:engine.rpm});
  const last=run.points.at(-1);
  if(!last||engine.rpm-last[0]>=20)run.points.push([engine.rpm,kw,nm]);
 }
 return run;
}
