// A shortened, fictional P135 beyond the surveyed road. From the end of
// Vaiņodes iela to the village sign the two stretches together are 4 km.
import {vainodeHouse} from './vainode.js';

// Join the two surveyed P135 approaches, matching the slopes in plan.
export const highway=Array.from({length:101},(_,i)=>{
 const t=i/100;
 const z=278.73+50.32*t*t*(3-2*t)+1300*t*(1-t)*(.114*(1-t)+.173*t)
   +53.4*Math.sin(3*Math.PI*t)*Math.sin(Math.PI*t);
 return [2500+i*13,z];
});

export function addVainodeRoad(town){
 const common={circle:false,one:false,bridge:false,outside:true};
 town.roads.push({...common,i:-1349,p:highway,k:'primary',w:7.4,dirt:false,name:'Priekule — Vaiņode',ref:'P135'});
 // Alternate fields and wooded stretches, opening onto two isolated farms.
 let seed=135;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function plot(a,b,side,wood){
  const edge=highway.slice(a,b+1).map(([x,z])=>[x,z+side*(10+random()*5)]);
  const back=edge.slice().reverse().map(([x,z])=>[x,z+side*(wood?55+random()*15:155)]);
  town.zones.push([wood?'forest':'farmland',edge.concat(back)]);
  if(!wood)return;
  for(const [x,z] of edge){
   for(let j=0;j<7;j++){
    const tree=[x+10*random()-5,z+side*(j*8+5*random()),9+12*random()];
    if(random()<.36)tree.spruce=true;
    town.trees.push(tree);
   }
  }
 }
 for(const p of [[1,18,-1],[14,25,1],[42,65,-1],[51,70,1],[86,96,-1],[83,95,1]])plot(...p,true);
 for(const p of [[1,12,1],[20,40,-1],[38,49,1],[67,84,-1],[73,81,1]])plot(...p,false);
 for(const [i,side,id] of [[32,1,-1348],[76,-1,-1347]]){
  const [x,z]=highway[i],farm=-136000-(i===32?0:3);
  const at=(u,v)=>[x+side*u,z+side*v];
  town.roads.push({...common,i:id,k:'track',w:3.6,dirt:true,name:'',ref:'',p:[highway[i],at(1,17),at(-2,33),at(0,51)]});
  town.buildings.push(vainodeHouse(farm,...at(-18,34),16,9,.12),
    vainodeHouse(farm-1,...at(17,44),25,12,1.55,1,'barn'),
    vainodeHouse(farm-2,...at(-9,67),20,8,-.08,1,'barn'));
  for(const [u,v,h] of [[-33,24,16],[-16,19,12],[-7,21,9],[9,27,19],[32,53,15],[-23,58,14],[-30,59,12]])
    town.trees.push([...at(u,v),h]);
 }
 // The last bend opens onto a short avenue.
 for(const [x,z] of highway.slice(97,100))for(const s of [-1,1])town.trees.push([x,z+s*10,12+random()*4]);
}
