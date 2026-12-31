// The 1.9 TDI, Stage 1, that sat in the Golf 4 until it got the VR6 of the R32, see spec-r32.js. The Bora, both Golf 3 and others
// are still made from it, and the Golf 4 has its body, steering and 4Motion from here. Everything that makes the car drive and sound the
// way it does is here: src/dynamics.js and src/engine-sound.js only read it.
// Units are SI unless the name says otherwise.
export const golf={
 id:'golf',
 engine:{
  cylinders:4,displacement:1.896,idle:850,
  // Hard fuel cut: fuel stops at `cut` rpm for `off` seconds and is back for at
  // least `on`. Flat out the driver holds it for `hold` seconds before changing up.
  limiter:{cut:4720,off:.045,on:.035,hold:.15},
  // Crankshaft torque in Nm at full boost. 150 PS (110 kW) at 4000 rpm.
  torque:[[700,95],[1000,140],[1300,190],[1600,270],[1900,338],[2200,346],[2900,344],[3300,318],[3600,292],[4000,264],[4200,251],[4500,231],[4720,208],[5000,110],[5300,40]],
  // Boost in bar the turbo can reach at each engine speed, the time in seconds it
  // needs to get there, and the share of torque available with no boost at all.
  boost:[[800,.05],[1300,.25],[1700,.75],[2000,1.2],[3500,1.25],[4300,1.0],[5000,.8]],
  spool:[[900,1.5],[1500,.75],[2000,.32],[3000,.15],[4500,.13]],breathe:.46,
  coast:1.6, // seconds the spinning turbo holds pressure through a gearchange
  friction:[16,13],inertia:.14,governor:70,
  // The clutch bites between these engine speeds when pulling away. Its torque
  // limit, and how much of it the driver uses while it still slips in first.
  clutch:430,pullAway:182,launch:[1550,2300],
 },
 gearbox:{
  ratios:[3.50,1.94,1.30,.94,.755],reverse:3.6,final:3.39,efficiency:.94,
  time:.20,bite:.08, // seconds with the clutch open, and to close it
  early:1950,lug:1150,kick:3300, // rpm: relaxed upshift, downshift, kick-down
  open:.42 // how much an unladen inner wheel costs, 1 = a plain open differential
 },
 drive:'front',
 mass:{kg:1300,length:2.511,a:1.02,b:1.491,height:.54,track:1.51,yaw:1900},
 wheel:{radius:.316,inertia:1.0},
 // Peak grip, slip angle at the peak (rad) front and rear, balance of the axles, slip ratio at the peak,
 // grip kept when sliding, loss from uneven load, rolling metres to build the angle.
 tyre:{grip:1.05,balance:[.97,1.0],front:.150,rear:.128,along:.055,slide:.82,loss:.13,relax:.32},
 steering:{quick:9.5,past:1.35,castor:.62,castorHeld:.35,torqueSteer:.022,steady:.25},
 // 4Motion, bought in the career (src/tuning.js). The front wheels still do the work; a clutch passes
 // `gain` Nm to the rear axle for every rad/s the front one runs ahead, `most` at the very most, and
 // needs `time` seconds to close. It opens by `calm` of the rear tyres' peak slip angle. The rest is what the second axle weighs and costs.
 haldex:{gain:900,most:2400,time:.12,calm:.8,kg:110,back:.075,yaw:130,efficiency:.92,torqueSteer:.4,
  // `locked` is the workshop's box that keeps it closed: then it drives like a centre differential, see spec-s4.js.
  locked:{split:.5,bias:.35,preload:20,gain:300},
  // On snow it opens only at `calm` peak angles, `deep` while the player holds a slide: he steers into it on the
  // throttle for `rise` seconds, and it fades in `keep` seconds after he lets go. In a slide the rear axle runs
  // `lead` faster than the front, up to `far` radians. The driver's hands: `castor` with the steering let go,
  // `save` more of it as the angle grows, `feel` seconds of looking ahead. About 23 degrees come out of this.
  // The rest is how much wheelspin the driver allows, as in `driver` below. Gravel uses it after the handbrake.
  // `rev` is the extra wheelspin in a slide he holds: the engine shall run up to the cut, not labour.
  snow:{calm:2,deep:3,lead:.2,far:.5,castor:.3,keep:3,rise:.25,save:1,feel:.45,ease:.8,spin:1.2,slide:10,rev:8},
  // On gravel and dry asphalt the throttle brings the tail out as well, the more the stronger the car: from
  // none at the first figure of `power` to all of it at the second, engine watts per kilo of car. With a
  // strong engine about 20 degrees on gravel and 10 on asphalt; until the slide it opens at its own `calm`.
  gravel:{power:[40,110],deep:3,lead:.2,far:.38,castor:.4,keep:1.5,rise:.3,save:1,feel:.35,ease:.8,spin:.4,slide:1.8,rev:3},
  dry:{power:[75,120],deep:2.5,lead:.15,far:.24,castor:.5,keep:.6,rise:.5,save:1,feel:.25,ease:.8,spin:.2,slide:1.6,rev:3}},
 // The keyboard driver: how much throttle he gives away once the driven wheels
 // spin this many m/s too fast, in a straight line and in a slide. `fling` is for the front wheels
 // after the handbrake has thrown the car round: then he wants them to spin. `swing` is his hand on the lever:
 // the tail may go `first` radians out and `more` for every second he holds it, past `over` all the way round. He
 // looks `feel` seconds ahead, lets go over `soft` radians and moves the lever in `time` seconds. `save`: more countersteer as the angle grows.
 driver:{ease:.8,spin:.2,slide:1.6,fling:9,
  swing:{first:.2,more:.8,feel:.5,soft:.3,over:1.4,time:.06,save:.5}},
 brakes:{force:15500,front:.70,hand:5200},
 // Body roll and pitch in rad per m/s2, share of roll taken by the front axle.
 suspension:{roll:.0092,pitch:.0052,hz:1.65,damp:.36,delay:.085,frontRoll:.52},
 // Drag area Cd*A in m2, rolling resistance, extra drag on soft ground.
 aero:{area:.655,roll:.0115,soil:.055},
 // The voice, see src/engine-core.js. Levels are relative, times in ms, angles in
 // crank degrees, resonances [Hz, Q, level]. Pairs are [no load, full load].
 sound:{
  // `exhaust` is what the silencers let out, 1 = nothing in the way.
  // `rest` is the share of the level left at idle, off the pedal.
  level:.52,rest:.45,exhaust:.62,even:.35,idleFuel:.24,dark:4200,body:.8,drive:[1.1,2.3],rasp:.7,air:620,intake:.16,release:.22,
  // Pressure pulse of one cylinder and how unequal the cylinders are.
  pulse:{fall:[42,66],rise:[12,7],pump:.34},
  uneven:{force:[1,.86,.95,.80],time:[0,.012,-.004,.008],cycle:.10},
  // Turbo-back pipe in m, speed of sound in the hot gas, reflections, steepening in ms.
  pipe:{length:3.7,speed:520,closed:.42,open:.55,dull:900,turbo:1900,lowcut:190,steepen:.6},
  formants:[[190,1.6,.4],[430,2,.9],[980,2.2,1.3],[1750,2.6,1],[2700,3,.6]],
  clatter:{level:2.9,tail:.3,light:.8,mask:.5,mech:.9,pilot:.35,gap:7,ring:1.9,edge:.12,idle:1.2,
   modes:[[620,7,.5],[1080,11,1],[1460,13,1],[1880,15,.85],[2650,16,.5],[3500,16,.33],[4900,14,.2]]},
  turbo:{full:1.25,hz:[900,3300],level:.075,air:.5,tone:.13,width:.07},
  // Recordings instead of the synthesis: see src/engine-layers.js.
  samples:null,
  // What changes with the straight pipe: no catalyst, no silencers. The pulses reach
  // the open end with their edges on, the pipe rings longer and the turbine is heard.
  straight:{
   level:.42,exhaust:1,even:.22,idleFuel:.28,dark:9500,body:.75,drive:[.95,2.0],rasp:1.1,release:.34,
   pulse:{fall:[34,56],rise:[7,4],pump:.34},
   uneven:{force:[1,.80,.93,.72],cycle:.13},
   pipe:{closed:.50,open:.74,dull:2600,turbo:4200,lowcut:110,steepen:1.05},
   formants:[[95,1.3,.9],[170,1.5,.9],[290,1.8,1.2],[600,2.2,1.7],[1150,2.0,2.4],[2200,2.0,2.2]],
   clatter:{level:3.6,mech:1.1},
   turbo:{level:.13}
  }
 }
};
