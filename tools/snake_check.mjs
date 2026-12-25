// How far the tail of a quattro swings over to the other side when a slide ends, in degrees: first swing over, second one back.
//   node tools/snake_check.mjs [dry feel, a comma list to try]
import {build} from 'esbuild';
const out=await build({stdin:{resolveDir:'src',contents:"export {move} from './dynamics.js';export {specs} from './specs.js';export {tuned,stock} from './tuning.js'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary'}});
const {move,specs,tuned,stock}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const none={forward:false,back:false,left:false,right:false,hand:false},big={...stock(),hibrids:true,lielsprauslas:true,stage2:40};
const cars={s4:specs.s4,'s4 Stage 2':tuned(specs.s4,big),tt:specs.tt,'tt Stage 2':tuned(specs.tt,big)};
const ways={
 'steering let go':(t,s,o)=>({}),
 'gas and steering let go':(t,s,o)=>({forward:false}),
 'countersteered':(t,s,o)=>o.done?{}:s>4?{left:true}:(o.done=true,{}),
 'countersteered late':(t,s,o)=>(o.end??=s<2?t:undefined,o.end===undefined||t<o.end+.15?{left:true}:{}),
 'after the handbrake':null};
const tries=process.argv[2]?.split(',').map(Number)||[null];
for(const feel of tries)for(const [name,base] of Object.entries(cars))for(const [ground,type,snow] of [['dry',0,false],['gravel',1,false],['snow',0,true]]){
 const spec=feel===null?base:{...base,coupling:{...base.coupling,dry:{...base.coupling.dry,feel},gravel:{...base.coupling.gravel,feel:feel+.05}}};
 console.log((feel??'')+' '+name+' '+ground+' | '+Object.entries(ways).map(([way,keys])=>{
  const over=[],back=[];
  for(const kmh of [50,70,90,110]){
   const c={dir:0,speed:0,slip:0,steer:0,turn:0,spin:0},go=k=>{c.dir+=move(c,.01,{...none,forward:true,...k},type,0,spec,snow);return -c.slip*57.3};
   while(c.speed*3.6<kmh)go({});
   for(let i=0;i<(keys?150:55);i++)go({right:true,hand:!keys});
   let o={},s=-c.slip*57.3,a=0,b=0;for(let i=0;i<400;i++){s=go((keys||ways['steering let go'])(i/100,s,o));if(c.speed<3)break;a=Math.max(a,-s);if(a>1&&s>0)b=Math.max(b,s)}
   over.push(a.toFixed(0));back.push(b.toFixed(0));
  }return way+': '+over.join(' ')+' / '+back.join(' ')}).join(' | '));
}
