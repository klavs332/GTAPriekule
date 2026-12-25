// Do the revs fall and stay down while a car with four driven wheels slides on full throttle?
//   node tools/slide_revs.mjs [trace]
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:"export {move} from './dynamics.js';export {specs} from './specs.js';export {tuned,stock} from './tuning.js'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary'}});
const {move,specs,tuned,stock}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const none={forward:false,back:false,left:false,right:false,hand:false},DEG=180/Math.PI,big={...stock(),hibrids:true,lielsprauslas:true,stage2:40};
const cars={s4:specs.s4,'s4 Stage 2':tuned(specs.s4,big),tt:specs.tt,'tt Stage 2':tuned(specs.tt,big),superb:specs.superb,'golf 4Motion Stage 2':tuned(specs.golf,{...big,pilnpiedzina:true}),bmw:specs.bmw};
const ways={
 'full lock':()=>({right:true}),
 'caught at 20-32 degrees':(t,s)=>({right:s<20,left:s>32}),
 'steering let go every second':t=>({right:t%1.6<1}),
 'handbrake first':(t,s)=>t<.7?{right:true,hand:true}:{right:s<20,left:s>32},
 'side to side':t=>t%4<2?{right:true}:{left:true},
 'shoved':(t,s,c,i)=>{if(i===150)c.speed-=1.2;return {right:s<20,left:s>32}}};
for(const [name,spec] of Object.entries(cars))for(const [ground,type,snow] of [['dry',0,false],['gravel',1,false],['snow',0,true]]){
 const rows=[];
 for(const [way,keys] of Object.entries(ways)){
  let n=0,low=0,worst=0,where='',sum=0;
  for(const kmh of [30,45,60,75,90,110]){
   const c={dir:0,speed:0,slip:0,steer:0,turn:0,spin:0};while(c.speed*3.6<kmh)move(c,.01,{...none,forward:true},type,0,spec,snow);let run=0;const log=[];
   for(let i=0;i<800;i++){c.dir+=move(c,.01,{...none,forward:true,...keys(i/100,-c.slip*DEG,c,i)},type,0,spec,snow);const r=c.engine.rpm/spec.engine.limiter.cut;
    if(i%25===0)log.push((c.speed*3.6).toFixed(0)+'/'+(c.slip*DEG).toFixed(0)+'°/'+(c.engine.gear+1)+'/'+c.engine.rpm.toFixed(0));
    if(i>70&&Math.abs(c.slip)*DEG>8&&c.speed>4){n++;sum+=r;if(r<.45){low++;run++;if(run>worst){worst=run;where=kmh+' km/h'}}else run=0}else run=0}
   if(process.argv[2]==='trace'&&worst>80&&where.startsWith(kmh+' '))console.log('   ',name,ground,way,kmh,log.join(' '));
  }
  rows.push(`${way}: ${(100*sum/n).toFixed(0)}%, low ${(100*low/n).toFixed(0)}%, ${(worst/100).toFixed(1)} s ${where}`);
 }
 console.log(name+' '+ground+' | '+rows.join(' | '));
}
