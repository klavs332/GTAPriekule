import {bmw} from './spec-bmw.js';
import {golf} from './spec-golf.js';

// Audi S4 Avant B5: 2.7 V6 with two turbos, 265 PS, six-speed manual and quattro from the
// factory. Read by src/dynamics.js and src/engine-sound.js like the other specs, SI units.
// Weight, size, ratios and drag follow the published data; grip, springs and brakes are estimates.
export const s4={
 id:'s4',
 engine:{
  cylinders:6,layout:'V6',fuel:'petrol',displacement:2.671,idle:800,
  limiter:{cut:6800,off:.038,on:.032,hold:.08},
  // 400 Nm from 1850 to 3600, 265 PS (195 kW) at 5800 rpm.
  torque:[[600,140],[1000,215],[1300,290],[1500,340],[1850,400],[3600,400],[4200,385],[5000,355],[5800,321],[6200,290],[6600,250],[7000,120]],
  // Two small turbos: little lag, and a low-compression engine that still pulls without them.
  boost:[[1000,.1],[1500,.5],[1850,.75],[3600,.75],[5800,.6],[6800,.5]],
  spool:[[1000,.7],[1500,.4],[1900,.24],[3000,.13],[5000,.10]],breathe:.56,coast:1.4,
  friction:[24,14],inertia:.2,governor:100,clutch:560,pullAway:420,launch:[2200,3400]
 },
 // The first five are derived from the published speed at 1000 rpm in each gear.
 gearbox:{ratios:[3.50,1.89,1.237,.970,.81,.686],reverse:3.4,final:4.111,efficiency:.915,
  time:.17,bite:.06,early:2300,lug:1250,kick:4600,open:.25},
 // `coupling` is what makes four wheels pull, see dynamics.js. The Golf gets its 4Motion in the
 // workshop; here a Torsen centre differential sits in the gearbox and never lets go of either axle: `split` of the
 // torque goes to the front, the rest to the rear, always. When one axle turns faster than the other, friction passes
 // `gain` Nm for every rad/s to the slower one, up to `bias` of the torque that runs through it and `preload` Nm.
 drive:'front',
 // It is keener than the Golf to throw the tail out. `eager`: on the throttle the rear axle takes over as soon
 // as the player steers, not only once the car slides (radians of the other way it puts up with).
 // He looks farther ahead than in the Golf, `feel`: the rear is always driven, and it would swing over to the other side.
 // `burn` is the doughnut of a tuned one, like that of the BMW, with `care` in place of that `feel`; its other figures are explained in dynamics.js.
 coupling:{...golf.haldex,split:.4,bias:.25,preload:10,gain:100,time:.04,calm:1.5,
  snow:{...golf.haldex.snow,eager:.06,rise:.25},
  gravel:{...golf.haldex.gravel,eager:.08,rise:.25,calm:2.2,deep:4.5,lead:.4,far:.6,castor:.22,feel:.45,slide:4,rev:6},
  dry:{...golf.haldex.dry,eager:.08,rise:.3,deep:3.5,lead:.3,far:.42,castor:.4,feel:.4,slide:2.5,rev:4,
   burn:{power:130,enter:7,leave:11,rise:.3,front:400,rev:8,floor:.7,angle:[.95,.8],ring:8,save:.45,feel:.4,care:.25}}},
 mass:{kg:1645,length:2.607,a:1.095,b:1.512,height:.52,track:1.494,yaw:2950},
 wheel:{radius:.317,inertia:1.3},
 tyre:{grip:1.06,balance:[.97,1.02],front:.142,rear:.126,along:.055,slide:.85,loss:.115,relax:.35},
 steering:{quick:9,past:1.3,castor:.72,castorHeld:.42,torqueSteer:.003,steady:.46},
 driver:{ease:.8,spin:.2,slide:3.2},
 brakes:{force:21800,front:.66,hand:6500},
 suspension:{roll:.0068,pitch:.0042,hz:1.75,damp:.42,delay:.076,frontRoll:.55},
 // Cd 0.32 on 2.04 square metres.
 aero:{area:.653,roll:.0118,soil:.053},
 // A petrol V6 behind two turbos: no clatter. The banks breathe through pipes of their own, so
 // every other pulse is weaker: that beat at half the firing rate is what tells it from a four.
 sound:{
  level:.57,exhaust:.66,even:.26,idleFuel:.17,dark:2900,body:1,drive:[1.05,2.1],rasp:.24,air:380,intake:.09,release:.24,wind:.5,
  pulse:{fall:[58,92],rise:[20,12],pump:.31},
  uneven:{force:[1,.74,.95,.70,.97,.76],time:[0,.022,-.003,.025,-.005,.020],cycle:.06},
  pipe:{length:4.4,speed:555,closed:.43,open:.57,dull:560,turbo:1200,lowcut:50,steepen:.38},
  formants:[[74,1.3,1.0],[125,1.5,1.5],[215,1.5,1.4],[430,1.9,1.35],[860,2.1,.65]],
  clatter:{...bmw.sound.clatter,level:0,mech:0},
  // Heard from 3000 rpm on, mostly as rushing air. `inertia` is how slowly (ms) the pitch follows
  // the boost, `revs` up to what engine speed (thousands) it keeps rising.
  turbo:{full:.75,hz:[900,4300],level:.24,air:.30,tone:.055,width:.16,wake:[2200,3000],rush:.5,inertia:230,revs:6.6},
  // The blow-off valve: from what share of full boost, seconds of shut throttle, how it dies away,
  // when the last beat falls, beats a second at the start and the end, and its two resonances in Hz.
  valve:{level:.42,from:.35,wait:.04,fall:.62,hold:.85,close:.05,beats:[14,8.5],hz:[2300,5200]},
  samples:null,
  // The open air filter: how loud the engine breathes in, the notes of the pipe to it [Hz, Q, level], the
  // hiss of the air [Hz, level], and how many times louder what else sits on the inlet side gets.
  konuss:{cone:{level:.34,light:.07,top:6300,rise:.9,gulp:[62,20],modes:[[190,1.6,1],[380,2.2,1],[760,2.6,.6],[1500,3,.25]],hiss:[2600,.7]},louder:{turbo:1.35,valve:1.35,release:1.6}},
  // The straight pipe: harder edged and an octave fuller below, the whistle comes through.
  straight:{
   level:.455,exhaust:1,even:.12,idleFuel:.19,dark:4600,drive:[1.05,2.2],rasp:.30,release:.4,
   pulse:{fall:[50,80],rise:[12,7],pump:.33},
   uneven:{force:[1,.69,.94,.65,.96,.72],cycle:.08},
   pipe:{closed:.5,open:.73,dull:1400,turbo:2500,lowcut:40,steepen:.85},
   formants:[[70,1.2,2.4],[125,1.4,2.75],[215,1.5,1.6],[400,1.7,1.5],[820,1.9,1.2],[1500,2.2,.55]],
   turbo:{level:.42},valve:{level:.76}
  }
 }
};
