import village from '../data/gramzda.json';
import houses from '../data/gramzda_houses.json';
import trees from '../data/gramzda_trees.json';

// Cubic Hermite curve tangent to both real P114 approaches.
const [x0,z0]=[824.55,1350], [x1,z1]=village.roads.find(r=>r.i===873164184).p.at(-1);
export const link=Array.from({length:61},(_,i)=>{
 const t=i/60,s=t*t*(3-2*t),d=z1-z0;
 return [x0+(x1-x0)*s+d*t*(1-t)*(.8704*(1-t)+.3322*t),z0+d*t];
});

export function addGramzda(town){
 town.roads.push({i:-1140,k:'primary',ref:'P114',name:'Priekule — Gramzda',p:link,w:7.4,
   outside:true,dirt:false,circle:false,bridge:false,one:false});
 for(const key of ['roads','zones','streams'])town[key].push(...village[key]);
 for(const b of houses){
   b.original=b.p;
   town.buildings.push(b);
 }
 town.trees.push(...trees);
 // Alternate short stands and open fields along the compressed stretch.
 for(const [a,b,side] of [[2,13,1],[9,27,-1],[32,47,1],[48,58,-1]]){
   const edge=link.slice(a,b+1).map(([x,z])=>[x+side*17,z]);
   town.zones.push(['forest',edge.concat(edge.map(([x,z])=>[x+side*95,z]).reverse())]);
   for(const [x,z] of edge)for(let k=0;k<8;k++){
     const v=Math.sin(x+k*83),u=Math.cos(z*7+k*41);
     town.trees.push([x+side*k*10+v*3,z+u*3,14+4*v+3*u]);
   }
 }
}
