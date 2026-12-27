import village from '../data/bunka.json';
import houses from '../data/bunka_houses.json';
import trees from '../data/bunka_trees.json';

export const bunkaStart={name:'Bunkas dome pie kultūras nama',x:-4806.49,z:-5926.32,start:[-4777.41,-5975],dir:-2.74};

// The two surveyed ends of V1206. Interpolate the eastings and both tangents
// across the 400 m gap, retaining exact graph vertices at both joins.
export function addBunka(town){
 const approach=199784808,south=town.roads.find(r=>r.i===approach).p,north=village.roads.find(r=>r.i===approach).p;
 const a=south.at(-1),b=north[0],dz=b[1]-a[1];
 const slope=(p,q)=>(q[0]-p[0])/(q[1]-p[1]),m=slope(south.at(-2),a),n=slope(b,north[1]);
 const p=[a];
 for(let i=1;i<40;i++){
  const t=i/40,u=1-t;
  p.push([a[0]+(b[0]-a[0])*t*t*(3-2*t)+dz*t*u*(u*m-t*n),a[1]+dz*t]);
 }
 p.push(b);
 town.roads.push({i:-1206,k:'secondary',name:'Priekule — Bunka',ref:'V1206',p,w:7,outside:true,dirt:false,one:false,circle:false,bridge:false});
 for(const key of ['roads','zones','streams'])town[key].push(...village[key]);
 for(const b of houses){
  b.original=b.p;
  town.buildings.push(b);
 }
 // Leave a clear view of the entrance across the lawn from the parking bays.
 town.trees.push(...trees.filter(([x,z])=>!(x>-4807&&x<-4782&&z>-5962&&z<-5941)));
 // A short row of trees on the inside of the approach.
 for(let i=6;i<36;i+=2){
  const [x,z]=p[i];
  town.trees.push([x-15-3*Math.cos(i),z,13+4*Math.sin(i)]);
 }
}

// Compass bearings in the local metre grid. The face looks back towards traffic.
export function bunkaSigns({signpost,box,free,reserve,print}){
 const face=[[-1,1],[1,1],[1,-1],[-1,-1]];
 function board(x,z,dir,text){
  const c=Math.cos(dir),s=Math.sin(dir);
  for(const d of [0,5,-5,10,-10]){
   const u=x+7*c+d*s,v=z+7*s-d*c;
   if(!free(u,v,1.6)||!reserve(u,v,3))continue;
   signpost(u,v,2.24,2.66,y=>{
    box(u,y+2.25,v,3.3,.81,.075,0x939ca0,-dir);
    print(u,y+2.25,v,3.27,.79,-dir,text,1,.04,face);
   });
   break;
  }
 }
 board(-3245.78,-3962.74,-.64,'Bunka   2,3');
 board(-4158.97,-5897.78,-1.504,'BUNKA');
 board(-4158.97,-5897.78,1.638,'↑   Priekule');
 board(-4747,-5981.75,-1.376,'←  Dome');
 board(-4863.39,-6004.68,1.766,'Dome  →');
}
