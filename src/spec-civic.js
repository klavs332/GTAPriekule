import {tt} from './spec-tt.js';
import {t18} from './sound-18t.js';
// European EG6 VTi, B16A2. Estimated intermediate torque, losses, grip, cam change and turbo kit.
const inlet={level:.072,light:.035,top:7800,rise:.85,gulp:[48,14],modes:[[274,2,1],[522,2,1.3],[762,2.4,1.4],[1260,2.7,.74]],hiss:[3060,.58]};
export const civic={
 id:'civic',drive:'front',
 engine:{...tt.engine,displacement:1.595,idle:830,limiter:{cut:8200,off:.044,on:.039,hold:.11},
  torque:[[600,68],[1000,90],[1300,100],[1800,115],[3000,129],[4400,136],[5400,129],[5550,142],[6500,150],[7000,147],[7600,147.85],[7900,139],[8200,129],[8600,82]],
  boost:[[800,0],[8200,0]],breathe:1,inertia:.125,friction:[13,8],clutch:240,pullAway:225,launch:[3350,4800]},
 gearbox:{...tt.gearbox,ratios:[3.23,2.105,1.458,1.107,.848],final:4.4,reverse:3,time:.16,early:3100,kick:6100,lug:1550},
 mass:{kg:1080,length:2.57,a:1.03,b:1.54,height:.475,track:1.475,yaw:1590},
 wheel:{radius:.289,inertia:.96},tyre:{...tt.tyre,grip:1.105,slide:.94},steering:{...tt.steering,torqueSteer:.016},
 driver:{ease:.78,spin:1.5,slide:3},brakes:{force:15100,front:.68,hand:3200},
 suspension:{...tt.suspension,hz:1.85},aero:{area:.724,roll:.012,soil:.053},
 // Without a turbo from the factory, so these are heard only with the kit: loud enough for the thin exhaust of a small four.
 sound:{...t18,turbo:{...t18.turbo,level:.36},vtec:5500,idleFuel:.33,level:.48,even:.045,rasp:.24,cone:inlet,konuss:{...t18.konuss,cone:{...inlet,level:.235}},
  uneven:{force:[1,.96,.985,.94],time:[0,.003,-.002,.004],cycle:.04},
  pipe:{...t18.pipe,length:2.45,turbo:3550,dull:5350},formants:[[93,1.5,.85],[246,1.5,.52],[523,2,.61],[812,2.3,.77],[1380,2,1.04]],
  straight:{...t18.straight,turbo:{level:.55},level:.79,even:.06,rasp:.39,uneven:{force:[1,.72,.95,.79],time:[0,.006,-.003,.005],cycle:.045},
   pipe:{...t18.straight.pipe,length:3.26,turbo:3910,dull:5750},formants:[[123,2.4,1.55],[226,1.8,.57],[530,2,.74],[810,2.1,1],[1450,2,1.2]]}}
};
