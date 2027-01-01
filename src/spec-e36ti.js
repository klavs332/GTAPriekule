import {e36} from './spec-e36.js';
import {getz} from './spec-getz.js';
import {kitBoost,kitSound} from './sound-turbina.js';

// 1994–95 318ti Compact. Same M42B18 as the 318is. The torque between the
// published peaks, driveline losses, suspension, grip and drag are estimates.
export const e36ti={
 ...e36,id:'e36ti',
 engine:{
  ...e36.engine,cylinders:4,layout:'R4',displacement:1.796,idle:800,
  limiter:{cut:6500,off:.042,on:.032,hold:.085},
  torque:[[600,74],[1000,108],[1300,120.6],[1500,129],[2000,143],[2700,153],[3500,162],[4000,169],[4500,175],[5000,173],[5500,170],[6000,164],[6300,155],[6500,142],[6800,68]],
  friction:[14,9],inertia:.14,governor:88,clutch:280,pullAway:157,launch:[2200,3450]
 },
 gearbox:{...e36.gearbox,ratios:[4.23,2.52,1.66,1.22,1],reverse:4.04,final:3.45,time:.23,bite:.08,open:.46},
 mass:{kg:1255,length:2.70,a:1.29,b:1.41,height:.51,track:1.418,yaw:1830},
 wheel:{radius:.316,inertia:.95},
 tyre:{...e36.tyre,grip:.99,balance:[.98,1.02]},
 // A gentler self-aligning force keeps a delayed USB wheel from oscillating at 200 km/h.
 steering:{...e36.steering,feedbackPeak:.17},
 brakes:{force:16200,front:.66,hand:5450},
 suspension:{roll:.0083,pitch:.0053,hz:1.58,damp:.39,delay:.085,frontRoll:.55},
 aero:{area:.69,roll:.012,soil:.054},
 turbina:kitBoost(6500),
 // Naturally aspirated four, one exhaust outlet and a sharper induction note above 4000 rpm.
 sound:{...getz.sound,level:.58,exhaust:.65,even:.09,dark:3800,rasp:.43,intake:.18,
  pulse:{fall:[47,50],rise:[10,8],pump:.28},
  pipe:{...getz.sound.pipe,length:3.24,dull:1470,open:.48},
  formants:[[88,1.3,1.2],[165,1.45,1.4],[350,1.8,1.5],[760,2,.86],[1760,2.4,.53]],
  konuss:e36.sound.konuss,turbina:kitSound({turbo:.25,valve:.52}),
  straight:{...getz.sound.straight,level:.60,even:.07,rasp:.59}
 }
};
