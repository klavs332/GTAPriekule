import {tt} from './spec-tt.js';
import {m4} from './spec-m4.js';
import {voices,cammed} from './engine-preview.js';
import {kitBoost,kitSound} from './sound-turbina.js';

// The GC8 in the player's hands changes down at once when he is hard round on the throttle, with a real wheel too. `kick` is explained in
// dynamics.js. The opponents and the police keep the calmer `coupling`.
const flat=on=>({...on,kick:{held:.25,under:.8,time:.12}});
const rally=({snow,gravel,dry})=>({snow:flat(snow),gravel:flat(gravel),dry:flat(dry)});

// Game estimates for the torque curves, mass distribution and grip.
function sports(id,torque,ratios,final,kg,length,track,radius){
 const v8=id==='c5',boxer=id==='gc8',base=v8?m4:tt;
 const {sound,engine,top}=voices.find(v=>v.id===id);
 const straight={...(boxer?{uneven:{...sound.uneven,arrival:[0,.017,.17,.145],runner:[0,.00008,.00056,.0005]},revs:{...sound.revs,gain:[1.3,1.9,1.6,3,2.3,1.2]}}:{}),level:sound.level*.77,rasp:sound.rasp*1.23,dark:sound.dark*1.32,
  pipe:{...sound.pipe,dull:sound.pipe.dull*1.4,open:.47},exhaust:sound.exhaust*1.11,
  // The blow-off valve of the boxer would drown in the open pipe.
  ...(boxer?{valve:{level:sound.valve.level*4}}:{})};
 const a=length*(v8?.49:.41);
 return {...base,id,
  engine:{...base.engine,...engine,torque,limiter:{...base.engine.limiter,cut:top},
   boost:v8?[[800,0],[8000,0]]:[[800,0],[1600,.18],[2500,boxer?.77:.98],[3200,boxer?1.13:.98],[3800,boxer?1.13:.98],[7200,.8]],
   inertia:v8?.23:.16,breathe:v8?1:.54,clutch:v8?740:525},
  gearbox:{...base.gearbox,ratios,final,time:.18},
  mass:{...base.mass,kg,length,a,b:length-a,track,yaw:kg*length*length*.25},
  // The rear of the GC8 may hold only a little more than the front. With more it ran straight on when the driver lifted and turned, worst on clay.
  tyre:{...base.tyre,...(boxer?{grip:1.04,balance:[1,1.05]}:{balance:v8?[.95,1.16]:[.97,1.085]})},wheel:{...base.wheel,radius},aero:{...base.aero,area:v8?.59:boxer?.72:.63},
  sound:{...sound,level:sound.level*(boxer?.365:.45),valve:sound.valve??undefined,straight,konuss:{...tt.sound.konuss,cone:{...tt.sound.konuss.cone,level:boxer?.465:v8?.49:.34}},...(v8?{sadale:{pulse:cammed.sound.pulse,idleFuel:cammed.sound.idleFuel,rasp:.4,uneven:cammed.sound.uneven,dark:4200},turbina:kitSound({turbo:.20,valve:.38,hz:[900,4200],vent:[1700,4300]})}:{})},
  ...(v8?{turbina:kitBoost(top),sadale:{cut:8000,idle:905}}:{coupling:{...tt.coupling,split:.5,...(boxer?{player:rally(tt.coupling)}:{})}})};
}
export const gsx=sports('gsx',[[600,76],[1300,129],[1600,152],[2500,222],[3000,290],[3650,290],[4000,285],[5000,274],[6000,249],[6500,221],[7100,180]], [3.083,1.684,1.115,.833,.666],4.929,1460,2.51,1.51,.313);
export const gc8=sports('gc8',[[600,88],[1300,145],[1500,161],[2400,231],[3200,321],[4000,353],[5100,338],[6000,320],[6500,302.5],[7000,275],[7600,197]], [3.166,1.882,1.296,.972,.738],4.444,1290,2.52,1.472,.307);
export const c5=sports('c5',[[600,205],[1300,348],[1400,370],[2400,446],[3600,515],[4800,542],[5500,506],[6000,481],[6500,438],[7100,357],[8000,292]], [2.62,1.88,1.43,1,.84,.56],3.42,1490,2.66,1.58,.334);
