// Three evening errands. Each starts where the previous one ends, so a time is
// comparable whether the errand is driven alone or as a part of the whole round.
// To move an errand change x and z (game metres); the car park, map pin, marker
// and the next start follow. Gatis lives at a public place on purpose.
export const missions=[
 {name:'Brāļu kapi',task:'Aizbrauc uz brāļu kapiem uzpīpēt',doing:'Uzpīpē',done:'Uzpīpēts pie brāļu kapiem',
  news:'uzpīpēja pie brāļu kapiem',icon:'cig',x:654.8,z:938.2,seconds:6,mood:0},
 {name:'Pils parks',task:'Aizbrauc uz parku uzpīpēt jointu',doing:'Pīpē jointu',done:'Joints parkā izpīpēts',
  news:'parkā izpīpēja jointu',icon:'joint',x:-324.4,z:-184.1,seconds:7,mood:22},
 {name:'Pie Gata',task:'Aizbrauc pie Gata uz aliem',doing:'Dzer alu ar Gati',done:'Ali pie Gata izdzerti',
  news:'dzer alus pie Gata',icon:'beer',x:454.8,z:-493.6,seconds:8,mood:22}
];
export const NEAR=10;
export const from=(i,first)=>i?{x:missions[i-1].x,z:missions[i-1].z}:first;

/** Progress without any drawing. step() returns 'stop', 'leave', 'done' or ''. */
export function errands(){
 const s={i:-1,time:0,total:0,round:false,running:false,hold:0,away:Infinity};
 return Object.assign(s,{
  start(i,round=false){Object.assign(s,{i,round,time:0,total:0,running:false,hold:0,away:Infinity})},
  /** Go on from the place where the car stands. False after the last errand. */
  next(){
   if(s.i+1>=missions.length)return false;
   Object.assign(s,{i:s.i+1,time:0,running:false,hold:0,away:Infinity});return true;
  },
  stop(){s.i=-1;s.hold=0;s.round=false},
  step(t,car){
   const m=missions[s.i];if(!m)return '';
   const v=Math.abs(car.speed);
   s.away=Math.hypot(car.x-m.x,car.z-m.z);
   if(!s.running&&v>.05)s.running=true;
   if(s.away<NEAR&&(s.hold?v<1.5:v<.5)){
    const first=!s.hold;s.hold+=t;
    if(s.hold>=m.seconds){s.total+=s.time;return 'done'}
    return first?'stop':'';
   }
   if(s.hold){s.hold=0;return 'leave'}
   if(s.running)s.time+=t;
   return '';
  }
 });
}
