// Where the torque goes and which axle slides first, on dry asphalt, for every car with four driven wheels.
//   node tools/quattro_check.mjs
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:"export {move} from './dynamics.js';export {specs} from './specs.js';export {tuned,stock} from './tuning.js'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary'}});
const {move,specs,tuned,stock}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const none={forward:false,back:false,left:false,right:false,hand:false},DEG=180/Math.PI,four={...stock(),pilnpiedzina:true},big={hibrids:true,lielsprauslas:true,stage2:40};
const cars={a4:specs.a4,'a4 Stage 2':tuned(specs.a4,{...stock(),...big}),s4:specs.s4,'s4 Stage 2':tuned(specs.s4,{...stock(),...big}),tt:specs.tt,'tt Stage 2':tuned(specs.tt,{...stock(),...big}),superb:specs.superb,
 'golf 4Motion':tuned(specs.golf,four),'golf 4Motion 50/50':tuned(specs.golf,{...four,blokets:true}),'golf 4Motion Stage 2':tuned(specs.golf,{...four,...big}),'golf 4Motion 50/50 Stage 2':tuned(specs.golf,{...four,...big,blokets:true})};
const share=p=>Math.abs(p.nmF+p.nmR)<1?'coasting':(100*p.nmF/(p.nmF+p.nmR)).toFixed(0)+'/'+(100*p.nmR/(p.nmF+p.nmR)).toFixed(0);
for(const [name,spec] of Object.entries(cars)){
 const to=kmh=>{const c={dir:0,speed:0,slip:0,steer:0,turn:0,spin:0};while(c.speed*3.6<kmh)move(c,.01,{...none,forward:true},0,0,spec);return c};
 const cruise=to(60);for(let i=0;i<150;i++)move(cruise,.01,{...none,forward:.4},0,0,spec);
 console.log(name+': 60 km/h with a little throttle, front/rear '+share(cruise.phys));
 for(const [what,k] of [['full throttle',1],['half throttle',.5],['no throttle',0]])for(const kmh of [50,80,110]){
  const c=to(kmh);let front=0,rear=0,most=0,at=0;
  for(let i=1;i<=400;i++){move(c,.01,{...none,right:true,forward:k},0,0,spec);const p=c.phys;
   if(!front&&Math.abs(p.af)>spec.tyre.front)front=i/100;if(!rear&&Math.abs(p.ar)>spec.tyre.rear)rear=i/100;const s=Math.abs(c.slip)*DEG;if(s>most&&c.speed>8){most=s;at=i/100}}
  console.log(`  ${what}, ${kmh} km/h: front slides after ${front||'-'} s, rear after ${rear||'-'} s, tail out ${most.toFixed(0)}° at ${at} s, in the end ${(Math.abs(c.slip)*DEG).toFixed(0)}° and ${(c.speed*3.6).toFixed(0)} km/h`+(k?', '+share(c.phys):''));
 }
}
