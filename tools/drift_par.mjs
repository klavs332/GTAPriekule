// What drivers get out of every car in a minute on the runway, and writes src/drift-par.js.
//   node tools/drift_par.mjs          all cars, one process each
//   node tools/drift_par.mjs bmw      only this one, printed
// The driver uses keys only: a run-up, a flick with the handbrake, then steering against the
// slide. Many ways of doing that are tried. About two minutes for all cars.
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {build} from 'esbuild';
const kinds=['t5','classic','xc60','e91','e46t','bmw','golf','bora','cls500'],kind=process.argv[2];
export async function load(){
 const out=await build({stdin:{resolveDir:'src',contents:"export * from './town.js';export * from './drift.js';export * from './airfield.js'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
 return import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
}
/** One minute with this way of driving. */
export function minute(T,kind,snow,way){
 const r=T.contest({id:'eduards2',snow,against:kind}),car={...T.car,...r.grid,speed:0,slip:0,turn:0,steer:0,spin:0,kind,spec:T.specs[kind],phys:null};
 const [ax,az]=T.runwayPoint(0),dir=r.grid.dir,f=Math.sin(dir),g=-Math.cos(dir),L=T.runwayLength;
 let phase='run',since=0,side=1,head=0,tick=0,type=0;
 while(r.state!=='done'){
  const d=(car.x-ax)*f+(car.z-az)*g,t=-(car.x-ax)*g+(car.z-az)*f,deg=Math.abs(car.slip)*57.3,keys={forward:false,back:false,left:false,right:false,hand:false};
  since+=.01;
  if(phase==='run'){
   if(since<.02)head=d<L/2?0:Math.PI;
   // Towards the middle of the strip and the far end.
   const s=head?-1:1,want=dir+head+Math.max(-.7,Math.min(.7,-t*s*.06)),off=T.wrap(want-car.dir);
   keys.forward=true;keys.left=off<-.05;keys.right=off>.05;
   if(car.speed>way.speed&&Math.abs(off)<.4||since>9){phase='flick';since=0;side=t*s>0?-1:1}
  }else{
   const turn=side>0?'right':'left',other=side>0?'left':'right';
   if(phase==='flick'){keys[turn]=true;keys.hand=true;if(since>way.hand){phase='hold';since=0}}
   else{
    if(deg<way.low)keys[turn]=true;else if(deg>way.high)keys[other]=true;
    keys.forward=car.speed<way.keep&&deg<way.lift;keys.hand=way.pull>0&&deg<way.pull&&car.speed>4;
    if(since>.4&&(car.speed<3.4||deg<9&&since>1.5)||Math.abs(t)>14&&since>1||d<8||d>L-8){phase='run';since=0}
   }
  }
  if(tick++%10===0)type=T.surface(car).type;
  if(r.state==='run')T.drive(.01,keys,type,snow,car);
  r.step(.01,car);
 }
 return r.points;
}
/**
 * Many drivers, each with his own habits: [what the best tenth usually gets, what one in a hundred gets].
 * The very best is no measure: one endless slide that nobody repeats, five times more or less from run to run.
 */
export function survey(T,kind,snow,seed=7,tries=240){
 let n=seed;const random=()=>(n=(n*16807)%2147483647)/2147483647,all=[],limits={speed:[6,18],hand:[.1,1.2],low:[15,50],high:[20,60],keep:[6,18],lift:[30,90]};random();
 for(let i=0;i<tries;i++){
  const way={pull:random()<.5?0:9+21*random()};for(const k in limits){const [a,b]=limits[k];way[k]=a+(b-a)*random()}
  all.push(minute(T,kind,snow,way));
 }
 all.sort((a,b)=>a-b);const top=all.slice(Math.floor(tries*.9),Math.floor(tries*.97));
 return [Math.round(top.reduce((s,a)=>s+a,0)/top.length),all[Math.floor(tries*.99)]];
}
if(process.argv[1].endsWith('drift_par.mjs')){
 if(kind){
  const T=await load(),row=[false,true].map(snow=>{const points=survey(T,kind,snow);console.log('#',kind,snow?'winter':'summer','good and rare',...points);return points});
  console.log(JSON.stringify(row));process.exit();
 }
 const all={};
 await Promise.all(kinds.map(k=>new Promise((ok,fail)=>{
  const p=spawn(process.execPath,['tools/drift_par.mjs',k],{stdio:['ignore','pipe','inherit']});let text='';
  p.stdout.on('data',d=>text+=d);p.on('close',code=>{if(code)return fail(Error(k));const lines=text.trim().split('\n');console.log(lines.slice(0,-1).join('\n'));all[k]=lines.at(-1);ok()});
 })));
 fs.writeFileSync('src/drift-par.js',`// Made by tools/drift_par.mjs. The player's car: [summer, winter], each [a good score, a rare one].\nexport const par={${kinds.map(k=>k+':'+all[k]).join()}};\n`);
}
