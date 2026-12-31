// Zviedru vārti stand wider in the game than on the map, so that two cars pass each other under the arch. The north
// corner by the road keeps its place. Everything south of the arch, with the whole wing, stands WIDER metres further off.
// Metres in the building's own axes: x runs north along the front, z out of the gate to the roundabout.
export const gateHouse={i:627762242,x:-320.17,z:81.97,turn:Math.PI/2-.2};
const c=Math.cos(gateHouse.turn),s=Math.sin(gateHouse.turn),NORTH=1.97; // the north side of the opening, as surveyed
export const WIDER=2.06;
/** Half the width of the opening, and where its middle is. */
export const opening={half:NORTH+WIDER/2,mid:-WIDER/2};
/** Metres along the front of the gate. */
export const along=(x,z)=>(x-gateHouse.x)*c-(z-gateHouse.z)*s;
const south=([x,z],by)=>[x-c*by,z+s*by];
/** Moves the footprint and the footpaths of the map to fit. */
export function widenGate(town){
 const b=town.buildings.find(b=>b.i===gateHouse.i);
 b.p=b.p.map(p=>along(...p)<-NORTH?south(p,WIDER):p);
 [b.x,b.z]=south([b.x,b.z],WIDER/2);b.l+=WIDER;
 for(const r of town.roads){
  // Two of the paths are the steps to the doors of the wing, three meet under the arch.
  if(r.i===1308149106||r.i===1308149108)r.p=r.p.map(p=>along(...p)<-6?south(p,WIDER):p);
  if([1308149089,1308149105,1308149113].includes(r.i))r.p=r.p.map((p,i)=>i===0||r.i===1308149089?south(p,WIDER/2):p);
 }
}
// A race may go under the arch: off Zviedru vārtu iela between the two strips of footway, straight through and out onto the
// roundabout. The first and the last point are junctions of the streets, `under` is the middle of the arch.
export const under=[gateHouse.x+opening.mid*c,gateHouse.z-opening.mid*s];
export const gateWay=[{w:3.7,dirt:false,p:[[-348.87,72.92],[-346.2,73.1],[-343.9,74.6],[-342.4,76.5],[-340.4,78.2],[-337.2,79.5],[-332,80.6]]},
 // Whoever comes from the school drives straight over the junction, past the tip of the grass, and not along the middle of both streets.
 {w:5,dirt:false,on:true,p:[[-383.88,70.63],[-376,74],[-370,76.2],[-364,76.8],[-356,75.6]]},{w:4.6,dirt:false,on:true,p:[[-356,75.6],[-347.5,74],[-341,77],[-337,79]]},{w:4,dirt:false,on:true,p:[[-337,79],[-332,80.6]]},
 {w:5.4,dirt:false,p:[[-332,80.6],under,[-312.5,84.6]]},{w:6,dirt:false,p:[[-312.5,84.6],[-306,84.9],[-299.24,84.02]]}];
