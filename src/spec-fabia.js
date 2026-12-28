import {twingo} from './spec-twingo.js';
import {getz} from './spec-getz.js';

// Fabia I 6Y2, 1.4 MPI 50 kW at 5000 rpm, 120 Nm at 2500 rpm, five-speed manual.
// Estimates between the two rated points, gearing, loaded mass, drag, springs and grip.
export const fabia={
 ...getz,id:'fabia',
 engine:{...getz.engine,displacement:1.397,idle:800,limiter:{...getz.engine.limiter,cut:5800},
  torque:[[600,56],[1000,86],[1500,103],[2000,114],[2500,120],[3000,119],[3500,114],[4000,109],[4500,103],[5000,95.5],[5400,85],[5800,69],[6100,48]],
  inertia:.135,clutch:182,launch:[1500,2600]},
 gearbox:{...getz.gearbox,ratios:[3.455,1.955,1.281,.927,.74],final:4.188,kick:3900,early:2100},
 mass:{kg:1085,length:2.462,a:.985,b:1.477,height:.535,track:1.43,yaw:1470},
 wheel:{radius:.293,inertia:.7},
 brakes:{force:11900,front:.72,hand:4050},
 aero:{...getz.aero,area:.65},
 sound:{...getz.sound,even:.13,dark:2250,rasp:.24,intake:.1,
  konuss:twingo.sound.konuss,
  straight:{...getz.sound.straight,level:.47},
  pulse:{fall:[63,98],rise:[18,12],pump:.31},
  pipe:{...getz.sound.pipe,length:3.26,dull:720,lowcut:72},
  formants:[[98,1.4,1],[176,1.5,1.4],[350,1.8,1.1],[680,2,.75],[1370,2.4,.32]]}
};
