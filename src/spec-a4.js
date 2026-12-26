import {tt} from './spec-tt.js';
import {passat} from './spec-passat.js';

// A4 Avant B6 1.8 T quattro (BEX), six-speed manual. The shape between rated torque
// and power, drivetrain losses, drag area, weight distribution and chassis are estimates.
export const a4={
 ...tt,id:'a4',
 engine:{
  ...passat.engine,layout:'I4',
  // 240 Nm from 1950 to 5400 rpm, 140 kW at 5700 rpm.
  torque:[[600,86],[1000,128],[1300,156.5],[1400,166],[1700,205],[1950,240],[5400,240],[5700,234.5],[6100,211],[6500,180],[6800,148],[7000,90]],
  boost:[[1000,.06],[1500,.37],[1950,.82],[5300,.85],[5700,.78],[6800,.57]],
  spool:[[1000,.89],[1500,.53],[1900,.31],[3000,.14],[5000,.10]],breathe:.56,
  inertia:.16,clutch:365,pullAway:240,launch:[2300,3300]
 },
 gearbox:{...tt.gearbox,ratios:[3.667,2.053,1.37,1.032,.80,.658],reverse:3.333,final:4.111,efficiency:.90,kick:4300},
 mass:{kg:1540,length:2.65,a:1.10,b:1.55,height:.52,track:1.523,yaw:2580},
 wheel:{radius:.317,inertia:1.17}, // 235/45 R17
 tyre:{...tt.tyre,grip:1.11,front:.149,rear:.13},
 steering:{...tt.steering,quick:9.1,steady:.38},
 brakes:{force:19500,front:.68,hand:5800},
 suspension:{roll:.0068,pitch:.0046,hz:1.72,damp:.41,delay:.077,frontRoll:.55},
 aero:{area:.66,roll:.0118,soil:.055},
 sound:{
  ...passat.sound,level:.79,rasp:.32,dark:4050,release:.20,
  turbo:{...tt.sound.turbo,full:.85,level:.18},valve:{...tt.sound.valve,level:.24},
  straight:{...passat.sound.straight,turbo:{level:.26},valve:{level:.38}}
 }
};
