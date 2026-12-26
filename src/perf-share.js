// Measures the speed of the game for every player and sends the record to the server, where the ones who make the game read it
// (`node tools/merijumi.mjs`). Nothing of it is seen in the game. It does not know who plays: no name, room, chat or id.
// Twice a day at most for one browser: once from the first metres, when everything is new to the graphics card, and once after
// ten minutes, when memory and heat begin to tell.
import {perf} from './perf-log.js';
const KEY='priekule-merijums',DAY=20*3600e3; // a little under a day, so that somebody who plays every evening is measured every evening
export const PARTS=[['sākums',0],['vēlāk',600000]]; // and after how many milliseconds of the game
/** Seconds of driving in one record, of anything drawn at most, and too little to be worth sending. And frames: whole ones, and at most. */
export const LENGTH={drive:90,all:240,least:15,whole:600,frames:20000};
const PATIENCE=30000,ADDRESS='/api/merijumi',LEAVING=60000; // a page that is closed may still send 64 KB
const storage=()=>{try{return localStorage}catch{return null}};
async function squeeze(text){
 const plain=new Blob([text]);if(typeof CompressionStream==='undefined')return plain;
 return new Response(plain.stream().pipeThrough(new CompressionStream('gzip'))).blob();
}
/** The parts that this browser may measure now. `told` is what it has kept: when each one was sent the last time. */
export function due(told,now){
 let last={};try{last=JSON.parse(told)||{}}catch{}
 return PARTS.filter(([name])=>!(Math.abs(now-last[name])<DAY));
}
export function perfShare({info,allowed,log=perf,store=storage(),page=document,clock=()=>Date.now(),
 // Our own tests drive a browser as well, and their speed says nothing.
 possible=/^https?:$/.test(location.protocol)&&!navigator.webdriver,
 send=(blob,leaving)=>fetch(ADDRESS,{method:'POST',body:blob,keepalive:leaving&&blob.size<LEAVING}),
 idle=f=>setTimeout(f,0)}){
 const read=()=>{try{return store.getItem(KEY)}catch{return null}};
 let parts=possible?due(read(),clock()):[],part=null,played=0,before=null,ready=null;
 function note(name){
  let last={};try{last=JSON.parse(read())||{}}catch{}
  try{store.setItem(KEY,JSON.stringify({...last,[name]:clock()}))}catch{}
 }
 function drop(){log.stop();log.clear();part=null;ready=null}
 /** Puts the record together, some milliseconds of work, and sends it. Whatever goes wrong here must not reach the player. */
 async function hand(leaving=false){
  const name=part;log.stop();part=null;ready=null;
  try{
   if(!allowed())return log.clear();
   const data=log.data({...info(),videokarte:log.card,dala:name},LENGTH.whole);log.clear();
   note(name);
   await send(await squeeze(JSON.stringify(data)),leaving);
  }catch{log.clear()}
 }
 page.addEventListener('visibilitychange',()=>{
  if(!part)return;
  // Perhaps he never comes back, and somebody who has had enough of a jerky game is the one to hear from.
  if(page.hidden){log.rest();if(ready!==null||log.moving>=LENGTH.least)hand(true)}
 });
 return {
  /** After every frame. `still`: the car does not move, so a few milliseconds go unnoticed. `acted`: a scene is on, and nobody drives. */
  tick(now,{still=false,acted=false}={}){
   if(!parts.length&&!part)return;
   if(before!==null)played+=Math.min(100,Math.max(0,now-before));before=now;
   if(!part){
    const next=parts.find(([,after])=>played>=after);
    if(!next||acted||!allowed())return;
    parts=parts.filter(p=>p!==next);part=next[0];log.clear();log.start();return;
   }
   if(ready===null){
    if(log.moving<LENGTH.drive&&log.driven<LENGTH.all&&log.frames<LENGTH.frames)return;
    log.stop();ready=now;if(log.moving<LENGTH.least)return drop(); // he has only stood there
   }
   if(still||now-ready>PATIENCE)idleHand();
  },
  /** A menu is open. */
  rest(){before=null;if(ready!==null)idleHand()},
  /** He has changed his mind in the settings. */
  changed(){if(part&&!allowed())drop()}
 };
 function idleHand(){if(ready===Infinity)return;ready=Infinity;idle(()=>{if(part)hand()})}
}
