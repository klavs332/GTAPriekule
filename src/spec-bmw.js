// BMW E46 330d (M57), remapped. Everything that makes this car drive and sound the
// way it does is here: src/dynamics.js and src/engine-sound.js only read it.
// Units are SI unless the name says otherwise.
export const bmw={
 id:'bmw',
 engine:{
  cylinders:6,displacement:2.926,idle:760,
  // Hard fuel cut: fuel stops at `cut` rpm for `off` seconds and is back for at
  // least `on`. Flat out the driver holds it for `hold` seconds before changing up.
  limiter:{cut:4800,off:.045,on:.035,hold:.15},
  // Crankshaft torque in Nm at full boost. 204 PS (150 kW) at 4000 rpm.
  torque:[[700,150],[1000,215],[1300,290],[1600,385],[1900,436],[2200,446],[2800,444],[3200,428],[3600,396],[4000,358],[4300,326],[4800,262],[5000,190],[5300,80]],
  // Boost in bar the turbo can reach at each engine speed, the time in seconds it
  // needs to get there, and the share of torque available with no boost at all.
  boost:[[700,.05],[1200,.4],[1600,.95],[1900,1.2],[3500,1.2],[4300,1.0],[5000,.85]],
  spool:[[800,1.1],[1400,.62],[1900,.33],[3000,.17],[4500,.13]],breathe:.56,
  coast:1.6, // seconds the spinning turbo holds pressure through a gearchange
  friction:[24,17],inertia:.22,governor:90,
  // The clutch bites between these engine speeds when pulling away. Its torque
  // limit, and how much of it the driver uses while it still slips in first.
  clutch:560,pullAway:285,launch:[1400,2100],
 },
 gearbox:{
  // The facelift 330d has a six-speed gearbox; sixth is an overdrive.
  ratios:[5.09,2.80,1.76,1.25,1.00,.83],reverse:4.7,final:2.42,efficiency:.92,
  time:.20,bite:.08, // seconds with the clutch open, and to close it
  early:1850,lug:1050,kick:3200, // rpm: relaxed upshift, downshift, kick-down
  open:.16 // how much an unladen inner wheel costs, 1 = a plain open differential
 },
 drive:'rear',
 mass:{kg:1550,length:2.725,a:1.36,b:1.365,height:.52,track:1.48,yaw:2750},
 wheel:{radius:.316,inertia:1.25},
 // Peak grip, slip angle at the peak (rad) front and rear, balance of the axles, slip ratio at the peak,
 // grip kept when sliding, loss from uneven load, rolling metres to build the angle.
 tyre:{grip:1.04,balance:[.97,1.07],front:.138,rear:.125,along:.055,slide:.85,loss:.11,relax:.36},
 steering:{quick:9,past:1.3,castor:.90,castorHeld:.58,torqueSteer:0,steady:.6},
 // The keyboard driver: how much throttle he gives away once the driven wheels
 // spin this many m/s too fast, in a straight line and in a slide. `burn` is for asphalt with the wheel turned
 // and the foot down: `rev` m/s of wheelspin, at least `floor` of it at any angle. From `angle` radians, slower
 // than `ring` m/s and faster, he unwinds the steering over `save` more, looking `feel` seconds ahead.
 driver:{ease:.8,spin:.2,slide:4.4,burn:{rev:12.7,floor:.7,angle:[.95,.32],ring:10.2,save:.6,feel:.45}},
 brakes:{force:20500,front:.64,hand:6400},
 // Body roll and pitch in rad per m/s2, share of roll taken by the front axle.
 suspension:{roll:.0068,pitch:.0042,hz:1.75,damp:.42,delay:.075,frontRoll:.58},
 // Drag area Cd*A in m2, rolling resistance, extra drag on soft ground.
 aero:{area:.625,roll:.0115,soil:.055},
 // The voice, see src/engine-core.js. Levels are relative, times in ms, angles in
 // crank degrees, resonances [Hz, Q, level]. Pairs are [no load, full load].
 sound:{
  // `exhaust` is what the silencers let out, 1 = nothing in the way.
  level:.5,exhaust:.62,even:.35,idleFuel:.22,dark:2900,body:1,drive:[1.0,1.9],rasp:.65,air:430,intake:.17,release:.18,
  // Pressure pulse of one cylinder and how unequal the cylinders are.
  pulse:{fall:[52,84],rise:[17,10],pump:.3},
  uneven:{force:[1,.9,.96,.86,.95,.89],time:[0,.006,-.004,.007,-.006,.004],cycle:.07},
  // Turbo-back pipe in m, speed of sound in the hot gas, reflections, steepening in ms.
  pipe:{length:4.3,speed:530,closed:.45,open:.6,dull:650,turbo:1300,lowcut:130,steepen:.5},
  formants:[[115,1.5,.3],[270,1.6,1.3],[560,1.8,2.1],[1050,2.2,1.1],[1800,3,.45]],
  clatter:{level:2.1,tail:.35,light:.7,mask:.6,mech:.5,pilot:.6,gap:11,ring:2.4,edge:.2,idle:.8,
   modes:[[460,7,.7],[790,10,.9],[1180,12,1],[1650,13,.7],[2300,14,.45],[3200,14,.25]]},
  turbo:{full:1.2,hz:[800,2700],level:.085,air:.5,tone:.15,width:.07},
  // Recordings instead of the synthesis: see src/engine-layers.js.
  samples:null,
  // The straight pipe: the six keeps its even hum, an octave of bass and a hard edge on top.
  straight:{
   level:.40,exhaust:1,even:.2,idleFuel:.21,dark:6500,body:.9,drive:[1.0,2.0],rasp:.85,release:.28,
   pulse:{fall:[44,70],rise:[9,5],pump:.32},
   uneven:{force:[1,.86,.94,.80,.92,.85],cycle:.09},
   pipe:{closed:.52,open:.75,dull:1700,turbo:2900,lowcut:70,steepen:.95},
   formants:[[80,1.3,1],[150,1.5,1.1],[270,1.6,1.3],[560,1.9,2.3],[1050,2.0,1.6],[1900,2.4,.9]],
   clatter:{level:2.6},
   turbo:{level:.13}
  }
 }
};
