// The dashboard of the E90 made ready for src/e90-options.js: openings for the screen and the vents, and without the parts drawn there.
//   node tools/e90_cabin.mjs
// Run it once after car_model.mjs and car_ao.mjs have made e90.bin anew, and then tools/e91pfl.mjs, which takes the same driver's place.
import {readCar} from './car_file.mjs';
import {shade,workbench} from './car_cut.mjs';
const car=readCar('e90'),{take,write}=workbench();
if(car.head.cabin==='full')throw Error('e90.bin is ready already');
// The recess for the screen in the dashboard, see fullScreen in src/e90-options.js.
const RECESS=[[[-1,0,0,.165],[0,1,0,-.887],[0,0,1,.60],[0,0,-1,-.43]]];
// The openings for the vents in the silver trim, a little under the edges of the inserts. The trim also stands clear of the dashboard behind it.
const VENTS=[[[-1,0,0,.1630]],[[1,0,0,-.566],[-1,0,0,.690]]].map(q=>[...q,[0,1,0,-.8150],[0,-1,0,.8562]]),proud=([x,y,z])=>[x,y,z+.0025];
// src/e90-options.js draws the vents and the knob of the gear lever itself.
const drawn=(p,o)=>p.group==='dash'&&(p.role==='inlay'&&o.hi[0]-o.lo[0]<.4||p.role!=='door'&&o.lo[1]>.57&&o.hi[1]<.70&&o.lo[0]>-.02&&o.hi[0]<.04);
// The lower dashboard and the gear lever are cut from the same material as the seats, but are never coloured with them.
const panel=o=>o.hi[2]<-.3||o.lo[2]<-.1&&o.hi[2]<.1&&o.hi[0]-o.lo[0]<.3;
// The door linings and the roof end raggedly behind the rear seats. src/e90-options.js goes on from here.
const END={door:[[0,0,-1,1.00]],lining:[[0,0,-1,1.10]]};
take(car,shade('e90'),(p,o)=>!drawn(p,o),{rename:(p,o)=>p.group==='dash'&&p.role==='leather'&&panel(o)?'dash':p.role,
 outside:p=>p.group!=='dash'?null:p.role==='dash'?RECESS:p.role==='inlay'?VENTS:p.role==='leather'?[[[1,0,0,-.655],[0,0,1,-.90]]]:null,shape:p=>p.group==='dash'&&p.role==='inlay'?proud:null,inside:p=>p.group==='dash'&&END[p.role]||null});
write('e90',{...car.head,cabin:'full'});
