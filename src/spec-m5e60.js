import {m4} from './spec-m4.js';

// BMW M5 E60 from the factory: the S85, a five-litre V10 without a turbo that sings up to 8250 rpm, 507 PS and
// 520 Nm, the seven-speed SMG III and rear-wheel drive. Weight, size, ratios and drag follow BMW's data sheet;
// the torque curve between its published points, grip, springs and brakes are estimates. SI units.
export const m5e60={
 ...m4,id:'m5e60',
 engine:{
  cylinders:10,layout:'V10',fuel:'petrol',displacement:4.999,idle:750,
  limiter:{cut:8250,off:.030,on:.026,hold:.06},
  // 520 Nm at 6100, 507 PS (373 kW) at 7750 rpm.
  torque:[[600,230],[1000,310],[1300,343],[1500,365],[2000,395],[2500,415],[3000,435],[3500,452],[4000,470],[5000,497],[6100,520],[7000,491],[7750,460],[8250,425],[8500,250],[8700,100]],
  boost:[[800,0],[8250,0]],spool:m4.engine.spool,breathe:1,coast:1.6,
  friction:[30,17],inertia:.17,governor:100,clutch:720,pullAway:420,launch:[2200,3800]
 },
 gearbox:{ratios:[3.985,2.652,1.806,1.392,1.159,1,.833],reverse:3.985,final:3.62,efficiency:.91,
  time:.17,bite:.05,early:2500,lug:1300,kick:5000,open:.12},
 // The published kerb weight, 52.2 % of it over the front axle.
 mass:{kg:1820,length:2.889,a:1.381,b:1.508,height:.51,track:1.573,yaw:3400},
 // 255/40 and 285/35 R19.
 wheel:{radius:.338,inertia:1.5},
 tyre:{...m4.tyre,grip:1.15,balance:[.95,1.12]},
 brakes:{force:26500,front:.63,hand:7200},
 suspension:{roll:.0052,pitch:.0035,hz:1.9,damp:.46,delay:.066,frontRoll:.57},
 // Cd 0.31 on 2.26 square metres.
 aero:{area:.70,roll:.0118,soil:.056},
 // The bigger camshafts of the workshop, which this engine gets in place of a turbo: weaker below 4500 rpm, stronger above
 // 5000, and the limiter goes up with them. `gain` is what the strongest point of `torque` adds over the factory's.
 sadale:{cut:8750,idle:900,gain:.06,torque:[[600,205],[1000,282],[1300,316],[1500,340],[2000,374],[2500,398],[3000,421],[3500,442],[4000,464],[5000,502],[6100,530],[7000,512],[7750,484],[8250,458],[8750,425],[9000,240],[9200,100]]},
 // Fitted to a recording from behind the exhaust of a real M5, order by order from 1200 to 7500 rpm. The V10 shares crank
 // pins between banks 90 degrees apart, so the cylinders fire 90 and 54 degrees of the crank by turns instead of every
 // 72. Every other beat is late and weaker: up to 4000 rpm half the firing rate (order 2.5) is as loud as the note itself
 // (order 5), a hoarse two-part growl. Above that the note takes over, 10 dB clear at 6500, and the engine sings.
 // The exhaust rings round 650 Hz: the note runs into it near the limiter.
 sound:{
  ...m4.sound,
  // Gatis asked for the note of 1000 rpm more. The engine itself and its rev counter stay as they are.
  higher:1000,
  level:1.9,exhaust:.72,even:.05,idleFuel:.17,dark:8950,body:.05,drive:[1.23,1.35],rasp:.6,air:300,intake:.24,release:.24,wind:.5,
  pulse:{fall:[16,8],rise:[5,4],pump:.2},
  uneven:{force:[1,.6,.934,.468,.974,.56,1,.494,.921,.6],time:[0,.15,0,.15,0,.15,0,.15,0,.15],cycle:.04},
  pipe:{length:3.78,speed:575,closed:.389,open:.451,dull:5220,turbo:5220,lowcut:200,steepen:.754},
  formants:[[157,2.22,2.13],[247,3.53,.228],[656,3.88,1.31],[1530,1.25,.918],[3830,1.88,.325]],
  // No turbo and no blow-off valve.
  turbo:{...m4.sound.turbo,level:0,air:0,tone:0,rush:0},valve:undefined,
  // Bigger camshafts: at idle some cylinders burn well and others hardly at all. The chop itself comes from the revs, see dynamics.js.
  sadale:{idleFuel:.05,rasp:.75,uneven:{force:[1.1,.38,.8,.3,1,.34,1.12,.3,.72,.42],cycle:.2}},
  straight:{
   level:1.62,exhaust:1.16,even:.03,idleFuel:.24,dark:10000,body:.08,drive:[1.5,1.5],rasp:.6,release:.45,
   pulse:{fall:[16,8],rise:[5,4.4],pump:.23},
   pipe:{length:3.78,speed:575,closed:.33,open:.48,dull:6000,turbo:6000,lowcut:170,steepen:.9},
   formants:[[150,2,3.1],[247,3,.5],[656,3.4,1.5],[1530,1.25,1.05],[3830,1.6,.5]]
  }
 }
};
