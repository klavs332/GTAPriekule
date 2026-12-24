// Workshops and filling stations: where they stand and what is solid there. Plain data,
// town.js reads it to clear the lots. The names are invented, the places were picked by
// the user on the map of tools/vietas.mjs. src/workshops.js draws them.
// `x`,`z` is the middle of the service zone, `r` its radius and `dir` the heading of a
// parked car. At Gatis' the zone is the rolling road inside the open bay.
// Every lot is 24 x 24 m around the zone. In its own axes u points to the right and v
// ahead of the parked car. The workshops have the road at v=-12, the stations at u=-12.
// The drive to the injector workshop comes in from its left.
export const shops=[
 {id:'turbo',name:'Turbo darbnīca “Svilpe”',short:'Svilpe',x:377.1,z:.7,r:6.5,dir:1.2469,icon:'turbo'},
 {id:'sprauslas',name:'Sprauslu serviss “Smidzinātājs”',short:'Smidzinātājs',x:38,z:18.4,r:6.5,dir:0,icon:'sprausla'},
 {id:'gatis',name:'Gatis Čipotājs',short:'Gatis Čipotājs',x:-305.7,z:-1005.9,r:5,dir:.8946,icon:'cips'},
 {id:'degviela',name:'DUS “Pilna Bāka”',short:'Pilna Bāka',x:135.6,z:618.4,r:6.5,dir:-.9045,icon:'degviela'}
];
export const isFuel=s=>s.id.startsWith('degviela');
export const LOT=12;
export const petrolPrice=1.72,fuelPrice=1.65; // euros for a litre, painted on the boards
// Lamps in lot axes: right, ahead, height above the ground.
const lamps={garage:[[-4,4.6,3.9],[4,4.6,3.9],[9,-9.6,4.9]],gatis:[[0,1,3.1],[6.6,-3.6,3.0],[9,-9.6,4.9]],fuel:[[0,-1.8,4.3],[0,1.8,4.3],[5.2,0,4.3],[7.6,0,2.9]]};
/** From a lot's own axes to the map. */
export const spot=(s,u,v)=>{
 const f=Math.sin(s.dir),g=-Math.cos(s.dir);return [s.x-g*u+f*v,s.z+f*u+g*v];
};
/** From the map to the axes of the lot. */
export const local=(s,x,z)=>{
 const f=Math.sin(s.dir),g=-Math.cos(s.dir),a=x-s.x,b=z-s.z;return [-g*a+f*b,f*a+g*b];
};
const box=(u,v,U,V)=>[[u,v],[U,v],[U,V],[u,V],[u,v]];
// What stops a car, in lot axes. workshops.js puts its walls and posts on the same lines.
export const solids={
 garage:[box(-6.5,5.2,6.5,11),box(7.6,-9.3,10.2,-9.1),box(-8.8,6.6,-7.4,8)],
 gatis:[[[-3.5,-3.2],[-3.5,5.6],[3.5,5.6],[3.5,-3.2]],box(3.7,-3,9.5,5.6),box(7.6,-9.3,10.2,-9.1),box(-7.9,-3.4,-6.1,1.0)],
 fuel:[box(2.1,-2.9,3.1,2.9),box(8.2,-4,11.4,4),box(-9.4,8.1,-7.0,8.3)]
};
export const solidOf=s=>solids[isFuel(s)?'fuel':s.id==='gatis'?'gatis':'garage'];
for(const s of shops){
 s.lot=box(-LOT,-LOT,LOT,LOT).slice(0,4).map(([u,v])=>spot(s,u,v));
 s.walls=solidOf(s).map(p=>p.map(([u,v])=>spot(s,u,v)));
}
/** World places of the lamps, for whoever lights the night: x, z and height above ground. */
export const lampsOf=s=>lamps[isFuel(s)?'fuel':s.id==='gatis'?'gatis':'garage'].map(([u,v,y])=>{const [x,z]=spot(s,u,v);return {x,z,y}});
/** The lot that covers this point, widened by `pad` metres. */
export const lotAt=(x,z,pad=0)=>shops.find(s=>{
 if(Math.abs(x-s.x)+Math.abs(z-s.z)>40+pad*2)return false;
 const [u,v]=local(s,x,z);return Math.abs(u)<LOT+pad&&Math.abs(v)<LOT+pad;
});
/** The shop whose service zone contains the point, or undefined. */
export const nearShop=(x,z)=>shops.find(s=>(x-s.x)**2+(z-s.z)**2<s.r*s.r);
