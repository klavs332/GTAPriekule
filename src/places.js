// Workshops and filling stations: where they stand and what is solid there. Plain data,
// town.js reads it to clear the lots. The workshops were placed with tools/vietas.mjs.
// Kings at Dižie uses the mapped shop, open canopy and two drives off the P114.
// `x`,`z` is the middle of the service zone, `r` its radius and `dir` the heading of a
// parked car. At Gatis' the zone is the rolling road inside the open bay.
// u points to the right, v ahead of the parked car. At Kings +v points towards town.
import {plans} from './lots.js';
export const kings={id:'degviela',name:'DUS “Kings”',short:'Kings',x:110.35,z:621.46,r:6.5,dir:-.8556,icon:'degviela',
 store:970019565,canopy:1254898426,drives:[970019564,970019566]};
// Outline of the paving, leaving a narrow grass verge between the entrances.
export const apron=[[-9.6,23],[-5,18],[0,16],[18.8,16],[18.8,-28.6],[1,-28.6],
 [-3,-29.4],[-6,-31],[-9.6,-35],[-9.6,-24],[-8.3,-23.6],[-7.45,-22.6],
 [-7.3,-21.5],[-7.3,9],[-7.6,10.4],[-8.3,11],[-9.6,11.4]];
export const HG='H.G.';
export const shops=[
 // The service circle faces the wide door of Dambja iela 4, 13.4 m out on the original forecourt.
 {id:'turbo',name:HG+' · Svilpe',short:HG,x:33.265,z:-21.483,r:4.7,dir:3.09373,icon:'turbo'},
 {id:'gatis',name:'Gatis Čipotājs',short:'Gatis Čipotājs',x:-305.7,z:-1005.9,r:5,dir:.8946,icon:'cips'},
 kings,
 // The car lots. Which boss opens which one and what stands there for sale is in lots.js.
 {id:'placis1',name:'Auto placis “Pie Kvantas”',short:'Pie Kvantas',x:166.45,z:-438.16,r:6.5,dir:-.2726,icon:'placis'},
 {id:'placis2',name:'Auto placis “Starp servisiem”',short:'Starp servisiem',x:200,z:25,r:6.5,dir:-2.3359,icon:'placis'},
 {id:'placis3',name:'Auto placis “Ziemeļu vārti”',short:'Ziemeļu vārti',x:-200,z:-1040,r:6.5,dir:-1.5547,icon:'placis'},
 // The paint shop is the north end of the garage row, see pulvera-yard.js. Its zone lies across the end of the lane along the row.
 {id:'krasotava',name:'Gata krāsotava “Pulveris”',short:'Pulveris',x:355.01,z:-8.95,r:6.5,dir:1.2469,icon:'krasotava',
  drives:[-2,1209153256]},
 // The hangar is the south end of the same row, its doors in line with the others.
 {id:'garazas',name:'Angārs “Pie Pulvera”',short:'Angārs',x:372.99,z:35.96,r:6.5,dir:1.2469,icon:'garazas',
  drives:[1209153256]},
 // Tyres, in the garage that stands in the yard of Baznīcas iela 18. Its own drive from the street passes the doors.
 {id:'riepas',name:'Riepu serviss “Ašās riepas”',short:'Ašās riepas',x:89.7,z:-345.25,r:6.5,dir:3.04603,icon:'riepas',
  instead:-64150060006002,drives:[1424860139,1424860148]}
];
// Where the council registers number plates: a circle on its car park beside Saules iela. Nothing is built there, so it is not one of the lots above.
export const desk={id:'dome',name:'Numurzīmes · Priekules dome',short:'Numurzīmes',x:91,z:-918.5,r:4.7,dir:.464,icon:'dome'};
export const isFuel=s=>s.id.startsWith('degviela'),isLot=s=>s.id.startsWith('placis'),isRow=s=>s.id==='garazas';
const sort=s=>isFuel(s)?'fuel':isLot(s)?'placis':isRow(s)?'row':['turbo','gatis','riepas'].includes(s.id)?s.id:'garage';
// Where the cars for sale stand on a lot, nose to the road: right, ahead. Six in a row and three at the side.
export const bays=[...Array.from({length:6},(_,i)=>[-9.85+i*2.8,8.4]),[-9.85,.9],[-7.05,.9],[-9.6,-6.6]];
/** The bays of this lot that have a car in them. */
export const baysOf=s=>bays.slice(0,plans.find(l=>l.id===s.id).cars.filter(c=>!c.after).length);
export const LOT=12;
// The fence of a lot that is still shut, in lot axes: half its width, the side to the road, the far side, half the gate. See lot-shut.js.
export const FENCE={side:11.6,front:-11,back:11.75,gate:2.4};
// The row of garages in lot axes: how many, the width of one, the doors and the back wall.
export const row={count:4,wide:3.6,door:2.5,back:11.6,middle:i=>(i-1.5)*3.6};
export const petrolPrice=1.72,fuelPrice=1.65; // euros for a litre, painted on the boards
// Lamps in lot axes: right, ahead, height above the ground.
const lamps={turbo:[[-4,11.8,3.2]],garage:[[-4,4.6,3.9],[4,4.6,3.9]],gatis:[[0,1,3.1],[6.6,-3.6,3.0],[9,-9.6,4.9]],riepas:[[-5.3,4.4,3.3],[-.75,4.4,3.3],[4.9,4.4,3.3],[7.1,-9.6,4.9]],row:[[-5.4,1.7,3.7],[5.4,1.7,3.7]],placis:[[-6,5.2,4.9],[-1,5.2,4.9],[9,-9.6,4.9]],fuel:[[1,-2,5],[1,2,5],[7,-2,5],[7,2,5],[10,-21.35,7.55],[10,-18.65,7.55]]};
/** From a lot's own axes to the map. */
export const spot=(s,u,v)=>{
 const f=Math.sin(s.dir),g=-Math.cos(s.dir);return [s.x-g*u+f*v,s.z+f*u+g*v];
};
// The drive-through can beside the corner of Pulveris, with room for a car between it and the bins at the gable, in both lot and map coordinates.
const canU=-9.2,canV=6.4,[canX,canZ]=spot(shops.find(s=>s.id==='krasotava'),canU,canV);
export const paintCan={u:canU,v:canV,x:canX,z:canZ};
/** From the map to the axes of the lot. */
export const local=(s,x,z)=>{
 const f=Math.sin(s.dir),g=-Math.cos(s.dir),a=x-s.x,b=z-s.z;return [-g*a+f*b,f*a+g*b];
};
const box=(u,v,U,V)=>[[u,v],[U,v],[U,V],[u,V],[u,v]];
// The two E46s at H.G., facing out onto the concrete. Same positions for parking and collisions.
export const dambjaCars=[{u:-4.15,v:8.5,color:'#090a0d',rim:0xe9ebee},{u:.15,v:8.1,color:'#b9bec5',rim:0x363330}];
// What stops a car, in lot axes. workshops.js puts its walls and posts on the same lines.
export const solids={
 turbo:dambjaCars.map(({u,v})=>box(u-.9,v-2.24,u+.9,v+2.24)),
 // The hall with the garages behind it, and what stands along the gable.
 garage:[box(-6.5,5.2,6.4,17.5),box(-7.65,9,-6.5,16.9)],
 gatis:[[[-3.5,-3.2],[-3.5,5.6],[3.5,5.6],[3.5,-3.2]],box(3.7,-3,9.5,5.6),box(7.6,-9.3,10.2,-9.1),box(-7.9,-3.4,-6.1,1.0)],
 // The garage, the bed under its window, the board, the winged tyre and the old tyres.
 riepas:[box(-7.75,5.2,7.75,11.8),box(2.7,4.4,7.6,5.2),box(5.8,-9.3,8.4,-9.1),box(-10.3,-9.2,-8.5,-8),box(8.3,6.6,9.9,8.1)],
 // The garages have walls between them, brick at both ends and the rest of the row's depth behind them.
 row:[box(-7.5,11.6,7.55,14.6),box(-7.5,2.5,-7.2,11.6),box(7.2,2.5,7.55,11.6),...Array.from({length:row.count+1},(_,i)=>[[(i-row.count/2)*3.6,row.door],[(i-row.count/2)*3.6,11.6]])],
 // The office and the board at the road. The cars are added below.
 placis:[box(5.6,5.6,10.6,10),box(7.6,-9.3,10.2,-9.1)],
 fuel:[box(2.04,-3.45,3.16,3.45),box(9.35,-3.16,9.77,-2.74),box(9.35,2.74,9.77,3.16),
       box(1.75,-28.25,4.25,-27.91),box(9.86,-20.14,10.14,-19.86),
       box(11.9,-12,14.4,-7.3),box(14.7,-26,18.3,-19.2),box(6.6,14.1,13.8,15.85),
       box(2.15,14.2,4.35,15.6),box(15.24,15.64,15.36,15.76),box(13.14,-25.16,13.26,-25.04)]
};
export const solidOf=s=>isLot(s)?[...solids.placis,...baysOf(s).map(([u,v])=>box(u-.92,v-2.35,u+.92,v+2.35))]:solids[sort(s)];
// The paving of a lot: left, near, right, far. Leave the rest of the Dambja yard to dambja-garage.js, including the cars to the left.
// At the paint shop it passes the gable to the lane behind the row and ends where the next garage begins. At the hangar it is the forecourt and the lane. Both end on the straight edge of the asphalt, `kerb` there.
const extent=s=>s.id==='turbo'?[-6,-LOT,LOT,LOT]:s.id==='krasotava'?[-14,-3.6,6.48,17.6]:isRow(s)?[-7.58,-6.35,7.62,14.72]:[-LOT,-LOT,LOT,LOT];
for(const s of shops){
 s.lot=(s===kings?apron:box(...extent(s)).slice(0,4)).map(([u,v])=>spot(s,u,v));
 s.walls=solidOf(s).map(p=>p.map(([u,v])=>spot(s,u,v)));
}
const garages=shops.find(isRow);
/** Where a point is at the row of garages: {i,u,v}, `i` the garage it is in or in front of. Null away from there. */
export function atRow(x,z){
 if((x-garages.x)**2+(z-garages.z)**2>320)return null;
 const [u,v]=local(garages,x,z),i=Math.floor(u/row.wide+row.count/2);
 return i>=0&&i<row.count?{i,u,v}:null;
}
/** The camera keeps out of the building and of the board, the eaves and the lamps over its doors. */
export const inRow=(x,z)=>{const p=atRow(x,z);return !!p&&p.v>row.door-.9&&p.v<row.back+3.3};
/** Is this inside the hall of the paint shop? The camera must not go in there: it would see nothing but the dark. */
export const inHall=(x,z)=>shops.some(s=>{if(sort(s)!=='garage'||Math.abs(x-s.x)>20||Math.abs(z-s.z)>20)return false;const [u,v]=local(s,x,z);return Math.abs(u)<6.8&&v>4.9&&v<17.8});
/** World places of the lamps, for whoever lights the night: x, z and height above ground. */
export const lampsOf=s=>lamps[sort(s)].map(([u,v,y])=>{const [x,z]=spot(s,u,v);return {x,z,y}});
/** The lot that covers this point, widened by `pad` metres. */
export const lotAt=(x,z,pad=0)=>shops.find(s=>{
 if((x-s.x)**2+(z-s.z)**2>(40+pad)**2)return false;
 const [u,v]=local(s,x,z);
 if(s!==kings){const [a,b,c,d]=extent(s);return u>a-pad&&u<c+pad&&v>b-pad&&v<d+pad}
 let inside=false;
 for(let i=0;i<apron.length;i++){
  const [a,b]=apron.at(i-1),[c,d]=apron[i];
  if((b>v)!==(d>v)&&u<a+(v-b)*(c-a)/(d-b))inside=!inside;
  if(pad){
   const dx=c-a,dz=d-b,t=Math.max(0,Math.min(1,((u-a)*dx+(v-b)*dz)/(dx*dx+dz*dz)));
   if((a+t*dx-u)**2+(b+t*dz-v)**2<pad*pad)return true;
  }
 }
 return inside;
});
/** The shop whose service zone contains the point, or undefined. */
export const nearShop=(x,z)=>[...shops,desk].find(s=>(x-s.x)**2+(z-s.z)**2<s.r*s.r);
