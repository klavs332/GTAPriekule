import {m4} from './spec-m4.js';
import {s4} from './spec-s4.js';

// BMW M5 E60 from the factory: the S85, a five-litre V10 without a turbo that sings up to 8250 rpm, 507 PS and
// 520 Nm, the seven-speed SMG III and rear-wheel drive. Weight, size, ratios and drag follow BMW's data sheet;
// the torque curve between its published points, grip, springs and brakes are estimates. SI units.
export const m5e60={
 ...m4,id:'m5e60',
 engine:{
  cylinders:10,layout:'V10',fuel:'petrol',displacement:4.999,idle:750,
  limiter:{cut:8250,off:.030,on:.026,hold:.06},
  // 520 Nm at 6100, 507 PS (373 kW) at 7750 rpm.
  torque:[[600,230],[1000,310],[1500,365],[2000,395],[2500,415],[3000,435],[3500,452],[4000,470],[5000,497],[6100,520],[7000,491],[7750,460],[8250,425],[8500,250],[8700,100]],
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
 // Provisional until there is a recording to compare with. The V10 shares crank pins between banks 90 degrees apart, so
 // the cylinders fire 90 and 54 degrees of the crank by turns instead of every 72: every other beat comes late,
 // by a quarter of a step at the valve and less by the time the two banks have mixed in the pipe. That puts half the firing rate (order 2.5) under the note (order 5).
 sound:{
  ...m4.sound,
  level:.50,exhaust:.72,even:.05,idleFuel:.17,dark:9400,body:.21,drive:[1.3,1.35],rasp:.46,air:300,intake:.24,release:.24,wind:.5,
  pulse:{fall:[34,17],rise:[5,4],pump:.2},
  uneven:{force:[1,.94,.98,.92,.97,.95,1,.93,.98,.94],time:[0,.17,0,.17,0,.17,0,.17,0,.17],cycle:.04},
  pipe:{length:3.2,speed:575,closed:.22,open:.42,dull:3900,turbo:3900,lowcut:150,steepen:.9},
  formants:[[82,1.8,1.1],[165,1.4,1.05],[330,1.4,1.9],[680,1.5,1.05],[1500,1.3,.8],[3300,1.1,.9]],
  turbo:{...s4.sound.turbo,level:0,air:0,tone:0,rush:0},valve:undefined,
  straight:{
   level:.51,exhaust:1.16,even:.03,idleFuel:.24,dark:10000,body:.25,drive:[1.6,1.5],rasp:.44,release:.45,
   formants:[[78,2.2,1.6],[160,1.4,1.4],[330,1.4,2],[680,1.5,1.05],[1500,1.3,.85],[3300,1.1,1]],
   pulse:{fall:[28,17],rise:[5,4.4],pump:.23},
   pipe:{length:3.2,speed:575,closed:.14,open:.40,dull:3300,turbo:3300,lowcut:140,steepen:1}
  }
 }
};
