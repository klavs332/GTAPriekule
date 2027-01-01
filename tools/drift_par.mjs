// What drivers get out of every car in a minute on each drift track, and writes src/drift-par.js.
//   node tools/drift_par.mjs          all cars, four at a time
//   node tools/drift_par.mjs bmw      only this one, printed
//   node tools/drift_par.mjs cilpa angars      only these tracks, the others keep their figures
// The driver uses keys only: he follows the track, throws the car sideways before a bend and holds it
// there. Many ways of doing that are tried.
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {build} from 'esbuild';
const kinds=['zigulis','twingo','t5','golf3','golf3t','gc8','gsx','c5','civic','xc60','e91','e91d','e46t','bmw','golf','bora','cls500','s4','audi80','passat','b6','a4','tt','superb','e36','e36ti','e39','e90','m4','m5e60','g63'],args=process.argv.slice(2),kind=kinds.find(k=>k===args[0]);
// A contest on every track.
const contests={likloci:'eduards2',cilpa:'drifts1',angars:'drifts2',otradi:'drifts5',smilsu:'drifts4',brali:'klavs',judu:'drifts6'},chosen=args.filter(a=>a!==kind),tracks=chosen.length?chosen:Object.keys(contests);
export async function load(){
 const out=await build({stdin:{resolveDir:'src',contents:"export * from './town.js';export * from './drift.js';export * from './drift-tracks.js';export * from './airfield.js';export {par} from './drift-par.js'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary','.hdr':'binary','.jpg':'dataurl'}});
 const T=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
 for(const t in contests)T.par[t]??={...T.par.likloci}; // a new track has no figures yet, and a contest cannot start without
 return T;
}
const LIMITS={look:[3,9],corner:[.03,.07],hand:[.15,1],low:[14,40],high:[26,58],keep:[7,14],straight:[9,17],lift:[35,80],late:[-2,8]};
/** One minute with this way of driving: along the track, thrown sideways before every bend and held there. */
export function minute(T,id,kind,snow,way,note){
 const r=T.contest({id,snow,against:kind}),car={...T.car,...r.grid,speed:0,slip:0,turn:0,steer:0,spin:0,kind,spec:T.specs[kind],phys:null};
 const {track:p,heading}=r.route,n=p.length,w=i=>r.route.closed?(i%n+n)%n:Math.max(0,Math.min(n-1,i));
 let side=0,since=0,still=0,pulled=0;
 while(r.state!=='done'){
  const keys={forward:false,back:false,left:false,right:false,hand:false};
  if(r.state==='run'){
   since+=.01;
   const v=Math.abs(car.speed),far=Math.round(way.look+v*.45),[x,z]=p[w(r.at+far)],go=car.dir+car.slip,off=T.wrap(Math.atan2(x-car.x,car.z-z)-go);
   const a=w(r.at+Math.round(2+way.late+v*.5)),bend=T.wrap(heading(w(a+8))-heading(a))/8,deg=-car.slip*57.3*(side||1);
   if(Math.abs(bend)>way.corner&&side!==Math.sign(bend)&&v>4.5){side=Math.sign(bend);since=pulled=0}
   else if(Math.abs(bend)<way.corner*.5&&since>1.2)side=0;
   if(side){
    // More angle turns the car in, less lets it run wide.
    const more=off*side>.12,less=off*side<-.10,low=way.low+(more?10:less?-10:0),high=way.high+(more?8:less?-10:0),key=side>0?'right':'left',other=side>0?'left':'right';
    if(deg<low)keys[key]=true;else if(deg>high)keys[other]=true;
    if(deg<low&&v>4.5&&pulled<way.hand&&!less){keys.hand=true;pulled+=.01}else if(deg>=low)pulled=Math.max(0,pulled-.02);
    keys.forward=!keys.hand&&v<way.keep&&deg<way.lift;keys.back=!keys.forward&&!keys.hand&&v>way.keep+3;
   }else{
    keys.left=off<-.05;keys.right=off>.05;
    const slow=Math.abs(bend)>way.corner?way.keep+2:way.straight;keys.forward=v<slow;keys.back=v>slow+2;
   }
   still=v<1?still+.01:0;
   if(still>1.5){const [x,z,dir]=r.back();Object.assign(car,{x,z,dir,speed:0,slip:0,turn:0,steer:0,spin:0,phys:null});still=0;side=0}
   const hit=T.drive(.01,keys,0,snow,car);
   note?.(car,r,keys,hit);
  }
  r.step(.01,car);
 }
 return r.points;
}
/**
 * Many drivers, each with his own habits: [what the best tenth usually gets, what one in a hundred gets].
 * The very best is no measure: one endless slide that nobody repeats, five times more or less from run to run.
 */
export function survey(T,id,kind,snow,seed=7,tries=100){
 let n=seed;const random=()=>(n=(n*16807)%2147483647)/2147483647,all=[];random();
 for(let i=0;i<tries;i++){
  const way={};for(const k in LIMITS){const [a,b]=LIMITS[k];way[k]=a+(b-a)*random()}
  all.push(minute(T,id,kind,snow,way));
 }
 all.sort((a,b)=>a-b);const top=all.slice(Math.floor(tries*.9),Math.floor(tries*.97));
 return [Math.round(top.reduce((s,a)=>s+a,0)/top.length),all[Math.floor(tries*.99)]];
}
if(process.argv[1].endsWith('drift_par.mjs')){
 if(kind){
  const T=await load(),row={};
  for(const track of tracks){row[track]=[false,true].map(snow=>survey(T,contests[track],kind,snow));console.log('#',kind,track,'good and rare, summer and winter',row[track].join(' '))}
  console.log(JSON.stringify(row));process.exit();
 }
 const all={},queue=[...kinds],one=k=>new Promise((ok,fail)=>{
  const p=spawn(process.execPath,['tools/drift_par.mjs',k,...tracks],{stdio:['ignore','pipe','inherit']});let text='';
  p.stdout.on('data',d=>text+=d);p.on('close',code=>{if(code)return fail(Error(k));const lines=text.trim().split('\n');console.log(lines.slice(0,-1).join('\n'));all[k]=JSON.parse(lines.at(-1));ok()});
 });
 await Promise.all(Array.from({length:4},async()=>{while(queue.length)await one(queue.shift())}));
 const {par}=await load();for(const k of kinds)all[k]={...Object.fromEntries(Object.entries(par).map(([t,row])=>[t,row[k]])),...all[k]};
 fs.writeFileSync('src/drift-par.js',`// Made by tools/drift_par.mjs. On every track, with the player's car: [summer, winter], each [a good score, a rare one].\nexport const par={\n${Object.keys(contests).map(t=>` ${t}:{${kinds.map(k=>k+':'+JSON.stringify(all[k][t])).join()}}`).join(',\n')}\n};\n`);
}
