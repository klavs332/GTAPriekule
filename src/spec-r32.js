import {golf} from './spec-golf.js';
import {e36} from './spec-e36.js';
import {kitBoost,kitSound} from './sound-turbina.js';

// The Golf 4 with the engine of the R32: the 3.2-litre VR6, petrol and without a turbo, 241 PS at 6250 and 320 Nm from 2800 to
// 3200 rpm, with its six-speed box. Power, torque and weight follow the published data of the R32 (1477 kg), the gears those of its 02M box in the workshop manual. The rest of the curve and
// friction are estimates. SI units.
// It has the 4Motion from the factory, as the real one: `coupling` is the Haldex a Bora gets in the workshop, and the weight, the
// gearbox losses and the calmer steering have the second axle in them, see fourWheels() in tuning.js. The body and the steering are
// those of the diesel in spec-golf.js, which the other Volkswagens still have.
const H=golf.haldex;
export const r32={
 ...golf,id:'golf',
 engine:{
  cylinders:6,layout:'VR6',fuel:'petrol',displacement:3.189,idle:780,
  limiter:{cut:6700,off:.036,on:.030,hold:.075},
  torque:[[600,150],[1000,212],[1300,239],[1500,256],[2000,287],[2500,312],[2800,320],[3200,320],[4000,313],[4800,304],[5500,291],[6250,270.8],[6600,240],[6800,170],[7000,80]],
  boost:[[0,0]],spool:[[1000,.2],[2000,.2]],breathe:1,coast:1.4,
  friction:[23,13],inertia:.18,governor:105,clutch:470,pullAway:300,launch:[2000,3200]
 },
 // Two final drives in the real box, 4.235 and 3.273: the fifth, the sixth and reverse are recalculated for the first one.
 gearbox:{ratios:[3.357,2.087,1.469,1.098,.856,.716],reverse:3.01,final:4.235,efficiency:H.efficiency,
  time:.20,bite:.07,early:2400,lug:1250,kick:4600,open:.40},
 coupling:H,
 mass:{...golf.mass,kg:1370+H.kg,a:1.0+H.back,b:1.511-H.back,yaw:1980+H.yaw},
 // The 334 mm discs of the R32 for its weight, estimated.
 brakes:{...golf.brakes,force:17500},
 steering:{...golf.steering,torqueSteer:golf.steering.torqueSteer*H.torqueSteer},
 turbina:kitBoost(6700),
 // Fitted order by order to a recording of a real R32 at full throttle, 2800 to 6400 rpm. One head over two rows of cylinders:
 // the runners are long and short by turns, so every other beat is weaker and the engine growls half a turn below its note
 // (order 1.5, 10 dB under order 3 from 4000 rpm on, and 3.5 and 4.5 beside it). Up to 3500 rpm the sixth order is as loud as
 // the note itself, above 4500 it draws back and the bare third is left: hollow and smooth, not the howl of a BMW straight six.
 sound:{
  ...e36.sound,
  level:.93,exhaust:.72,even:.12,idleFuel:.17,dark:3910,body:.286,drive:[1.4,.879],rasp:.55,air:400,intake:.15,release:.28,wind:.5,
  pulse:{fall:[53.9,60],rise:[5.2,2.13],pump:.22},
  uneven:{force:[1,.793,.936,.772,.973,.89],time:[0,-.0659,-.00995,.00347,.0326,.0199],cycle:.04},
  pipe:{length:4.37,speed:565,closed:.591,open:.124,dull:2760,turbo:5510,lowcut:231,steepen:1.4},
  formants:[[149,3.46,2.95],[172,1.02,.242],[356,2.86,2.72],[1420,1.94,1.65],[2870,1.05,.294]],
  turbina:kitSound({turbo:.25,valve:.58}),
  // Without the silencers: the same growl, deeper, wider open and harder edged.
  straight:{
   level:.74,exhaust:1.12,even:.06,idleFuel:.26,dark:5600,body:.36,drive:[1.5,1.1],rasp:.6,release:.48,
   pulse:{fall:[48,50],rise:[5.2,2.13],pump:.3},
   uneven:{force:[1,.74,.94,.72,.98,.85],cycle:.05},
   pipe:{length:4.37,speed:565,closed:.55,open:.2,dull:3200,turbo:5510,lowcut:150,steepen:1.5},
   formants:[[84,1.3,1.1],[149,2.6,3.3],[356,2.6,2.9],[1420,1.8,1.8],[2870,1.05,.4]],
   turbo:{level:0},valve:{level:0}
  }
 }
};
