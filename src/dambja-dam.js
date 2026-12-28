// Dambja iela over the old mill dam. In Priekule only a path 2 m wide leads across, here it is a street for cars, so
// that both ends of Dambja iela are one road. The concrete wall towards the pond and the sluice stand as in the street
// views of May 2024. Their sizes are estimated from those pictures.
export const WIDE=5,PAVED=170649656,SLUICE=1307110027,DAM=912168637;
/** The middle of the road over the sluice. */
export const sluice=[[-103.35,-155.81],[-97.06,-149.25]];
const LONG=Math.hypot(sluice[1][0]-sluice[0][0],sluice[1][1]-sluice[0][1]),ax=(sluice[1][0]-sluice[0][0])/LONG,az=(sluice[1][1]-sluice[0][1])/LONG;
/** Metres along the deck from its west end, and metres out from its middle: + is the side of the pond, - the side below the dam. */
export const onSluice=(s,o)=>[sluice[0][0]+ax*s+az*o,sluice[0][1]+az*s-ax*o];
export const alongSluice=(x,z)=>{const u=x-sluice[0][0],v=z-sluice[0][1];return [u*ax+v*az,u*az-v*ax]};
export const DECK=LONG,EDGE=WIDE/2+.45; // the middle of the parapets
/** Metres of the walled channel outside the sluice, and half the width of its opening. */
export const CHANNEL=3.4,OPEN=1.5;

/** Makes the three pieces of the map one street. Before widenRoads(). */
export function joinDambja(town){
 for(const r of town.roads){
  if(![PAVED,SLUICE,DAM].includes(r.i))continue;
  r.k='living_street';r.w=r.wide=WIDE;r.bridge=false;
  if(r.i===SLUICE)r.sluice=true;
 }
}
const beside=(p,out)=>p.map(([x,z],i)=>{
 const [a,b]=p[Math.max(0,i-1)],[u,v]=p[Math.min(p.length-1,i+1)],l=Math.hypot(u-a,v-b);return [x+(v-b)/l*out,z-(u-a)/l*out];
});
const OUT=WIDE/2+1.05;
/** The wall towards the pond, west and east of the sluice, and the parapets of the sluice itself. */
export const walls=[
 [[-125.6,-208.6],[-130.4,-207.2],[-133.4,-203.9],...beside([[-138.77,-203.2],[-129.25,-190.3],[-114.14,-170.26],[-105.4,-158.55]],OUT).slice(1),onSluice(-.6,OUT),onSluice(-.6,EDGE)],
 [onSluice(DECK+.6,EDGE),onSluice(DECK+.6,OUT),...beside([[-97.06,-149.25],[-92.37,-144.97],[-88.09,-141.78],[-83.5,-139.09],[-77.61,-136.4],[-69.69,-133.56],[-45.95,-128.19]],OUT).slice(1)]
];
export const parapet=[onSluice(-.6,EDGE),onSluice(DECK+.6,EDGE)];
/** Below the dam: two short pieces of wall with a steel railing between them. */
export const stubs=[[onSluice(-.4,-EDGE),onSluice(2.1,-EDGE)],[onSluice(DECK-2.1,-EDGE),onSluice(DECK+1.4,-EDGE)]];
export const railing=[stubs[0][1],stubs[1][0]];
/** What stops a car. */
export const barriers=[...walls,parapet,[stubs[0][0],stubs[1][1]]];

const near=(x,z,[a,b],[c,d])=>{const u=c-a,v=d-b,t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v)));return Math.hypot(a+u*t-x,b+v*t-z)};
/** Does something of radius `r` stand on the road over the dam or in its wall? */
export function onDam(x,z,r=0){
 if(x<-142||x>12||z<-214||z>-100)return false;
 const line=[[-138.77,-203.2],[-129.25,-190.3],[-114.14,-170.26],...sluice,[-92.37,-144.97],[-88.09,-141.78],[-83.5,-139.09],[-77.61,-136.4],[-69.69,-133.56],[-45.95,-128.19],[-39.98,-126.99],[-33.49,-124.76],[-24.6,-119.84],[-13.18,-112.52],[-6.69,-108.41],[-4.45,-107.66],[-.2,-107.74],[8.02,-108.93]];
 return line.some((p,i)=>i&&near(x,z,line[i-1],p)<WIDE/2+.35+r)||barriers.some(p=>p.some((q,i)=>i&&near(x,z,p[i-1],q)<.4+r));
}
