// The switch of the record in the settings, its light beside the clock, and the file it leaves on the player's own computer.
// Only for those who have opened the game with ?zurnals once; ?zurnals=nav takes it away again.
import {perf,hitches} from './perf-log.js';
import {askedLog,logs} from './perf-link.js';
const KEY='F4';
export function perfPanel({find,read,save,address='',info,say,screen=globalThis}){
 const asked=askedLog(address);if(asked&&!(asked==='ja'&&logs(read('zurnals'))))save('zurnals',asked);
 const button=find('perfRecord'),light=find('perfLight');button.hidden=!logs(read('zurnals'));
 if(button.hidden)return {tick(){}};
 let ready=false,told='',atOnce=read('zurnals')==='sāk'; // a record that was full stopped by itself and waits to be saved
 const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
 function show(){
  button.setAttribute('aria-pressed',String(perf.on));find('perfState').textContent=perf.on?'Beigt un saglabāt':ready?'Saglabāt':'Sākt';light.hidden=!perf.on;told='';tick();
 }
 function tick(){
  if(atOnce){atOnce=false;save('zurnals','ja');begin()}
  if(!perf.on)return;
  if(perf.full){perf.stop();ready=true;show();return say('Žurnāls ir pilns. Iestatījumos pie “Grafika” spied “Saglabāt”',6000)}
  const text=clock(perf.seconds)+(perf.marks?' · '+perf.marks:'');if(text!==told)light.textContent=told=text;
 }
 function begin(){ready=false;perf.start();say('Ieraksta. Brauc, un pēc rāviena spied '+KEY+' vai sarkano pogu pie pulksteņa',5000);show()}
 function mark(){if(perf.on){perf.mark();tick();say('Rāviens atzīmēts',900)}}
 function keep(){
  ready=false;
  if(!perf.frames)return say('Žurnāls ir tukšs. Sāc ierakstu un pabrauc',4000);
  const data=perf.data({...info(),made:new Date().toISOString()}),a=document.createElement('a'),two=n=>String(n).padStart(2,'0'),d=new Date();
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
  a.download='priekule-zurnals-'+d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate())+'-'+two(d.getHours())+two(d.getMinutes())+two(d.getSeconds())+'.json';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  say('Žurnāls saglabāts lejupielādēs. Rāvieni: '+hitches(data.dt).length,5000);
 }
 button.onclick=()=>{if(perf.on){perf.stop();keep()}else if(ready)keep();else return begin();show()};
 light.onclick=mark;
 screen.addEventListener('keydown',e=>{if(e.code===KEY&&perf.on&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();e.stopImmediatePropagation();mark()}},true);
 for(const type of ['visibilitychange','blur','focus','resize'])(type==='visibilitychange'?document:screen).addEventListener(type,()=>perf.event('logs',type==='visibilitychange'?document.visibilityState:type));
 if(!atOnce)show();
 return {tick};
}
