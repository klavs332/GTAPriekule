// The signs at the crossroads of Knīveri, where the gravel road from Ezere to Grobiņa crosses the road from
// Priekule to Ilmāja. The places on the plates are the ends of those roads; the plates themselves are made up.
export const crossroads=[-182,-3699.7];
const arms=[['Priekule',0,1,1],['Ilmāja',0,-1,1],['Embūte',1,0,0],['Grobiņa',-1,0,0]];
export function knivereSigns({signpost,sign,nameplate,free,reserve}){
 const [x,z]=crossroads,half=6.6;
 for(const [name,u,v,main] of arms){
  // Someone who comes in along this arm reads where the other three go.
  const yaw=Math.atan2(-u,-v),at=(d,off)=>[x+u*d+v*off,z+v*d-u*off];
  const [a,b]=at(34,half);
  if(free(a,b,.5)&&reserve(a,b,1.2))signpost(a,b,2.45,2.75,y=>arms.filter(o=>o[0]!==name).forEach(([to],i)=>nameplate(a,y+2.45-i*.46,b,1.75,.42,yaw,to)));
  if(main)continue;
  const [c,d]=at(13,half);
  if(free(c,d,.5)&&reserve(c,d,1.2))signpost(c,d,2.58,2.95,y=>sign(c,y+2.5,d,.94,.87,yaw,'yield'));
 }
}
