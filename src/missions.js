import {tray,EGGS} from './eggs.js';
// The errands. The first two are the evening round: each starts where the previous one ends, so a time is
// comparable whether the errand is driven alone or as a part of the whole round. One that is `alone` belongs
// to no round and starts at the very place it ends, facing `head`.
// To move an errand change x and z (game metres); the car park, map pin, marker
// and the next start follow. Gatis lives at a public place on purpose. Records
// are kept under `key`, so it stays with the errand when the list changes.
// `pickup` is a place to call at first. What is loaded there has to arrive, see eggs.js, within `limit` seconds
// of driving in all, summer or winter. `who` waits there (marker.js), first looked for in the direction `side`.
/** Whether the player is offered them. Off for now: the story has their place in the menu. */
export const MISSIONS=false;
export const missions=[
 {key:'0',name:'Klusuma brīdis',task:'Aizbrauc uz brāļu kapiem uzpīpēt',doing:'Uzpīpē',done:'Uzpīpēts pie brāļu kapiem',
  news:'uzpīpēja pie brāļu kapiem',icon:'cig',x:654.8,z:938.2,seconds:6,mood:0},
 {key:'2',name:'Vakars pie Gata',task:'Aizbrauc pie Gata uz aliem',doing:'Dzer alu ar Gati',done:'Ali pie Gata izdzerti',after:'Auto paliek pie Gata',
  news:'dzer alus pie Gata',icon:'beer',x:454.8,z:-493.6,seconds:8,mood:22,who:'gatis'},
 {key:'olas',name:'Piegāde Veltai',task:'Paņem Kiwi Market 30 olas un ved Veltai uz pagalmu Liepājas ielā. Maigi!',doing:'Velta skaita olas',
  news:'atveda Veltai olas',icon:'egg-icon',x:-326,z:-827.8,seconds:3,mood:0,who:'velta',side:Math.PI,alone:true,head:Math.PI/2,limit:[140,190],
  pickup:{name:'Kiwi Market',icon:'egg-icon',doing:'Liek olas uz sēdekļa',x:97.6,z:-612.2,seconds:4,who:'clerk',side:-.15,out:8}}
];
export const NEAR=10;
/** In free driving one can still stop for a cigarette at Brāļu kapi, by the road or at the foot of the statue. */
export const BREAK={...missions[0],reach:30,offer:'Uzpīpēt pie Brāļu kapiem'};
export const atBreak=car=>Math.hypot(car.x-BREAK.x,car.z-BREAK.z)<BREAK.reach;
export const from=(i,first)=>missions[i]?.alone?{x:missions[i].x,z:missions[i].z}:i?{x:missions[i-1].x,z:missions[i-1].z}:first;

/** What Velta can bake: 3 a cake, 2 pancakes, 1 an omelette. A late cake is no cake any more. */
export const CAKE=26,PANCAKES=13;
export const baked=(eggs,late)=>Math.max(1,(eggs>=CAKE?3:eggs>=PANCAKES?2:1)-(late?1:0));
/** The best delivery is kept as "eggs seconds". More eggs count first, then the time. */
export const delivery=text=>{const [eggs,time]=String(text||'').split(' ').map(Number);return eggs>0&&eggs<=EGGS&&time>0?{eggs,time}:null};
export const better=(a,b)=>!b||a.eggs>b.eggs||a.eggs===b.eggs&&a.time<b.time;

/**
 * Progress without any drawing. step() returns 'stop', 'leave', 'done', with a pickup also 'loaded' and
 * 'spilt' when nothing is left and the car has to go back for more, or ''.
 */
export function errands(snow=false){
 const clean={time:0,running:false,hold:0,away:Infinity,cargo:null};
 const s={i:-1,total:0,round:false,...clean};
 return Object.defineProperties(Object.assign(s,{
  start(i,round=false){Object.assign(s,{i,round,total:0},clean)},
  /** Go on from the place where the car stands. False after the last errand. */
  next(){
   if(!missions[s.i+1]||missions[s.i+1].alone||missions[s.i].alone)return false;
   Object.assign(s,{i:s.i+1},clean);return true;
  },
  stop(){s.i=-1;s.hold=0;s.round=false;s.cargo=null},
  step(t,car,type=0){
   const m=missions[s.i];if(!m)return '';
   const goal=s.goal,v=Math.abs(car.speed);
   s.cargo?.step(t,car,type);
   s.away=Math.hypot(car.x-goal.x,car.z-goal.z);
   if(!s.running&&v>.05)s.running=true;
   if(s.cargo&&!s.cargo.left){s.cargo=null;s.hold=0;return 'spilt'}
   if(s.away<NEAR&&(s.hold?v<1.5:v<.5)){
    const first=!s.hold;s.hold+=t;
    if(s.hold>=goal.seconds){
     if(goal!==m){s.cargo=tray();s.hold=0;return 'loaded'}
     s.total+=s.time;return 'done';
    }
    return first?'stop':'';
   }
   if(s.hold){s.hold=0;return 'leave'}
   if(s.running)s.time+=t;
   return '';
  }
 }),{
  /** Where to go now: {x,z,seconds,doing,icon}, or null. */
  goal:{get(){const m=missions[s.i];return m?m.pickup&&!s.cargo?m.pickup:m:null}},
  /** Seconds left, below nothing when it is late. Infinity without a limit. */
  left:{get(){const l=missions[s.i]?.limit;return l?l[+snow]-s.time:Infinity}}
 });
}
