import {town,inside,blocked,closest,H} from './town.js';
import {cornerAt} from './corners.js';

// The car park by the junction of Dambja and Aizputes iela: bay -> seed of the car in it. The bays nearest
// the junction stay empty, because the racing line cuts that corner.
const DAMBJA={9:18060,11:18445};
// The car park below Brāļu kapi stays empty: Gatis asked for it.
const EMPTY=[402.22,817.9];

// A row is fitted to one marked parking polygon, on the side away from
// the through lane. The occupancy, bay count and vehicle types are illustrative.
export function parkingPlan(){
 const result=[];
 for(const [kind,p] of town.zones){
   if(kind!=='parking')continue;
   const top=p.some(([x,z])=>Math.hypot(x+159.5,z+862.27)<1);
   const dambja=p.some(([x,z])=>Math.hypot(x+170.1,z+232.23)<1);
   const empty=p.some(([x,z])=>Math.hypot(x-EMPTY[0],z-EMPTY[1])<1);
   const cx=p.reduce((s,[x])=>s+x,0)/p.length,cz=p.reduce((s,[,z])=>s+z,0)/p.length;
   let best=[],bestScore=-Infinity;
   for(let j=0;j<p.length;j++){
     const [a,b]=p[j],[u,v]=p[(j+1)%p.length],L=Math.hypot(u-a,v-b);
     if(L<8||(top&&j!==2))continue;
     const c=(u-a)/L,s=(v-b)/L,sign=Math.sign((cz-b)*c-(cx-a)*s);
     const n=Math.floor(L/2.65),bays=[];
     for(let k=0;k<n;k++){
       const t=L*.5+(k-(n-1)*.5)*2.65;
       const x=a+c*t-sign*s*2.85,z=b+s*t+sign*c*2.85;
       function pt(i,j){return [x+i*c-j*s,z+i*s+j*c]}
       const edges=[pt(-1.32,-2.36),pt(1.32,-2.36),pt(1.32,2.36),pt(-1.32,2.36)];
       if(!edges.every(([x,z])=>inside(x,z,p)))continue;
       const test=[...edges,pt(0,0),pt(0,-1.7),pt(0,1.7)];
       if(test.some(([x,z])=>{
         const q=closest(x,z);
         return blocked(x,z,.85)||(q.s&&q.d<q.s.r.w/2+.43)||!!cornerAt(x,z,.43);
       }))continue;
       const levels=edges.map(([x,z])=>H(x,z));
       if(Math.max(...levels)-Math.min(...levels)>.31)continue;
       const fence=[pt(-.88,-2.09),pt(.88,-2.09),pt(.88,2.09),pt(-.88,2.09)];
       fence.push(fence[0]);
       bays.push({x,z,c,s,edges,fence,k});
     }
     if(bays.length>bestScore){best=bays;bestScore=bays.length}
   }
   for(const [i,bay] of best.entries()){
     const seed=dambja&&DAMBJA[bay.k]||Math.abs(Math.round(cx*57+cz*29))+77*i;
     const used=empty?false:dambja?bay.k in DAMBJA:top?[1,2,6,10].includes(bay.k):i%4===seed%3&&i<19;
     result.push({...bay,used,seed});
   }
 }
 return result;
}
export const parking=parkingPlan();
