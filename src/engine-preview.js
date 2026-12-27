import {t18} from './sound-18t.js';
import {engineCore} from './engine-core.js';

// Estimated exhaust arrival offsets in firing intervals and seconds, in firing order.
// They affect the collector only. The crank and the inlet keep their regular timing.
const four={cylinders:4,idle:850,fuel:'petrol',displacement:2};
const base={...t18,straight:undefined,samples:null};
export const voices=[
 {id:'gc8',name:'Impreza GC8',engine:{...four,layout:'H4'},top:7550,
  sound:{...base,level:.91,exhaust:.88,idleFuel:.25,even:.12,dark:2400,body:1.28,drive:[1.15,1.67],rasp:.22,
   // EJ: 1-3 on one side, then 2-4 across the longer branch.
   uneven:{force:[1,.88,.62,.48],time:[0,0,0,0],cycle:.084,arrival:[0,.025,.32,.27],runner:[0,.00022,.00184,.0014]},
   pulse:{fall:[86,46],rise:[15,7],pump:.28},
   pipe:{length:3.34,speed:535,closed:.31,open:.35,dull:2550,turbo:1610,lowcut:42,steepen:.75},
   formants:[[65,1.15,1.36],[106,1.6,1.24],[188,1.6,.72],[320,1.55,.61],[610,2,.56],[980,2,.38]],
   // The hollow notes grow with the revs, or the rushing air of the turbo covers them from 4000 rpm.
   revs:{from:2700,to:5200,gain:[1.1,1.4,1.8,2.8,2.4,1.2]},
   turbo:{...t18.turbo,full:1.13,level:.115,wake:[2300,3700]},valve:{...t18.valve,level:.145,fall:.145}}},
 {id:'gsx',name:'Eclipse GSX',engine:{...four,layout:'I4',idle:790},top:7040,
  sound:{...base,level:.71,exhaust:.86,idleFuel:.20,body:1.18,dark:3900,drive:[1.08,1.74],rasp:.41,
   uneven:{force:[1,.88,.97,.84],time:[0,.003,0,-.002],cycle:.052,arrival:[0,.018,.006,.02],runner:[0,.00029,.00009,.00032]},
   pulse:{fall:[69,30],rise:[13,4.5],pump:.23},
   pipe:{length:2.91,speed:555,closed:.24,open:.31,dull:4150,turbo:2180,lowcut:58,steepen:1.12},
   formants:[[88,1.3,1.22],[172,1.6,.65],[315,1.7,.74],[525,1.9,.86],[942,2,1.08],[1560,2,.63]],
   turbo:{...t18.turbo,full:.98,level:.29,air:.37,wake:[1900,3300],inertia:154,hz:[1280,5010]},
   valve:{...t18.valve,level:.31,fall:.22,beats:[13,7],hz:[1580,3700]}}},
 {id:'c5',name:'Corvette C5 Z06',engine:{cylinders:8,layout:'V8',fuel:'petrol',idle:760,displacement:5.7},top:7100,
  sound:{...base,level:.65,exhaust:.91,even:.13,idleFuel:.23,dark:3130,body:1.17,drive:[1.04,1.73],rasp:.30,air:340,intake:.048,release:0,
   // LS6 cross-plane, 1-8-7-2-6-5-4-3. One tailpipe is nearer the listener.
   uneven:{force:[1,.55,.98,.52,.62,.91,.54,1],time:[0,0,0,0,0,0,0,0],cycle:.071,arrival:[0,.094,.02,.1,.132,.026,.13,.01],runner:[0,.00061,.00008,.00068,.00081,.00012,.00072,0]},
   pulse:{fall:[86,47],rise:[20,5.8],pump:.3},
   pipe:{length:3.72,speed:551,closed:.36,open:.43,dull:3020,turbo:3150,lowcut:36,steepen:.67},
   formants:[[52,1.25,1.35],[96,1.4,1.26],[153,1.6,1.18],[287,1.8,.69],[520,1.7,.58,.96],[931,1.9,.57],[1420,2,.39]],
   turbo:{...t18.turbo,level:0,rush:0},valve:null,konuss:undefined}}
];

// A high-overlap cam on the C5 only. Weak burns at idle alternate with recovery under load.
const v8=voices.find(v=>v.id==='c5');
export const cammed={...v8,id:'c5-cam',top:8000,engine:{...v8.engine,idle:905},
 sound:{...v8.sound,idleFuel:.055,rasp:.4,pulse:{fall:[58,47],rise:[7,5.8],pump:.11},
 uneven:{...v8.sound.uneven,cycle:.115},pipe:{...v8.sound.pipe,dull:4250}}};

