// The turbo whistle against the engine, for every car and tune, as the ear weighs it (dB(A)).
//   node tools/turbo_balance.mjs          checks src/turbo-balance.js with every other tune
//   node tools/turbo_balance.mjs raksti   measures its table anew
//   node tools/turbo_balance.mjs tabula   prints before and after
import fs from 'node:fs';
import os from 'node:os';
import {build} from 'esbuild';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {fileURLToPath} from 'node:url';
import {specs} from '../src/specs.js';
import {voiced} from '../src/engine-sound.js';
import {engineCore} from '../src/engine-core.js';
import {Sound} from '../src/audio.js';
import {LEAD,calm,lead,allowed} from '../src/turbo-balance.js';
// tuning.js reads the map, which only the bundler can load.
const bundle=await build({entryPoints:[fileURLToPath(new URL('../src/tuning.js',import.meta.url))],bundle:true,write:false,format:'esm',loader:{'.bin':'binary'}});
const {tuned,gain,fits,stock}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const SR=48000,K=14,N=1<<K,dB=x=>10*Math.log10(x);
const turbos=[{},{ecu:8},{turbo:true},{turbo:true,ecu:15,sprauslas:true},{hibrids:true},{hibrids:true,ecu:8},{hibrids:true,lielsprauslas:true,stage2:30},{hibrids:true,lielsprauslas:true,stage2:45}];
const outside=[{},{izputejs:true},{konuss:true},{izputejs:true,konuss:true}];
const kinds=Object.keys(specs).filter(k=>fits(k,'turbo')&&(specs[k].sound.turbina||specs[k].sound.turbo.level));
const weigh=f=>{const g=f*f;return (12194**2*g*g/((g+20.6**2)*Math.sqrt((g+107.7**2)*(g+737.9**2))*(g+12194**2)))**2};
const at=(c,x)=>{const i=c.findIndex(p=>p[0]>=x);if(i<=0)return c.at(i?-1:0)[1];const [a,b]=[c[i-1],c[i]];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])};
/** Weighted power of half a second of sound. */
function loudness(d){
 let sum=0,count=0;
 for(let from=0;from+N<=d.length;from+=N/2,count++){
  const re=new Float64Array(N),im=new Float64Array(N);
  for(let i=0;i<N;i++){let j=0;for(let b=0;b<K;b++)j|=(i>>b&1)<<(K-1-b);re[j]=d[from+i]*(.5-.5*Math.cos(2*Math.PI*i/N))}
  for(let s=2;s<=N;s*=2)for(let h=s/2,i=0;i<h;i++){const c=Math.cos(2*Math.PI*i/s),q=-Math.sin(2*Math.PI*i/s);for(let j=i;j<N;j+=s){const x=re[j+h]*c-im[j+h]*q,y=re[j+h]*q+im[j+h]*c;re[j+h]=re[j]-x;im[j+h]=im[j]-y;re[j]+=x;im[j]+=y}}
  for(let i=2;i<N/2;i++)sum+=(re[i]**2+im[i]**2)*weigh(i*SR/N);
 }
 return sum/count;
}
function play(spec,want,loud,calm,turbo){
 const core=engineCore(SR,{...spec,sound:{...spec.sound,turbo:{...spec.sound.turbo,level:spec.sound.turbo.level*loud,boosted:loud,calm}}}),out=new Float32Array(SR/2);
 core.turbo=turbo;core.quiet=core.hushed=1;Object.assign(core.want,{fuel:1,...want});core.reset();core.render(out,0,out.length);core.render(out,0,out.length);return loudness(out);
}
/** One car in one tune through the real Sound.tune: what is measured without and with the balance, and what was promised. */
function hear(kind,parts){
 const own=specs[kind],t={...stock(),...parts},spec=tuned(own,t),s=Object.assign(Object.create(Sound.prototype),{voices:{}});s.tune(t,gain(t,own));
 const names=[s.open&&'straight',s.fan&&'turbina',s.cone&&'konuss'].filter(p=>p&&own.sound[p]),voice=names.length?voiced(own,...names):own,S=voice.sound;
 if(!S.turbo.level||!spec.engine.boost.some(p=>p[1]))return null;
 const alone={...voice,sound:{...S,level:0,cone:undefined,clatter:{...S.clatter,level:0}}},k=calm(kind,s,spec);let raw=-99,now=-99;
 for(const share of [.35,.5,.65,.8,.95]){
  const rpm=own.engine.limiter.cut*share,want={rpm,load:s.power,boost:at(spec.engine.boost,rpm)},engine=play(voice,want,s.loud,1,0);
  raw=Math.max(raw,dB(play(alone,want,s.loud,1,1)/engine));now=Math.max(now,dB(play(alone,want,s.loud,k,1)/engine));
 }
 return {kind,parts,cone:s.cone&&!!own.sound.konuss,slot:(s.open?1:0)+(s.cone&&own.sound.konuss?2:0),raw,now,guess:lead(kind,s,spec)};
}
if(!isMainThread){
 for(const kind of workerData.kinds)for(const a of turbos.filter((_,i)=>workerData.full||i%2))for(const b of outside){const r=hear(kind,{...a,...b});if(r)parentPort.postMessage(r)}
}else{
 const mode=process.argv[2],count=Math.min(4,os.availableParallelism()),all=[];
 if(mode==='raksti')for(const k of kinds)LEAD[k]=[0,0,0,0];
 await Promise.all(Array.from({length:count},(_,i)=>new Promise((done,fail)=>{const w=new Worker(new URL(import.meta.url),{workerData:{full:!!mode,kinds:kinds.filter((_,n)=>n%count===i)}});w.on('message',r=>all.push(r));w.on('error',fail);w.on('exit',code=>code?fail(new Error('worker '+code)):done())})));
 if(mode==='raksti'){
  // The guess of each worker used the old table: take that away again and keep the middle of what is left,
  // of the tunes that are to be turned down if there are any.
  const file=fileURLToPath(new URL('../src/turbo-balance.js',import.meta.url)),old=(await import('../src/turbo-balance.js?old')).LEAD;
  const lines=kinds.map(kind=>` ${kind}:[${[0,1,2,3].map(slot=>{
   const mine=all.filter(r=>r.kind===kind&&r.slot===slot),over=mine.filter(r=>r.raw>0),rest=(over.length?over:mine).map(r=>r.raw-(r.guess-(old[kind]?.[slot]??NaN)));if(!rest.length)return null;
   return +((Math.max(...rest)+Math.min(...rest))/2).toFixed(1)}).filter(v=>v!==null).join(',')}],`);
  if(lines.some(l=>l.includes('NaN')))throw new Error('every car needs a row to begin with, for example [0,0,0,0]');
  fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace(/LEAD=\{[^}]*\}/,'LEAD={\n'+lines.join('\n')+'\n}'));console.log(lines.join('\n'));
 }else{
  if(mode==='tabula')for(const r of all.sort((a,b)=>b.raw-a.raw))console.log(r.kind.padEnd(8),r.raw.toFixed(1).padStart(6),'->',r.now.toFixed(1).padStart(6),JSON.stringify(r.parts));
  const wrong=all.filter(r=>!(r.now<=(r.cone?12:9)&&Math.abs(r.now-allowed(r.raw,r.cone))<1.2));
  for(const r of wrong)console.log(`  FAIL ${r.kind} ${JSON.stringify(r.parts)}: whistle ${r.now.toFixed(1)} dB over the engine, ${allowed(r.raw,r.cone).toFixed(1)} expected`);
  const top=cone=>Math.max(...all.filter(r=>r.cone===cone).map(r=>r.now)).toFixed(1);
  const lost=kinds.filter(k=>!LEAD[k]);if(lost.length)console.log('  FAIL not in LEAD: '+lost);
  console.log(`${all.length} tunes of ${kinds.length} cars: the whistle is at most ${top(false)} dB over the engine, ${top(true)} with the open filter`);
  process.exitCode=wrong.length||lost.length||!all.length?1:0;
 }
}
