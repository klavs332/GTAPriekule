// The first job, which earns the first money, and two evening errands. Each evening errand starts where the previous one ends, so a time is
// comparable whether the errand is driven alone or as a part of the whole round.
// To move an errand change x and z (game metres); the car park, map pin, marker
// and the next start follow. Gatis lives at a public place on purpose. Records
// are kept under `key`, so it stays with the errand when the list changes. The
// place in the list is what the server sends to friends, so add new ones at the end.
// An errand with `stops` visits them in turn; its own x and z are the last stop.
const centre={x:-142.3,z:-854};
export const missions=[
 {key:'0',name:'Brāļu kapi',task:'Aizbrauc uz brāļu kapiem uzpīpēt',doing:'Uzpīpē',done:'Uzpīpēts pie brāļu kapiem',
  news:'uzpīpēja pie brāļu kapiem',icon:'cig',x:654.8,z:938.2,seconds:6,mood:0},
 {key:'2',name:'Pie Gata',task:'Aizbrauc pie Gata uz aliem',doing:'Dzer alu ar Gati',done:'Ali pie Gata izdzerti',
  news:'dzer alus pie Gata',icon:'beer',x:454.8,z:-493.6,seconds:8,mood:22},
 {key:'maisi',name:'Maisi uz centru',task:'Aizved maisus no apļa uz centru',done:'Maisi aizvesti',news:'aizveda maisus uz centru',
  icon:'sack',mood:0,...centre,stops:[
   {name:'Maisi pie apļa',task:'Pirmais darbs: brauc uz zilgano staru pie apļa un iekrauj maisus',doing:'Iekrauj maisus',icon:'sack',x:-296.4,z:44,seconds:4},
   {name:'Maisi uz centru',task:'Maisi uz jumta. Ved tos uz centru, pie veikala top!',doing:'Izkrauj maisus',icon:'sack',...centre,seconds:4}
  ]}
];
export const STARTER=missions.findIndex(m=>m.stops),GATIS=missions.findIndex(m=>m.icon==='beer');
export const NEAR=10;
export const from=(i,first)=>i&&i!==STARTER?{x:missions[i-1].x,z:missions[i-1].z}:first;

/** Progress without any drawing. step() returns 'stop', 'leave', 'next' (stop), 'done' or ''. */
export function errands(){
 const s={i:-1,leg:0,time:0,total:0,round:false,running:false,hold:0,away:Infinity};
 const goal=()=>missions[s.i]?.stops?.[s.leg]??missions[s.i];
 return Object.assign(s,{
  /** Where to go now: the errand itself or its current stop. */
  goal,
  start(i,round=false){Object.assign(s,{i,leg:0,round,time:0,total:0,running:false,hold:0,away:Infinity})},
  /** Go on from the place where the car stands. False after the last errand. */
  next(){
   if(!missions[s.i+1]||missions[s.i+1].stops||s.i===STARTER)return false;
   Object.assign(s,{i:s.i+1,time:0,running:false,hold:0,away:Infinity});return true;
  },
  stop(){s.i=-1;s.hold=0;s.round=false},
  step(t,car){
   const m=goal();if(!m)return '';
   const v=Math.abs(car.speed);
   s.away=Math.hypot(car.x-m.x,car.z-m.z);
   if(!s.running&&v>.05)s.running=true;
   if(s.away<NEAR&&(s.hold?v<1.5:v<.5)){
    const first=!s.hold;s.hold+=t;
    if(s.hold>=m.seconds){
     if(missions[s.i].stops?.[s.leg+1]){s.leg++;s.hold=0;s.away=Infinity;return 'next'}
     s.total+=s.time;return 'done'}
    return first?'stop':'';
   }
   if(s.hold){s.hold=0;return 'leave'}
   if(s.running)s.time+=t;
   return '';
  }
 });
}