const duration=spec=>spec===cammed?13.95:11.5;
// A blip, a pull through two shifts and engine braking. One block per step for live playback.
export function* audition(spec,rate){
 const core=engineCore(rate,spec),{idle}=spec.engine,top=spec.top;
 const points=[[0,idle,0],[1.35,idle,0],[1.44,1150,.75],[1.8,3350,.74],[1.86,3350,0],[2.65,1370,.02],
 [2.83,1550,.94],[3.35,2280,.86],[3.93,2930,1],[4.93,top,1],[4.98,top,0],[5.23,top*.635,.03],[5.31,top*.64,1],
 [7.64,top*.98,1],[7.69,top*.98,0],[7.94,top*.70,0],[8.02,top*.70,1],[9.36,top*.88,1],[9.43,top*.88,0],[11.5,top*.46,0]];
 core.render(new Float32Array(4096),0,4096);
 const chop=spec===cammed,extra=duration(spec)-11.5;
 let k=1,boost=0,phase=0;
 for(let i=0;i<Math.round(duration(spec)*rate);i+=128){
  const elapsed=i/rate,t=Math.max(0,elapsed-extra);while(t>points[k][0])k++;
  const [a,r,l]=points[k-1],[b,s,m]=points[k],f=(t-a)/(b-a),rpm=r+(s-r)*f,load=l+(m-l)*f;
  const target=spec.engine.cylinders===8?0:spec.sound.turbo.full*load*(t<2.65?.18:1)*Math.min(1,Math.max(0,(rpm-1700)/1700));
  boost+=(target-boost)*(1-Math.exp(-128/rate/(target>boost?.18:.09)));
  let surge=0,charge=0;
  if(chop&&rpm<1500){
   const blend=Math.min(1,(1500-rpm)/480),turn=2*Math.PI;
   phase+=turn*128/rate*(3.25+.29*Math.sin(elapsed*6.8)+.22*Math.sin(elapsed*11.4));
   // A quick recovery followed by a longer coast. Smooth both ends of each stroke.
   const cycle=phase/turn%1,rise=.26,x=cycle<rise?cycle/rise:(1-cycle)/(1-rise);
   // A tight burst of strong fires, then quieter pumping between bursts.
   const recovery=Math.max(0,Math.cos(phase-turn*rise*.46));
   charge=blend*recovery**3*.76*(1+.14*Math.sin(phase*.47));
   surge=blend*(118*(2*x*x*(3-2*x)-1)+19*Math.sin(phase*.53));
  }
  Object.assign(core.want,{rpm:rpm+surge,load:load+charge,boost,fuel:load<.02&&rpm>1900?0:1});
  const data=new Float32Array(Math.min(128,Math.round(duration(spec)*rate)-i));core.render(data,0,data.length);
  const fade=Math.min(1,elapsed*20,(11.5-t)*3);
  for(let j=0;j<data.length;j++)data[j]*=fade;
  yield data;
 }
}

// Render in short slices so that switching or leaving the panel can cancel even on a phone.
export function previewButtons(box,sound){
 let active=null;
 function stop(){
  if(!active)return;
  const {button,source,timer}=active;active=null;
  clearInterval(timer);source?.stop();button.setAttribute('aria-pressed','false');
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 const cam=document.createElement('button');cam.type='button';cam.className='camOption';
 function toggle(on){
  cam.setAttribute('aria-pressed',String(on));
  cam.textContent='C5 · Sporta sadalene '+(on?'ieslēgta · 8000':'izslēgta · 7100')+' apgr./min';
 }
 toggle(false);
 for(const voice of voices){
  const button=document.createElement('button');button.type='button';button.textContent=voice.name;
  button.setAttribute('aria-pressed','false');box.append(button);
  if(voice===v8)cam.onclick=()=>{
   toggle(cam.getAttribute('aria-pressed')!=='true');
   stop();button.click();
  };
  button.onclick=()=>{
   const same=active?.button===button;stop();
   if(same||!sound.ctx||sound.muted)return;
   const selected=voice===v8&&cam.getAttribute('aria-pressed')==='true'?cammed:voice;
   const ctx=sound.ctx,rate=32000,buffer=ctx.createBuffer(1,Math.round(rate*duration(selected)),rate),data=buffer.getChannelData(0),steps=audition(selected,rate);
   let pos=0;
   button.setAttribute('aria-pressed','true');
   const job=active={button,timer:setInterval(()=>{if(!box.getClientRects().length||sound.muted)stop()},80)};
   function fill(){
    if(job!==active)return;
    const end=performance.now()+6;
    while(pos<data.length){
     const chunk=steps.next().value;data.set(chunk,pos);pos+=chunk.length;
     if(performance.now()>end){setTimeout(fill,0);return}
    }
    const source=job.source=ctx.createBufferSource();
    source.buffer=buffer;source.connect(sound.preview);
    source.onended=()=>{source.disconnect();if(active===job)stop()};
    source.start();
   }
   fill();
  };
 }
 box.append(cam);
}
