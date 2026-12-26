// Four-wheel drive with full throttle and full lock: angle, revs, wheelspin and speed on each surface.
//   node tools/awd_check.mjs [trace]
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:"export {move} from './dynamics.js';export {specs} from './specs.js';export {tuned,stock,peak} from './tuning.js'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary'}});
const {move,specs,tuned,stock,peak}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const DT=.01,DEG=180/Math.PI,trace=process.argv[2]==='trace',none={forward:false,back:false,left:false,right:false,hand:false};
const big={...stock(),hibrids:true,lielsprauslas:true,stage2:40};
const cars={'golf 4Motion':tuned(specs.golf,{...stock(),pilnpiedzina:true}),'golf 4Motion Stage 1':tuned(specs.golf,{...stock(),turbo:true,sprauslas:true,ecu:15,pilnpiedzina:true}),'golf 4Motion Stage 2':tuned(specs.golf,{...big,pilnpiedzina:true}),'bora 4Motion Stage 2':tuned(specs.bora,{...big,pilnpiedzina:true}),'a4':specs.a4,'s4':specs.s4,'s4 Stage 2':tuned(specs.s4,big)};
for(const [name,spec] of Object.entries(cars)){
 console.log(`\n${name}, ${peak(spec).ps.toFixed(0)} PS, cut ${spec.engine.limiter.cut}`);
 for(const [ground,type,snow] of [['dry',0,false],['gravel',1,false],['snow',0,true],['snowy gravel',1,true]])for(const start of [0,30,50,70,90,130]){
  const c={dir:0,speed:0,slip:0,steer:0,turn:0,spin:0},go=k=>{c.dir+=move(c,DT,{...none,...k},type,0,spec,snow)};
  for(let n=0;n<6000&&c.speed*3.6<start;n++)go({forward:true});
  let most=0,sum=0,rpm=0,spin=0,cut=0;const log=[];
  for(let i=0;i<600;i++){go({forward:true,right:true});const s=Math.abs(c.slip)*DEG;most=Math.max(most,s);rpm=Math.max(rpm,c.engine.rpm);cut+=c.engine.limiting?DT:0;if(i>=300){sum+=s/300;spin+=c.spin*3.6/300}
   if(i%50===49)log.push(`${(c.speed*3.6).toFixed(0)}km/h ${s.toFixed(0)}° ${c.engine.gear+1}/${c.engine.rpm.toFixed(0)} e${c.phys.ease.toFixed(1)}`)}
  const last=c.engine.rpm;for(let i=0;i<300;i++)go({forward:true});
  console.log(`  ${ground} ${start}: angle max ${most.toFixed(0)} held ${sum.toFixed(0)}, rpm max ${rpm.toFixed(0)} end ${last.toFixed(0)}, at the cut ${cut.toFixed(1)} s, spin ${spin.toFixed(0)} km/h, let go ${(Math.abs(c.slip)*DEG).toFixed(0)}`);
  if(trace)console.log('     '+log.join(' | '));
 }
}
