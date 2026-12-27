// Measures the cars with the real driving code on level asphalt, without wind.
//   node tools/drive_check.mjs            times at 30, 60 and 144 frames/s
//   node tools/drive_check.mjs handling   corners, lift-off, drifts and brakes
//   node tools/drive_check.mjs trace      speed, gear, rpm and boost of the sprint
import {build} from 'esbuild';
import {specs as cars,roadSpecs} from '../src/specs.js';
export {cars};
const out=await build({stdin:{resolveDir:'src',contents:"export * from './dynamics.js';export {simulationClock} from './timing.js'"},bundle:true,write:false,format:'esm',loader:{'.bin':'binary'}});
const {move,simulationClock}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const idle={forward:false,back:false,left:false,right:false,hand:false},keys=k=>({...idle,forward:k.includes('w'),back:k.includes('s'),left:k.includes('a'),right:k.includes('d'),hand:k.includes('h')});
export function world(kind,{fps=60,type=0,snow=false}={}){
 const c={x:0,z:0,dir:0,speed:0,slip:0,steer:0,turn:0,spin:0,km:0},clock=simulationClock();let now=0,t=0,s=0;clock.tick(0,()=>{});
 const w={c,get t(){return t},get s(){return s},run(k,until,each){
  // Uneven frames, like a real screen, but always the same number of steps.
  for(let stop=false,start=t;!stop;){
   now+=1000/fps*(1+.3*Math.sin(now*.7));
   const inp=keys(typeof k==='function'?k(c,t):k);
   clock.tick(now,dt=>{
    if(stop)return;
    c.dir+=move(c,dt,inp,type,0,roadSpecs[kind],snow);t+=dt;const d=c.speed*dt;s+=Math.abs(d);
    c.x+=Math.sin(c.dir+c.slip)*d;c.z-=Math.cos(c.dir+c.slip)*d;each?.(c,t-start);
    if(typeof until==='number'?t-start>=until-1e-9:until(c,t-start))stop=true;
   });
  }
  return w;
 }};return w;
}
const hit=(list,v)=>{for(let i=1;i<list.length;i++)if(list[i][1]>=v){const [a,p]=list[i-1],[b,q]=list[i];return a+(b-a)*(v-p)/(q-p)}return NaN};
export function measure(kind,fps){
 const w=world(kind,{fps}),log=[[0,0,0]];
 w.run('w',90,(c,t)=>log.push([t,c.speed*3.6,w.s]));
 const at=v=>hit(log,v),quarter=log.findIndex(l=>l[2]>=402.336);
 // The scooter cannot reach 100. Don't wait for an unreachable braking speed.
 const from=Number.isFinite(at(103))?100:50;
 const b=world(kind,{fps});b.run('w',(c,t)=>c.speed*3.6>=from+3||t>=90);b.run('',(c,t)=>c.speed*3.6<=from||t>=90);const s0=b.s,t0=b.t;b.run('s',c=>c.speed<=.05);
 return {fps,'0-50':at(50),'0-100':at(100),'100-200':at(200)-at(100),'400 m s':log[quarter][0],'400 m km/h':log[quarter][1],top:Math.max(...log.map(l=>l[1])),[from+'-0 m']:b.s-s0,[from+'-0 s']:b.t-t0};
}
const deg=x=>(x*57.3).toFixed(0);
if(process.argv[1].endsWith('drive_check.mjs')){
 const mode=process.argv[2];
 for(const kind of Object.keys(roadSpecs)){
  if(mode==='trace'){
   let last=-1;const w=world(kind);w.run('w',30,(c,t)=>{const e=c.engine;if(e.gear!==last||Math.abs(t*2-Math.round(t*2))<.009&&t<12){last=e.gear;
    console.log(kind,t.toFixed(2),(c.speed*3.6).toFixed(0)+' km/h','g'+(e.gear+1),e.rpm.toFixed(0),'boost '+e.boost.toFixed(2),'load '+e.load.toFixed(2),'spin '+c.spin.toFixed(1),'ax '+c.phys.ax.toFixed(1),'pitch '+(c.body.pitch*57.3).toFixed(1))}});continue;
  }
  if(mode==='handling'){
   const show=(name,k,start,sec,snow=false,pre)=>{
    const w=world(kind,{snow});w.run('w',c=>c.speed*3.6>=start||c.engine.time>40);pre&&w.run(...pre);const rows=[];let max=0,ay=0,roll=0;const d0=w.c.dir,v0=w.c.speed;let top=v0;
    w.run(k,sec,(c,t)=>{max=Math.max(max,Math.abs(c.slip));ay=Math.max(ay,Math.abs(c.phys.ay));roll=Math.max(roll,Math.abs(c.body.roll));top=Math.max(top,c.speed);if(Math.abs(t*2-Math.round(t*2))<.006)rows.push(`${t.toFixed(1)}:${(c.speed*3.6).toFixed(0)}km/h ${deg(c.slip)}° yaw${deg(c.turn)} st${deg(c.steer)} spin${c.spin.toFixed(1)}`)});
    console.log(`${kind} ${name}: max slip ${deg(max)}°, ${(ay/9.81).toFixed(2)} g, roll ${(roll*57.3).toFixed(1)}°, turned ${deg(w.c.dir-d0)}°\n   `+rows.filter((_,i)=>rows.length<10||i%2).join(' | '));
   };
   const drift=(c)=>{const s=-c.slip*57.3;return 'w'+(s<20?'d':s>34?'a':'')};
   show('steady corner 80, on throttle','wd',80,4);show('corner 60 coasting','d',60,3);show('corner 100 on throttle','wd',100,4);
   show('lift-off in corner 90','d',90,2.5,false,['wd',1.2]);show('lane change 130',(c,t)=>'w',130,3,false,['wd',.35]);
   show('power slide 45','wd',45,5);show('held drift 45',drift,45,8);show('handbrake 60','dh',60,1.6);show('handbrake then catch','w',60,3,false,['dh',.5]);
   show('straight 180, tap right','w',180,3,false,['wd',.25]);show('snow drift',drift,40,6,true);show('snow handbrake','w',45,3,true,['dh',.8]);
   continue;
  }
  const spec=roadSpecs[kind],power=spec.engine.torque.map(([n,t])=>[n,t*n/9549*1.35962]).sort((a,b)=>b[1]-a[1])[0];
  console.log(`${kind}: ${power[1].toFixed(0)} PS at ${power[0]}, ${Math.max(...spec.engine.torque.map(r=>r[1]))} Nm`);
  console.table([30,60,144].map(f=>Object.fromEntries(Object.entries(measure(kind,f)).map(([k,v])=>[k,Number.isNaN(v)?'—':+v.toFixed(k==='fps'?0:2)]))));
 }
}
