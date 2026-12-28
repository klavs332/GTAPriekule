import {wayTo} from './routes.js';
import {tray,EGGS} from './eggs.js';
// Work beside the races: loads from one town to another in the van of the firm. The rules without any drawing;
// career.js keeps the money, career-mode.js shows it. The van is only lent for as long as he works.
/** Where loads are picked up and handed over, a piece of straight road in every town. `dir`: how a car put there stands. Another town needs only a line here. */
const towns=[
 {town:'Priekule',x:532.4,z:-447.8,dir:-1.012,wide:7.4,goods:[['Kiwi Market kartupeļi',0],['Alus kastes',1],['Veltas kūkas',2]]},
 {town:'Vaiņode',x:5454.1,z:687.8,dir:1.09,wide:9,goods:[['Dzelzceļa gulšņi',0],['Logu rāmji',1],['Televizori',2]]},
 {town:'Gramzda',x:546.4,z:3639.5,dir:.431,wide:9.4,goods:[['Šķembas lielmaisos',0],['Jumta loksnes',1],['Medus burkas',2]]},
 {town:'Purmsāti',x:-3253.3,z:2920.3,dir:2.771,wide:9,goods:[['Sausa malka',0],['Skolas soli',1],['Svaigas olas',2]]},
 {town:'Bunka',x:-4824.9,z:-5997.1,dir:1.765,wide:9,goods:[['Cementa maisi',0],['Koka mēbeles',1],['Spoguļi',2]]}
];
/** In the shape of race-spots.js, so that they stand on the map and as a ring on the road like the races do. */
export const depots=towns.map((t,i)=>{const id='bazes'+(i+1);return {...t,id,kind:'piegades',event:{id,type:'piegades',work:true,name:'Kravu bāze · '+t.town},night:false,loose:false}});
/** What kinds of load there are: how much more they pay, and what they stand, see tray() in eggs.js: m/s² without harm and shares lost above that. */
export const kinds=[
 {name:'izturīga',pay:1,hold:7.6,rate:.4},
 {name:'trausla',pay:1.25,hold:6.8,rate:.55},
 {name:'ļoti trausla',pay:1.5,hold:6,rate:.7}
];
/** By how many loads he has brought. Every step pays better, and the first ones open the more delicate loads. */
export const ranks=[
 {from:0,name:'Iesācējs',pay:1},{from:3,name:'Šoferis',pay:1.1},{from:10,name:'Pieredzējis šoferis',pay:1.2},{from:25,name:'Kravu karalis',pay:1.35}
];
export const rankOf=n=>ranks.filter(r=>n>=r.from).length-1;
export const KM=40,WHOLE=1.1; // euros for a kilometre of an ordinary load, and the extra when nothing at all is broken
export const UNLOAD=3; // seconds the van stands to be unloaded
const lengths=new Map();
/** Kilometres by road between two depots. */
export function kmOf(a,b){
 const key=[a.id,b.id].sort().join();
 if(!lengths.has(key)){
  const p=wayTo(a,b)||[[a.x,a.z],[b.x,b.z]];
  lengths.set(key,p.slice(1).reduce((n,q,i)=>n+Math.hypot(q[0]-p[i][0],q[1]-p[i][1]),0)/1000);
 }
 return lengths.get(key);
}
const five=n=>Math.round(n/5)*5;
/** The three loads that wait at this depot for somebody who has brought `n`: the same ones until he has brought another. */
export function orders(from,n){
 let seed=(n*7919+depots.indexOf(from)*104729+12345)%2147483647;const random=()=>(seed=seed*16807%2147483647)/2147483647;random();
 const to=depots.filter(d=>d!==from),rank=rankOf(n);
 return Array.from({length:3},(_,i)=>{
  const [goal]=to.splice(Math.floor(random()*to.length),1),kind=Math.min(i,rank),fit=from.goods.filter(g=>g[1]===kind),km=kmOf(from,goal);
  // Until he may have the delicate loads the ordinary one is all there is here, whatever the town.
  return {from,to:goal,kind,name:fit[0][0],km,pay:five(km*KM*kinds[kind].pay*ranks[rank].pay)};
 });
}
/** The load on the van: `share` of it is still whole. */
export const cargo=order=>{const t=tray(kinds[order.kind]);return Object.defineProperty(t,'share',{get:()=>t.left/EGGS})};
/** What the customer pays for this share of the load. */
export const paid=(order,share)=>Math.round(share>=1?order.pay*WHOLE:order.pay*Math.max(0,share));
export const talk={
 hello:['Buss ir uzkrauts. Atliek izvēlēties, uz kurieni.','Degviela uz firmas rēķina, krava uz tavas sirdsapziņas.','Vedam mierīgi. Klients maksā par veselo.'],
 whole:['Ne skrambiņas! Klients pieliek klāt.','Viss vesels. Tā arī vajag.'],
 most:['Gandrīz viss vesels. Der.','Pāris lietas saplīsa, bet klients neraudāja.'],
 poor:['Puse kravas ir drupačās. Līkumos lēnāk!','Te vajadzēja busu, nevis katapultu.'],
 on:'Krava vēl nav nogādāta. Ja beigsi tagad, par to nemaksās.',
 none:'Buss ir tukšs. Jaunu kravu paņem kādā no kravu bāzēm.'
};
