import {shops,spot,local} from './places.js';

// Vaiņodes iela 15A. Metres along the row and across it, parallel to the paint shop's axes.
// Keep the north approach to both workshops. The south end follows the mapped shed.
const shop=shops.find(s=>s.id==='krasotava');
/** Where the zone of the paint shop is in these axes. The shop is the north end of the row, `hall` metres long. */
export const zone=[9.3,-17.9],hall=13;
export const atPulveris=(u,v)=>spot(shop,u-zone[0],v-zone[1]);
/** From the map to these axes. */
export const alongRow=(x,z)=>{const [u,v]=local(shop,x,z);return [u+zone[0],v+zone[1]]};
const outline=p=>p.map(([u,v])=>atPulveris(u,v));
export const blockId=653823009,first=15.8,pitch=3.8,count=9,last=first+pitch*count;
/** The hangar with the player's cars is the south end of the row: where it begins and ends. */
export const hangar={from:last,to:last+4*pitch};
export const front=-12.65,rear=-.45,bayEnd=-6.55,jamb=.24;
export function fitGarages(b){
 const a=first+jamb,c=first+pitch-jamb;
 b.p=outline([[first,front],[a,front],[a,bayEnd],[c,bayEnd],[c,front],[last,front],[last,rear],[first,rear]]);
 [b.x,b.z]=atPulveris((first+last)/2,(front+rear)/2);
 b.n=1;b.l=last-first;b.w=rear-front;b.a=shop.dir;b.survey={role:'garage'};
}
/** The straight edge of the asphalt in front of the whole row. The lots of the paint shop and the hangar end on it too, see places.js. */
export const kerb=-21.5;
// The container stands across at the end of the gravel yard, with two cars beside it. The three seeds choose existing parked car models.
export const container={u:36.6,v:-28.4,w:10.8,d:2.44};
export const parkedHere=[[26.6,-25.4,40],[30,-25.4,200],[52,8.35,46]].map(([u,v,seed])=>{
 const [x,z]=atPulveris(u,v);
 return {u,v,seed,x,z,c:Math.cos(shop.dir),s:Math.sin(shop.dir),used:true};
});
const footprint=(u,v,w,d)=>outline([[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2],[u-w/2,v-d/2]]);
export const yardWalls=[footprint(container.u,container.v,container.d,container.w),
 ...parkedHere.map(({u,v})=>footprint(u,v,1.76,4.2)),footprint(54.6,7.8,2.4,1.5),footprint(60.2,7.9,1.8,.7)];
/** One sheet of asphalt from the paint shop to the road beside the hangar. */
export const asphalt=outline([[-4.7,kerb],[66,kerb],[69,-15.9],[66,-13.9],[-4.7,-13.9]]);
// Gravel: the verge along the doors and the yard in front of the asphalt.
export const drives=[
 outline([[-4.7,-11],[15.5,-11.8],[16,-12.9],[21,-13.6],[38,-13.2],[47,-13.6],[60,-13.15],[66,-13.6],[69,-11],[70,-16],[66,kerb+.1],[32.6,kerb+.1],[32.6,-29.5],[-4.7,-29.5]]),
 // Round the gable of the paint shop to the doors at the back.
 outline([[-4.7,-4],[2.7,-4],[2.7,.1],[17,.1],[24,.8],[32,1.1],[41,.5],[57,.35],[65,0],[68,-2],[67,-12],[70,-13],[76,-1],[72,4],[63,6.6],[56,5.1],[44,5.7],[31,6.3],[18,5.8],[7,5.9],[0,4.8],[-3.6,2.2],[-4.7,-1]]),
];
export const floor=outline([[first+jamb,front-1.6],[first+pitch-jamb,front-1.6],[first+pitch-jamb,bayEnd],[first+jamb,bayEnd]]);

// Worn verges and overlapping wheel tracks. Keep the paved centre of the access road.
export function paintTracks(c,path,stroke,high){
 const mark=(points,color,width)=>{path(outline(points));stroke(color,width)};
 c.save();c.lineCap='round';
 for(const side of [-.77,.77]){
  const trail=[[10,-15.65],[21,-16.2],[34,-16.36],[42,-16.8],[54,-16.17],[64,-16.71],[69,-15.25],[71,-12]];
  for(const shift of [0,.28,-.38]){
   const line=trail.map(([u,v],i)=>[u,v+side+shift*Math.sin(i+side)]);
   mark(line,'#4e392720',.51);mark(line,'#503c2f25',.21);
  }
  for(const y of [0,.38]){
   c.beginPath();c.moveTo(...atPulveris(32,3.2+side+y));
   c.bezierCurveTo(...atPulveris(56,1.8+side),...atPulveris(72+side,8+y),...atPulveris(72+side,-4));
   stroke('#60432740',.22);
  }
 }
 if(high){
  for(let i=0;i<92;i++){
   const u=13+i*.57,v=i%3===0?-13.65+.35*Math.sin(3*i):i%3===1?-17.94+Math.cos(5*i):3+1.6*Math.sin(i);
   const length=.32+.21*Math.cos(i*4.4);
   c.beginPath();c.ellipse(...atPulveris(u,v),length*1.6,length*.47,shop.dir+.3*Math.sin(i),0,Math.PI*2);
   c.fillStyle=i%4?'#5e422c41':'#dfc8b558';c.fill();
  }
  for(let i=1;i<count;i++){
   const u=first+(i+.5)*pitch;
   for(const side of [-1,1])mark([[u+side*.76,-13.1],[u+side*.73,-14.3],[u+side*.85+.45,-15]],'#51443533',.24);
  }
 }
 c.restore();
}
