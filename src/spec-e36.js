import {bmw} from './spec-bmw.js';
import {audi80} from './spec-audi80.js';
import {s4} from './spec-s4.js';
import {kitBoost,kitSound} from './sound-turbina.js';

// BMW 328i E36 from the factory: the M52B28, a 2.8-litre straight six without a turbo, 193 PS at 5300 and 280 Nm at 3950 rpm,
// five-speed manual, rear-wheel drive. Power, torque, ratios, weight and size follow the published data; grip, springs,
// brakes and the shape of the curve between those points are estimates. SI units.
export const e36={
 ...bmw,id:'e36',
 engine:{
  cylinders:6,layout:'R6',fuel:'petrol',displacement:2.793,idle:750,
  limiter:{cut:6500,off:.036,on:.030,hold:.075},
  torque:[[600,140],[1000,196],[1300,215.2],[1500,228],[2000,244],[2500,257],[3000,268],[3500,276],[3950,280],[4500,274],[5000,263],[5300,256],[5800,232],[6200,208],[6500,186],[6800,80]],
  boost:[[0,0]],spool:[[1000,.2],[2000,.2]],breathe:1,coast:1.4,
  friction:[21,13],inertia:.19,governor:105,clutch:430,pullAway:280,launch:[1900,3000]
 },
 gearbox:{ratios:[4.21,2.49,1.66,1.24,1],reverse:3.85,final:2.93,efficiency:.92,
  time:.19,bite:.06,early:2200,lug:1200,kick:4600,open:.20},
 // With the driver.
 mass:{kg:1445,length:2.7,a:1.33,b:1.37,height:.50,track:1.415,yaw:2320},
 wheel:{radius:.316,inertia:1.15},
 // 225/45 R17 on all four.
 tyre:{...bmw.tyre,grip:1.05,balance:[.97,1.05]},
 steering:{...bmw.steering,quick:8.8},
 brakes:{force:20400,front:.65,hand:6300},
 suspension:{roll:.0060,pitch:.0040,hz:1.72,damp:.44,delay:.074,frontRoll:.57},
 // Cd 0.32 on 1.99 square metres: 0.30 from the factory, a little more with the wide tyres.
 aero:{area:.64,roll:.0118,soil:.054},
 turbina:kitBoost(6500),
 // Fitted to recordings of BMW straight sixes, order by order, see docs/skana.md. Six even beats, two turns: the third order
 // is the note, the sixth sings along with it at half throttle and draws back above 4000. Without turbos in the pipe nothing
 // whistles and little limps, so it is smoother than the M4 and climbs to a bright metallic howl.
 sound:{
  ...s4.sound,
  level:.62,exhaust:.68,even:.12,idleFuel:.15,dark:4550,body:.264,drive:[1.4,1.2],rasp:.55,air:430,intake:.15,release:.28,wind:.5,
  pulse:{fall:[40,30.1],rise:[5.2,4.95],pump:.22},
  uneven:{force:[1,.683,.96,.874,.98,1],time:[0,.0229,-.003,.04,-.004,.0175],cycle:.05},
  pipe:{length:3.49,speed:565,closed:.151,open:.378,dull:2420,turbo:3960,lowcut:178,steepen:1},
  formants:[[64.4,1.04,1.48],[97.4,1.08,.935],[264,.9,2.22],[646,.9,.672],[2680,1.06,.938],[4900,.9,1.23]],
  turbo:{...s4.sound.turbo,level:0,air:0},valve:{...s4.sound.valve,level:0},
  // Six throttled breaths over one long plenum: a deep roar that turns into a howl.
  konuss:{cone:{...audi80.sound.konuss.cone,level:.42,modes:[[165,1.7,1],[335,2.4,1.3],[690,2.8,.9],[1400,3,.35]],hiss:[2100,.45]},louder:{turbo:1.2,valve:1.25,release:1.5}},
  turbina:kitSound({turbo:.25,valve:.60}),
  straight:{
   ...s4.sound.straight,
   level:.826,exhaust:1.07,even:.06,idleFuel:.3,dark:4280,body:.357,drive:[1.29,1.2],rasp:.272,release:.48,
   pulse:{fall:[36.1,19.3],rise:[5.2,4.11],pump:.373},
   uneven:{force:[1,.744,.96,.609,.98,1],time:[0,.0322,-.003,.0231,-.004,.0159],cycle:.05},
   pipe:{length:3.46,speed:565,closed:.125,open:.441,dull:1240,turbo:1520,lowcut:180,steepen:1},
   formants:[[73,3.38,1.48],[93.7,1.01,.947],[256,.963,2.23],[621,.994,.7],[2530,1.08,.955],[4910,1.04,1.2]],
   turbo:{level:0},valve:{level:0}
  }
 }
};
