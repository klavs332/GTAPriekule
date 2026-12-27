// Only the gap between the two clipped ends of OSM way 117789853 is
// shortened. A cubic Hermite curve follows both surveyed end tangents.
const run=1132,start=86.92/144.62,end=183.13/214.5;
export const approach=Array.from({length:101},(_,i)=>{
 const t=i/100,q=1-t;
 const z=1350+550*t*t*(3-2*t)+run*t*q*(q*start-t*end)
   +35*Math.sin(3*Math.PI*t)*Math.sin(Math.PI*t)**2;
 return [i===100?-2574.68:-1442.68-run*t,z];
});

export function addPurmsatiRoad(town){
 town.roads.push({i:-12110,k:'secondary',name:'Priekule — Purmsāti — Kalēti',ref:'V1211',
  p:approach,w:7,dirt:true,circle:false,one:false,bridge:false,outside:true});
 // Breaks in the wooded verges open onto fields. Keep the last trees
 // north of the measured crowns on the Purmsāti sheet.
 let seed=1211;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(const [a,b,side] of [[9,28,-1],[17,22,1],[41,59,1],[54,79,-1],[77,88,1]]){
  const edge=approach.slice(a,b+1).map(([x,z])=>[x,z+side*(14+rand()*5)]);
  const back=edge.slice().reverse().map(([x,z])=>[x,z+side*54]);
  town.zones.push(['forest',edge.concat(back)]);
  for(const [x,z] of edge)for(let j=0;j<7;j++){
   const tree=[x+rand()*9-4.5,z+side*(j*7+rand()*5),8+rand()*13];
   if(rand()<.24)tree.spruce=true;
   town.trees.push(tree);
  }
 }
}
