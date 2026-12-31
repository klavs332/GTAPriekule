// Listens to the engines with numbers. Real driving (src/dynamics.js) goes through
// the real Sound.update and the synthesis core, without a browser.
//   node tools/sound_check.mjs          measures and writes .work/sound/*.wav
//   node tools/sound_check.mjs quick    measures only
import fs from 'node:fs';
import {world,cars} from './drive_check.mjs';
import {engineCore,engineTimeline} from '../src/engine-core.js';
import {Sound} from '../src/audio.js';
import {straight,voiced} from '../src/engine-sound.js';
const SR=48000,quick=process.argv[2]==='quick',dir='.work/sound';if(!quick)fs.mkdirSync(dir,{recursive:true});
const dB=x=>20*Math.log10(Math.max(1e-9,x)),f1=x=>+x.toFixed(1),failed=[];
const check=(ok,text)=>{console.log((ok?'  ok   ':'  FAIL ')+text);if(!ok)failed.push(text)};
const rms=(d,a=0,b=d.length)=>{let s=0;for(let i=a;i<b;i++)s+=d[i]*d[i];return Math.sqrt(s/Math.max(1,b-a))};
const frames=(d,ms)=>{const n=Math.round(SR*ms/1000),r=[];for(let i=0;i+n<=d.length;i+=n)r.push(rms(d,i,i+n));return r};
const rank=(a,p)=>[...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*p))];
export function wav(file,d){
 const b=Buffer.alloc(44+d.length*2);b.write('RIFF',0);b.writeUInt32LE(36+d.length*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(SR,24);b.writeUInt32LE(SR*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(d.length*2,40);
 for(let i=0;i<d.length;i++)b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,d[i]))*32767),44+i*2);fs.writeFileSync(file,b);
}
/** Mean power spectrum, 2^k points, Hann window. */
export function spectrum(d,k=14){
 const n=1<<k,p=new Float64Array(n/2);let count=0;
 for(let at=0;at+n<=d.length;at+=n/2){
  const re=new Float64Array(n),im=new Float64Array(n);
  for(let i=0;i<n;i++){let j=0;for(let b=0;b<k;b++)j|=(i>>b&1)<<(k-1-b);re[j]=d[at+i]*(.5-.5*Math.cos(2*Math.PI*i/n))}
  for(let s=2;s<=n;s*=2)for(let h=s/2,i=0;i<h;i++){const c=Math.cos(2*Math.PI*i/s),q=-Math.sin(2*Math.PI*i/s);for(let j=i;j<n;j+=s){const x=re[j+h]*c-im[j+h]*q,y=re[j+h]*q+im[j+h]*c;re[j+h]=re[j]-x;im[j+h]=im[j]-y;re[j]+=x;im[j]+=y}}
  for(let i=0;i<n/2;i++)p[i]+=re[i]**2+im[i]**2;count++;
 }
 return {p:p.map(v=>v/Math.max(1,count)),hz:SR/n};
}
const band=({p,hz},a,b)=>{let s=0;for(let i=Math.ceil(a/hz);i<b/hz;i++)s+=p[i];return s};
const centroid=(s,a=30,b=9000)=>{let n=0,d=0;for(let i=Math.ceil(a/s.hz);i<b/s.hz;i++){const m=Math.sqrt(s.p[i]);n+=m*i*s.hz;d+=m}return n/d};
/** Steady running, or any function of time returning {rpm,load,boost,fuel}. */
/** `full`: the turbo as loud as its spec says, before core.quiet and core.hushed turn it down in the game. */
export function run(spec,sec,at,full=false){
 const core=engineCore(SR,spec),out=new Float32Array(Math.round(SR*sec)),warm=new Float32Array(SR/2);
 const set=t=>Object.assign(core.want,{fuel:1,boost:0},typeof at==='function'?at(t):at);
 if(full)core.quiet=core.hushed=1;
 set(0);core.reset();core.render(warm,0,warm.length);
 for(let i=0;i<out.length;i+=48){set(i/SR);core.render(out,i,Math.min(48,out.length-i))}
 return out;
}
/** Records a drive at 100 Hz: states and fuel-cut edges. */
function drive(kind,...legs){
 const w=world(kind),log=[],edges=[],each=c=>{const e=c.engine;edges.push(...e.events.splice(0));log.push({speed:c.speed,time:e.time,rpm:e.rpm,gear:e.gear,shift:e.shift,load:e.load,boost:e.boost,throttle:e.throttle,cutting:e.cutting,limiting:e.limiting})};
 for(const [k,until] of legs)w.run(k,until,each);
 return {log,edges,kind};
}
/** Plays a recording through Sound.update as a screen with `fps` uneven frames would. */
function play({log,edges,kind},fps=60,spec=cars[kind]){
 const s=new Sound(),param={setTargetAtTime(){}},stub={hz:param,gain:param,rate:param},core=engineCore(SR,spec),line=engineTimeline(core),cuts=[];
 Object.assign(s,{ctx:{state:'running',currentTime:0},muted:true,kind,voice:kind,road:stub,wind:stub,rustle:stub,squeal:stub,rain:stub,voices:{[kind]:{toggle(){},loud(){},update(at,rpm,load,boost,list){line.point([at,rpm,load,boost]);for(const e of list){line.edge(e);cuts.push(e)}}}}});
 const t0=log[0].time-.01,sec=log[log.length-1].time-t0,out=new Float32Array(Math.ceil((sec+.1)*SR/128)*128),queue=edges.map(e=>[...e]);
 const engine={events:[]},car={kind,engine,speed:0,gas:0,spin:0};let next=0,k=0,last=0,shown=-1;
 for(let i=0;i<out.length;i+=128){
  const now=i/SR;
  if(now>=next){
   const step=Math.min(log.length-1,Math.floor(now*100+1e-6));
   if(step>shown){const e=log[step];Object.assign(engine,e);car.speed=e.speed;while(queue.length&&queue[0][0]<=e.time+1e-9)engine.events.push(queue.shift());shown=step}
   s.ctx.currentTime=now;s.update(now-last||1/fps,car,0,false,false);last=now;
   next+=1/fps*(1+.35*Math.sin(++k*1.9));
  }
  line.render(out.subarray(i,i+128),128,now);
 }
 return {out,cuts,t0};
}
function pulses(cuts){const on=cuts.filter(e=>e[1]).map(e=>e[0]);return on.slice(1).map((t,i)=>t-on[i]).filter(d=>d<.2)}
function steady(d,name){
 let bad=0,peak=0,jump=0;for(let i=0;i<d.length;i++){if(!Number.isFinite(d[i]))bad++;peak=Math.max(peak,Math.abs(d[i]));if(i)jump=Math.max(jump,Math.abs(d[i]-d[i-1]))}
 check(!bad&&peak<.99,`${name}: finite, peak ${dB(peak).toFixed(1)} dBFS, rms ${dB(rms(d)).toFixed(1)} dBFS, largest sample step ${jump.toFixed(3)}`);return jump;
}
const deeper={};
if(process.argv[1].endsWith('sound_check.mjs'))for(const kind of ['bora','bmw']){
 const spec=cars[kind],{cylinders,idle,limiter}=spec.engine,full=spec.sound.turbo.full;console.log('\n'+kind.toUpperCase());
 // --- pitch: the firing frequency must follow the crankshaft
 const pitch=[];deeper[kind]={};
 for(const [rpm,load] of [[idle,0],[1500,1],[2500,1],[3500,1],[4500,1],[2500,0]]){
  const d=run(spec,3,{rpm,load,boost:load*full}),s=spectrum(d,16),f=rpm/120*cylinders;
  let top=0,where=0;for(let i=Math.floor(f*.7/s.hz);i<f*1.4/s.hz;i++)if(s.p[i]>top){top=s.p[i];where=i*s.hz}
  let comb=0;for(let h=1;h*f<900;h++)comb+=band(s,h*f-4,h*f+4);
  pitch.push({rpm,load,expected:f1(f),found:f1(where),'on harmonics %':Math.round(100*comb/band(s,20,900)),centroid:Math.round(centroid(s)),'below 250 Hz %':Math.round(100*band(s,20,250)/band(s,20,9000)),dBFS:f1(dB(rms(d)))});
  deeper[kind][rpm+'/'+load]=centroid(s);
 }
 console.table(pitch);
 check(pitch.every(p=>Math.abs(p.found/p.expected-1)<.015),'firing frequency = rpm/60*cylinders/2');
 // --- level over the whole range
 for(const load of [0,.3,1]){
  const d=run(spec,12,t=>({rpm:idle+(limiter.cut-idle)*t/12,load,boost:load*full})),l=frames(d,300).map(dB),step=Math.max(...l.slice(1).map((v,i)=>Math.abs(v-l[i])));
  check(step<2.5,`rpm sweep at load ${load}: ${Math.min(...l).toFixed(1)}..${Math.max(...l).toFixed(1)} dBFS, largest change in 300 ms ${step.toFixed(1)} dB`);
 }
 // --- the fuel cut held for two seconds
 const cycle=limiter.off+limiter.on,held=run(spec,2,t=>({rpm:limiter.cut,load:1,boost:full,fuel:t%cycle<limiter.off?0:1})),h=frames(held,5).map(dB);
 const folded=Array.from({length:16},(_,i)=>rank(h.filter((_,j)=>j%16===i),.5)),depth=Math.max(...folded)-Math.min(...folded),env=h.map(v=>10**(v/20)),mean=env.reduce((a,b)=>a+b)/env.length;
 let rate=0,best=0;for(let f=4;f<40;f+=.1){let a=0,b=0;env.forEach((v,i)=>{a+=(v-mean)*Math.cos(2*Math.PI*f*i*.005);b+=(v-mean)*Math.sin(2*Math.PI*f*i*.005)});if(a*a+b*b>best){best=a*a+b*b;rate=f}}
 check(depth>9&&Math.abs(rate*cycle-1)<.03,`hard cut: ${depth.toFixed(1)} dB deep, ${rate.toFixed(1)} pulses/s (fuel map ${(1/cycle).toFixed(1)})`);
 // --- real drives
 const flat=drive(kind,['',3],['w',c=>c.engine.gear>=2&&c.engine.rpm>3300],['',3]),lazy=drive(kind,['',1],[(c,t)=>t%1<.5?'w':'',14]),shifts=g=>g.log.filter((e,i)=>i&&e.gear>g.log[i-1].gear&&g.log[i-1].gear>=0);
 const rhythm=[30,60,144].map(fps=>({fps,p:play(flat,fps)}));
 for(const {fps,p} of rhythm){const g=pulses(p.cuts),want=pulses(flat.edges),off=Math.max(...g.map((d,i)=>Math.abs(d-want[i])));check(g.length===want.length&&off<.004,`full throttle at ${fps} fps: ${p.cuts.filter(e=>e[1]).length} cuts before ${shifts(flat).length} upshifts, ${g.map(d=>(d*1000).toFixed(0)).join(' ')} ms apart, at most ${(off*1000).toFixed(1)} ms off the physics`)}
 const F=rhythm[1].p,Z=play(lazy,60);
 check(lazy.edges.length===0&&shifts(lazy).length>0,`gentle drive: ${shifts(lazy).length} upshifts at ${shifts(lazy).map(e=>Math.max(...lazy.log.filter(x=>x.time>e.time-.4&&x.time<=e.time).map(x=>x.rpm)).toFixed(0)).join(', ')} rpm, ${lazy.edges.length} cuts`);
 const lug=run(spec,4,t=>({rpm:1100+t*250,load:.55+.1*t,boost:full*Math.min(1,t*.2)}));
 for(const [name,d] of [['idle',run(spec,3,{rpm:idle,load:0})],['pull',F.out],['gentle',Z.out],['lugging',lug],['hardcut',held]]){steady(d,name);if(!quick)wav(`${dir}/${kind}-${name}.wav`,d)}
 // Clicks: sample steps around the cuts are no larger than in the ordinary pull.
 const jumpAt=(d,a,b)=>{let m=0;for(let i=Math.max(1,a|0);i<Math.min(d.length,b);i++)m=Math.max(m,Math.abs(d[i]-2*d[i-1]+(d[i-2]||0)));return m};
 const near=Math.max(...F.cuts.map(([t])=>jumpAt(F.out,(t-.003)*SR,(t+.003)*SR))),usual=jumpAt(F.out,SR*4,F.out.length);
 check(near<=usual*1.05,`no clicks at the cuts: curvature ${near.toFixed(3)} there, ${usual.toFixed(3)} elsewhere`);
 // Overrun: smooth, without pops.
 const end=F.out.length,o=frames(F.out.subarray(end-SR*2.6,end-SR*.2),20),pop=Math.max(...o.map((v,i)=>dB(v)-dB(rank(o.slice(Math.max(0,i-8),i+9),.5))));
 check(pop<4,`overrun: loudest 20 ms is ${pop.toFixed(1)} dB over its surroundings`);
 const out=new Float32Array(SR*20),mark=performance.now(),core=engineCore(SR,spec);core.want.rpm=4000;core.want.load=1;core.want.boost=full;for(let i=0;i<out.length;i+=128)core.render(out,i,128);
 console.log(`  speed: ${(20000/(performance.now()-mark)).toFixed(0)} x real time`);
}
if(process.argv[1].endsWith('sound_check.mjs')){
 console.log('\nBMW against the 1.9 TDI');
 for(const k of Object.keys(deeper.bora))if(k.endsWith('/1'))check(deeper.bmw[k]<deeper.bora[k]*.88,`centroid at ${k}: ${deeper.bmw[k].toFixed(0)} against ${deeper.bora[k].toFixed(0)} Hz`);
 // --- the straight pipe of the 1.9 TDI against its quiet one
 console.log('\nThe 1.9 TDI with the straight pipe');
 const quiet=cars.bora,open=straight(quiet),cut=quiet.engine.limiter,full=quiet.sound.turbo.full;
 // Free revs at a standstill: idle, a stab of the pedal, held, let go. Twice.
 const revs=t=>{t%=4;const rpm=t<.6?850:t<1.5?850+2900*((t-.6)/.9)**1.3:t<2.1?3750:850+2900*Math.exp(-(t-2.1)/.55);return {rpm,load:t>.6&&t<1.5?.45:t>=1.5&&t<2.1?.14:0,boost:t>.6&&t<2.1?.3*(t-.6)/1.5:.3*Math.exp(-Math.max(0,t-2.1)*4),fuel:t<2.1||rpm<1150?1:0}};
 const pull=t=>({rpm:1500+(cut.cut-1500)*t/5,load:1,boost:full*Math.min(1,.4+t*.5)}),coast=t=>({rpm:3600-1700*t/4,load:0,boost:.5*Math.exp(-t*3),fuel:0});
 // [name, seconds, state, louder by at least and at most dB, more in the middle (250-3000 Hz) by dB]
 for(const [name,sec,at,low,high,middle] of [['tuksgaita',4,{rpm:850,load:0},5,10,1.5],['apgriezieni',8,revs,4,9,3],['slodze',5,pull,3.5,7.5,3],['gaze-atlaista',4,coast,6,12,5]]){
  const [a,b]=[quiet,open].map(s=>run(s,sec,at)),[p,q]=[a,b].map(d=>spectrum(d)),louder=dB(rms(b)/rms(a)),mid=10*Math.log10(band(q,250,3000)/band(p,250,3000));
  check(louder>low&&louder<high&&mid>middle,`${name}: ${louder.toFixed(1)} dB louder, ${mid.toFixed(1)} dB more at 250-3000 Hz`);
  // The soft ceiling bends what comes near full scale; next to nothing may.
  steady(b,name);const hot=b.reduce((n,v)=>n+(Math.abs(v)>.8),0)/b.length;check(hot<.002,`${name}: ${(hot*100).toFixed(2)} % of samples near the ceiling`);
  if(!quick){wav(`${dir}/bora-${name}-bez.wav`,a);wav(`${dir}/bora-${name}-ar.wav`,b)}
 }
 const ride=drive('bora',['',2],['w',c=>c.engine.gear>=2&&c.engine.rpm>4300],['',4]),both=[quiet,open].map(s=>play(ride,60,s).out);
 steady(both[1],'brauciens');check(dB(rms(both[1])/rms(both[0]))<8,`brauciens: ${dB(rms(both[1])/rms(both[0])).toFixed(1)} dB louder`);
 if(!quick){wav(dir+'/bora-brauciens-bez.wav',both[0]);wav(dir+'/bora-brauciens-ar.wav',both[1])}
 // --- every car: the stock one is quiet, the pipe louder, deeper and still the same engine
 console.log('\nThe straight pipe on every car');
 const low=(s,a=40,b=200)=>10*Math.log10(band(s,a,b));
 for(const [kind,spec] of Object.entries(cars)){
  const loud=straight(spec),{idle,limiter,cylinders}=spec.engine,row=[];check(!!loud&&loud.engine===spec.engine,kind+': has a voice for the pipe');
  for(const [rpm,load] of [[idle,0],[1800,.4],[2500,1],[Math.round(limiter.cut*.9),1]]){
   const [a,b]=[spec,loud].map(x=>run(x,2,{rpm,load,boost:load*x.sound.turbo.full})),up=dB(rms(b)/rms(a)),bass=low(spectrum(b))-low(spectrum(a));
   row.push(`${rpm}/${load}: +${up.toFixed(1)}, bass +${bass.toFixed(1)}`);
   if(!(up>3.5&&up<11&&bass>4))failed.push(kind+' '+row.at(-1));
   if(b.some(v=>!(Math.abs(v)<.97)))failed.push(kind+' pipe clips at '+rpm);
   // The M5 is to sound 1000 rpm higher than it turns, all of it from 2500 rpm on.
   const f=(rpm+(spec.sound.higher||0)*Math.min(1,Math.max(0,(rpm-idle)/(2500-idle))))/120*cylinders,s=spectrum(b,16);let top=0,where=0;for(let i=Math.floor(f*.7/s.hz);i<f*1.4/s.hz;i++)if(s.p[i]>top){top=s.p[i];where=i*s.hz}
   if(cylinders!==8&&Math.abs(where/f-1)>.02)failed.push(`${kind} pipe: ${where.toFixed(0)} Hz instead of ${f.toFixed(0)}`);
  }
  check(!failed.some(t=>t.startsWith(kind+' ')),`${kind}, dB: ${row.join(' · ')}`);
 }
 // --- the E91 320d is a four: its beat lies where that of the 1.9 TDI does, not at the six's three firings a turn
 { const beat=(spec,rpm)=>{const s=spectrum(run(spec,3,{rpm,load:1,boost:spec.sound.turbo.full}),16);return 10*Math.log10(band(s,rpm/30-3,rpm/30+3)/band(s,rpm/20-3,rpm/20+3))};
  for(const rpm of [1500,2500,3500])for(const pipe of [false,true]){
   const [four,six]=[cars.e91,cars.bmw].map(x=>beat(pipe?straight(x):x,rpm));
   check(four>10&&six<-10,`BMW 320d at ${rpm}${pipe?', straight pipe':''}: two firings a turn over three ${four.toFixed(1)} dB, the 330d ${six.toFixed(1)} dB`);
  }
  // And not the TDI's: a common-rail engine knocks far less over its exhaust than pump injectors do.
  const knock=(spec,at)=>{const [a,b]=[spec,{...spec,sound:{...spec.sound,clatter:{...spec.sound.clatter,level:0}}}].map(x=>rms(run(x,3,at)));return dB(Math.sqrt(Math.abs(a*a-b*b))/a)};
  for(const at of [{rpm:800,load:0},{rpm:1800,load:.4},{rpm:2500,load:1,boost:1.2}]){
   const [bmw,vw]=[cars.e91,cars.bora].map(x=>knock(x,at));
   check(bmw<vw-5,`BMW 320d at ${at.rpm}: knock ${bmw.toFixed(1)} dB of the whole, the 1.9 TDI ${vw.toFixed(1)} dB`);
  }
 }
 // --- the V8: bass and the beat of its banks instead of air noise
 console.log('\nMERCEDES V8');
 const v8=cars.cls500,cutV=v8.engine.limiter.cut;
 for(const [rpm,load,most,least] of [[1800,.4,-25,90],[2500,1,-18,85],[5500,1,-11,75]]){
  const at={rpm,load,boost:0},d=run(v8,2,at),c=run({...v8,sound:{...v8.sound,rasp:0,intake:0}},2,at),s=spectrum(d),air=dB(rms(d.map((v,i)=>v-c[i]))/rms(d)),bass=100*band(s,30,250)/band(s,20,9000);
  check(air<most&&bass>least,`${rpm} rpm at load ${load}: air noise ${air.toFixed(1)} dB, ${bass.toFixed(0)} % below 250 Hz`);
 }
 { // Half orders, between the firings: next to none when the banks take turns evenly.
  const beat=x=>{const s=spectrum(run(x,3,{rpm:2400,load:1}),16);let odd=0;for(const o of [.5,1,1.5,2,2.5,3,3.5])odd+=band(s,o*40-2,o*40+2);return 10*Math.log10(odd/band(s,158,162))},even={...v8,sound:{...v8.sound,uneven:{force:[1],time:[0],cycle:.06}}};
  check(beat(v8)>beat(even)+8,`the uneven beat below the firing frequency: ${beat(v8).toFixed(1)} dB, ${beat(even).toFixed(1)} dB with even banks`);
 }
 // --- the BMW 540i: the same kind of V8, but sharp where that one rumbles, by ear (A-weighted)
 { const ear=f=>{const q=f*f;return (12194**2*q*q/((q+20.6**2)*Math.sqrt((q+107.7**2)*(q+737.9**2))*(q+12194**2)))**2};
  const pitch=d=>{const s=spectrum(d);let n=0,t=0;for(let i=Math.ceil(30/s.hz);i<9000/s.hz;i++){const a=s.p[i]*ear(i*s.hz);n+=a*Math.log(i*s.hz);t+=a}return Math.exp(n/t)};
  for(const [name,at] of [['idle',{rpm:650,load:0}],['cruise',t=>({rpm:1300+300*t,load:.35})],['pull',t=>({rpm:1500+1100*t,load:1})]])for(const pipe of [false,true]){
   const [m,b]=[v8,cars.e39].map(x=>pitch(run(pipe?straight(x):x,4,at))),up=b/m;
   check(up>1.5&&up<2.8,`BMW 540i ${name}${pipe?', straight pipe':''}: ${b.toFixed(0)} Hz against ${m.toFixed(0)} Hz of the Mercedes`);
  }
 }
 // --- its supercharger: follows the crank and the throttle, and leaves the rumble alone
 for(const parts of [['kompresors'],['straight','kompresors']]){
  const base=parts.length>1?straight(v8):v8,k=voiced(v8,...parts),W=k.sound.whine,name=parts.join(' + '),boost=k.sound.turbo.full;
  const tone=(rpm,load)=>{const s=spectrum(run({...k,sound:{...k.sound,level:0}},1.5,{rpm,load,boost:boost*load}),14);let i=0;s.p.forEach((v,j)=>{if(v>s.p[i])i=j});return {hz:i*s.hz,level:10*Math.log10(s.p[i])}};
  const steps=[1500,2500,3500,4500,5500].map(rpm=>({rpm,...tone(rpm,1)})),pedal=[0,.3,.6,1].map(l=>tone(4000,l).level);
  check(steps.every((q,i)=>Math.abs(q.hz/(W.ratio*q.rpm/60)-1)<.01&&(!i||q.level>steps[i-1].level+.5)),`${name}: whine ${steps.map(q=>q.hz.toFixed(0)).join(', ')} Hz, ${(steps.at(-1).level-steps[0].level).toFixed(1)} dB louder from 1500 to 5500 rpm`);
  check(pedal.every((v,i)=>!i||v>pedal[i-1]+1)&&pedal[3]-pedal[0]>15,`${name}: ${(pedal[3]-pedal[0]).toFixed(1)} dB louder with the throttle open`);
  { // A growl, not a whistle: at the red line the tone itself is near 1 kHz and little is above 1.5 kHz.
   const s=spectrum(run({...k,sound:{...k.sound,level:0}},1.5,{rpm:cutV,load:1,boost})),high=10*Math.log10(band(s,1500,12000)/band(s,100,12000));
   check(W.ratio*cutV/60<1250&&high<-8,`${name}: ${(W.ratio*cutV/60).toFixed(0)} Hz at ${cutV} rpm, ${high.toFixed(1)} dB of the whine above 1.5 kHz`);
  }
  for(const rpm of [2500,5500]){
   const [a,b]=[base,k].map(x=>run(x,2,{rpm,load:1,boost:x===k?boost:0})),f=W.ratio*rpm/60,s=spectrum(b),own=band(s,f*.985,f*1.015),near=band(s,f*.8,f*1.25)-own;
   check(Math.abs(low(spectrum(b))-low(spectrum(a)))<.5&&10*Math.log10(own/near)>(rpm>3000?5:0),`${name} at ${rpm}: bass ${(low(spectrum(b))-low(spectrum(a))).toFixed(2)} dB apart, whine ${(10*Math.log10(own/near)).toFixed(1)} dB over what is around it`);
  }
 }
 const sweep=t=>({rpm:1200+(cutV-1300)*t/7,load:t<7?1:0,boost:t<7?.55:0});
 for(const [name,x] of [['rupnicas',v8],['izputejs',straight(v8)],['kompresors',voiced(v8,'kompresors')],['abi',voiced(v8,'straight','kompresors')]]){const d=run(x,7,sweep);steady(d,'V8 '+name);if(!quick)wav(`${dir}/cls500-${name}.wav`,d)}
 // --- the S4: two turbos heard from 3000 rpm, a blow-off valve and the uneven banks of a V6
 console.log('\nAUDI S4 V6 biturbo, the turbos at their full level');
 for(const [name,x] of [['stock',cars.s4],['straight pipe',straight(cars.s4)]]){
  const S=x.sound,full=S.turbo.full,mute=(turbo,valve)=>({...x,sound:{...S,turbo:turbo?S.turbo:{...S.turbo,level:0},valve:valve?S.valve:{...S.valve,level:0}}});
  // The whistle where the ear is keenest, against the same engine without it.
  const over=rpm=>{const [a,b]=[x,mute(false,true)].map(q=>spectrum(run(q,1.5,{rpm,load:1,boost:full},true)));return 10*Math.log10(band(a,1500,8000)/band(b,1500,8000))},rise=[2000,3000,4000,5500].map(over);
  check(rise[0]<6&&rise.slice(1).every(v=>v>6),`${name}: whistle ${rise.map(f1).join(', ')} dB over the engine at 2000, 3000, 4000 and 5500 rpm`);
  // Rushing air, not a tone generator: no single frequency may stand far out of the turbo's own sound.
  { const s=spectrum(run({...x,sound:{...S,level:0}},3,{rpm:4500,load:1,boost:full}),13),near=(i,w)=>{let t=0;for(let j=-w;j<=w;j++)t+=s.p[i+j];return t/(2*w+1)};let peak=0;for(let i=Math.ceil(1500/s.hz);i<6000/s.hz;i++)peak=Math.max(peak,10*Math.log10(near(i,8)/near(i,150)));
   check(peak<5,`${name}: the whistle is breathy, its strongest line is ${f1(peak)} dB over what surrounds it`); }
  // Pull, lift at 0.8 s; the same with a gearchange and with the limiter instead.
  const puff=at=>{const [a,b]=[x,mute(true,false)].map(q=>frames(run(q,2.2,at,true),40).map(dB)),d=a.map((v,i)=>v-b[i]);return {most:Math.max(...d),late:Math.max(...d.slice(-8)),early:Math.max(...d.slice(0,19))}};
  const pulled={rpm:4500,load:1,boost:full},lift=puff(t=>t<.8?pulled:{rpm:4500-900*(t-.8),load:0,boost:full*Math.exp(-(t-.8)/.24)}),shift=puff(t=>t<.8||t>.97?pulled:{...pulled,load:0}),cycle=.07,cut=puff(t=>({...pulled,rpm:6800,load:t%cycle<.038?0:1,fuel:t%cycle<.038?0:1})),calm=puff(t=>({rpm:2200,load:t<.8?.3:0,boost:t<.8?.1:0}));
  check(lift.most>5&&lift.late<2&&Math.abs(lift.early)<.5,`${name}: the valve is ${f1(lift.most)} dB over the engine after lifting off, ${f1(lift.late)} dB at the end`);
  { // Stu-tu-tu-tu: the valve alone, counted in beats that grow weaker.
   const e=frames(run({...x,sound:{...S,level:0,turbo:{...S.turbo,level:0}}},2.2,t=>t<.8?pulled:{rpm:4500-900*(t-.8),load:0,boost:full*Math.exp(-(t-.8)/.24)},true),10).map(dB),top=[];
   for(let i=4;i<e.length-4;i++)if(e[i]>-50&&e[i]===Math.max(...e.slice(i-4,i+5))&&e[i]-Math.min(...e.slice(i,i+9))>6)top.push([i/100-.8,e[i]]);
   check(top.length>=6&&top.length<=10&&top.at(-1)[0]>.6&&top.at(-1)[0]<1.1&&top[0][1]-top.at(-1)[1]>8,`${name}: the valve lets go ${top.length} times in ${top.at(-1)?.[0].toFixed(2)} s, the last beat ${f1(top[0][1]-top.at(-1)?.[1])} dB weaker`);
  }
  check(shift.most>3&&shift.late<1,`${name}: ${f1(shift.most)} dB in a gearchange`);
  check(cut.most<.5&&calm.most<.5,`${name}: silent at the limiter and in gentle driving`);
 }
 { // Order 1.5, one bank against the other: next to none in an even engine.
  const beat=q=>{const s=spectrum(run(q,3,{rpm:4000,load:1}),16);return 10*Math.log10(band(s,98,102)/band(s,198,202))},v6=cars.s4,even={...v6,sound:{...v6.sound,uneven:{force:[1],time:[0],cycle:.06}}};
  check(beat(v6)>beat(even)+8,`the beat of the two banks: ${f1(beat(v6))} dB, ${f1(beat(even))} dB with even pulses`);
 }
 // --- against recordings: how loud each order is under the firing note, dB. The M4 and the E36 as BMW straight sixes, the E36 without the limp of two turbos, the Golf as an R32, the Audi 80 as
 // the Audi fives (Sport quattro, 80 Turbo): there the third firing overtone, order 7.5, and the limp below the note tell a five.
 console.log('\nThe straight six and the five against recordings');
 for(const [kind,main,want] of [['m4',3,{2400:{1.5:-16,4.5:-21,6:-1,9:-12,12:-16},4200:{1.5:-17,4.5:-19,6:-12,9:-17,12:-21},6000:{1.5:-14,4.5:-15,6:-12,9:-16,12:-18}}],
  ['e36',3,{2400:{1.5:-21,4.5:-25,6:-1,9:-12,12:-16},4200:{1.5:-22,4.5:-23,6:-12,9:-17,12:-21},6000:{1.5:-19,4.5:-19,6:-12,9:-16,12:-18}}],
  // The VR6 of the Golf: long and short runners by turns, so order 1.5 and its neighbours stand out, and the sixth is there only low down.
  ['golf',3,{2800:{1.5:-24,4.5:-24,6:-2,9:-14,12:-23},4000:{1.5:-12,3.5:-12,4.5:-10,6:-5,9:-12,12:-16},5400:{1.5:-9,3.5:-11,4.5:-14,6:-18,9:-16,12:-15}}],
  ['audi80',2.5,{2400:{2:-18,3:-18,5:-2,7.5:-8,10:-14},4200:{2:-17,3:-17,5:-7,7.5:-6,10:-16},6000:{2:-16,3:-16,5:-6,7.5:-9,10:-14}}]])
  for(const [name,x] of [['stock',cars[kind]],['straight pipe',straight(cars[kind])]])for(const [rpm,orders] of Object.entries(want)){
   const s=spectrum(run(x,2,{rpm:+rpm,load:1,boost:x.sound.turbo.full}),15),f=rpm/60,at=k=>10*Math.log10(band(s,k*f-6,k*f+6)),own=at(main),row=Object.entries(orders).map(([k,v])=>[k,at(+k)-own,v]);
   const off=Math.sqrt(row.reduce((n,[,a,b])=>n+(a-b)**2,0)/row.length);
   check(off<5,`${kind}, ${name} at ${rpm}: ${row.map(([k,a,b])=>`${k}: ${f1(a)} (${b})`).join(', ')} dB, ${f1(off)} dB off`);
  }
 // --- A4 B6 2.5 TDI: three evenly spaced firings per revolution, one bank every other pulse.
 for(const spec of [cars.a4,straight(cars.a4)]){
  for(const rpm of [spec.engine.idle,2400,3800]){
   const load=rpm===spec.engine.idle?0:1,at={rpm,load,boost:load*spec.sound.turbo.full};
   const s=spectrum(run(spec,2,at),16),f=rpm/20,power=hz=>band(s,hz-2,hz+2);
   const main=10*Math.log10(power(f)/power(rpm/30));
   check(main>10,`A4 V6 TDI at ${rpm}: ${f} Hz firing tone ${f1(main)} dB over a four-cylinder beat`);
  }
 }
 {
  const spec=straight(cars.a4),pull=spectrum(run(spec,2,{rpm:3400,load:1,boost:1.3}),16);
  const second=10*Math.log10(band(pull,338,342)/band(pull,168,172));
  check(second>-13&&second<-2,'A4 open pipe under load: 340 Hz relative to 170 Hz '+f1(second)+' dB');
  // X-pipe fly-by: the third harmonic stands out after the shift.
  const afterShift=spectrum(run(spec,2,{rpm:3200,load:1,boost:1.3}),16);
  const third=10*Math.log10(band(afterShift,478,482)/band(afterShift,158,162));
  check(third>-10&&third<-1,'A4 X-pipe: 480 Hz relative to 160 Hz '+f1(third)+' dB');
  const ride=drive('a4',['',1.4],['w',c=>c.speed>100/3.6],['',2.2]);
  const audio=play(ride,60,spec).out;steady(audio,'A4 open pipe 0-100 and lift');
  if(!quick)wav(dir+'/a4-v6-straight.wav',audio);
 }
 if(!quick)wav(dir+'/a4-v6-tdi.wav',run(cars.a4,8,t=>({
  rpm:t<2?cars.a4.engine.idle:t<6?cars.a4.engine.idle+(4200-cars.a4.engine.idle)*(t-2)/4:4200-(4200-cars.a4.engine.idle)*(t-6)/2,
  load:t>=2&&t<6?1:0,boost:t>=2&&t<6?Math.min(1,t-2)*cars.a4.sound.turbo.full:0
 })));
 // --- the 1.8 T: a hoarse four, not a hum under the hiss of its turbo. The levels of the orders are an estimate, no recording
 console.log('\nThe 1.8 T');
 for(const kind of ['tt','passat'])for(const [name,x] of [['stock',cars[kind]],['straight pipe',straight(cars[kind])]])for(const [rpm,orders] of Object.entries({2600:{1:-20,3:-19,4:-4,6:-7,8:-10},4200:{1:-18,3:-17,4:-5,6:-9,8:-12},6000:{1:-16,3:-16,4:-7,6:-10,8:-14}})){
  const at={rpm:+rpm,load:1,boost:x.sound.turbo.full},s=spectrum(run(x,1.5,at,true),15),f=rpm/60,level=k=>10*Math.log10(band(s,k*f-6,k*f+6)),own=level(2),row=Object.entries(orders).map(([k,v])=>[k,level(+k)-own,v]);
  const off=Math.sqrt(row.reduce((n,[,a,b])=>n+(a-b)**2,0)/row.length),mute=spectrum(run({...x,sound:{...x.sound,turbo:{...x.sound.turbo,level:0}}},1.5,at,true),15),over=10*Math.log10(band(s,1500,8000)/band(mute,1500,8000)),share=10*Math.log10(band(s,3000,8000)/band(s,150,8000));
  check(off<5&&over>1.5&&over<10&&share<-8,`${kind}, ${name} at ${rpm}: ${row.map(([k,a,b])=>`${k}: ${f1(a)} (${b})`).join(', ')} dB, ${f1(off)} dB off; whistle ${f1(over)} dB over the engine, hiss ${f1(share)} dB of the whole`);
 }
 // --- in the game the turbo of every car is turned down alike: whistle, blow-off valve and the sigh of a diesel
 { const wrong=[];
  for(const [kind,own] of Object.entries(cars)){
   const spec=voiced(own,'turbina')||own,S=spec.sound,full=S.turbo.full;if(!S.turbo.level)continue;
   const alone={...spec,sound:{...S,level:0,intake:0,rasp:0,cone:undefined,clatter:{...S.clatter,level:0,mech:0}}},rpm=spec.engine.limiter.cut*.7;
   const [now,was]=[false,true].map(all=>{const d=run(alone,1.6,t=>({rpm,load:t<.8?1:0,boost:t<.8?full:full*Math.exp(-(t-.8)/.24)}),all);return [rms(d,SR*.3,SR*.8),rms(d,SR*.8,SR*1.6)]});
   for(const i of [0,1]){const less=dB(now[i]/was[i]);if(i?!(less<-9&&less>-19):!(less<-8.5&&less>-11))wrong.push(kind+(i?' lift ':' pull ')+f1(less))}
  }
  check(!wrong.length,'the whistle of every car is about 10 dB quieter than its spec says, the blow-off up to 18 dB '+wrong.join(', '));
 }
 // --- the open air filter: nothing at idle, a howl with the throttle open, never quieter than without it
 console.log('\nThe open air filter on petrol cars');
 for(const [kind,spec] of Object.entries(cars))if(spec.sound.konuss)for(const base of [[],['straight']]){
  const a=base.length?straight(spec):spec,b=voiced(spec,...base,'konuss'),{idle,limiter}=spec.engine,full=a.sound.turbo.full;
  const more=(sec,at)=>{const [x,y]=[a,b].map(s=>frames(run(s,sec,at),500).map(dB));return y.map((v,i)=>v-x[i])};
  const calm=more(2,{rpm:idle,load:0}),pull=more(8,t=>({rpm:1500+(limiter.cut-1500)*t/8,load:1,boost:full})),off=more(2,{rpm:4000,load:0}),top=Math.max(...pull);
  check(Math.max(...calm.map(Math.abs))<.6&&Math.min(...pull)>-.3&&top>(base.length?1.7:3.5)&&top<8.5&&Math.max(...off)<top,`${kind}${base.length?', straight pipe':''}: ${f1(Math.max(...calm))} dB at idle, ${f1(Math.min(...pull))} to ${f1(top)} dB in a full pull, ${f1(Math.max(...off))} dB off the throttle`);
  const loud=run(b,3,t=>({rpm:2500+(limiter.cut-2500)*t/3,load:1,boost:full}));steady(loud,kind+' cone');if(!quick)wav(`${dir}/${kind}-konuss${base.length?'-izputejs':''}.wav`,run(b,8,t=>({rpm:1500+(limiter.cut-1500)*Math.min(1,t/6),load:t<6?1:0,boost:t<6?full:full*Math.exp((6-t)*4)})));
 }
 { // A tuned engine asks for up to 1.42 times full load (Sound.tune). One number that is not finite silences the whole game.
  const wrong=[];
  for(const kind of Object.keys(cars))for(const parts of [[],['straight'],['konuss'],['turbina'],['straight','turbina','konuss']]){
   const spec=voiced(cars[kind],...parts);if(!spec)continue;const {idle,limiter}=spec.engine,full=spec.sound.turbo.full;
   const d=run(spec,.6,t=>({rpm:idle+(limiter.cut-idle)*t/.6,load:1.42,boost:full*1.5}));
   let peak=0;for(const v of d)peak=Number.isFinite(v)?Math.max(peak,Math.abs(v)):NaN;if(!(peak>.01&&peak<.999))wrong.push(kind+' '+parts+' '+peak);
  }
  check(!wrong.length,'every engine stays finite with the most a tune can ask of it '+wrong.join(', '));
  const core=engineCore(SR,cars.golf),out=new Float32Array(SR/4),loud=()=>{core.render(out,0,out.length);return rms(out)};
  loud();const before=loud();core.want.rpm=NaN;loud();const hurt=out.every(Number.isFinite);core.want.rpm=2000;loud();
  check(hurt&&loud()>before*.3,'a number that is none is swallowed, and the engine runs on');
 }
 console.log(failed.length?`\n${failed.length} FAILED`:'\nAll sound checks passed');process.exitCode=failed.length?1:0;
}
