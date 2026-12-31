import {vespa} from './spec-vespa.js';

// The same scooter with a race-tuned 70 cc two-stroke, made up for fun: real race engines of this size give 20 to 30 PS.
// It turns 200 km/h by its power, its gears and the rider lying behind the shield, nothing sets the speed.
export const vespa70={
 ...vespa,id:'vespa70',driver:{ease:.9,spin:.35,slide:2},
 // A two-stroke fires on every turn of the crank, a four-stroke on every second one. So for the sound it counts as two cylinders.
 engine:{...vespa.engine,cylinders:2,displacement:.07,idle:2300,
  limiter:{cut:14200,off:.03,on:.03,hold:.12},
  torque:[[1500,8],[3500,12],[5500,16],[7000,20],[8200,24.5],[9500,27.5],[11000,28],[12500,27],[13500,25],[14200,21.5],[14600,8]],
  friction:[.3,.16],inertia:.0045,governor:5,clutch:62,pullAway:36,launch:[5500,8000]},
 gearbox:{...vespa.gearbox,ratios:[5.2,4.15,3.4,2.85,2.42,2.1],reverse:6,final:2.5,time:.07,bite:.04,early:8200,lug:5200,kick:11200},
 mass:{...vespa.mass,kg:150,a:.70,b:.529,height:.48,yaw:46},
 tyre:{...vespa.tyre,grip:1.12,balance:[.93,1.1]},steering:{...vespa.steering,steady:1.1},
 brakes:{force:5200,front:.78,hand:650},
 // `press` is the most the panel in fizika.js knows: four times its weight at 200 km/h.
 aero:{area:.29,roll:.012,soil:.055,press:4,pressFront:.34},
 // Throttle and handbrake together lift the front wheel, see dynamics.js. `hold` is the share of the balance angle he keeps it at,
 // `pull` how hard he tugs at the bars in g, `firm` and `calm` his feel for the throttle, `flat` the angle at which the shield gives no more
 // downforce to the front, `turn` how hard he can lean into a bend on one wheel, in g.
 wheelie:{hold:.7,pull:.9,firm:26,calm:8,flat:.3,turn:.45,
  // Flat out in the first `gears` it comes up by itself, to the share `alone`, unless the bars are turned more than `straight` radians.
  gears:2,alone:.36,straight:.16,
  // On the brakes: the share of the grip he turns with, and how firmly he holds it in line.
  steady:.6,hands:14},
 // Every pulse is short and sharp, so the overtones up to 3 kHz are as strong as the note of the engine itself: a hard crackle, not a hum.
 // The figures were fitted until all revs from 4500 to 13000 had that balance.
 sound:{...vespa.sound,level:.6,even:.03,idleFuel:.24,dark:12300,body:.056,drive:[1.2,1.9],rasp:1.5,air:900,intake:.10,wind:1.2,
  // The charge of a two-stroke fires badly at low revs, that is the ring-ding-ding.
  uneven:{force:[1,.88],time:[0,.006],cycle:.3},pulse:{fall:[26,41],rise:[3,3.5],pump:.12},
  pipe:{...vespa.sound.pipe,length:1.34,closed:.35,open:.72,dull:16000,turbo:13400,lowcut:1500,steepen:1.68},
  formants:[[420,.8,.2],[1180,2.4,2.5],[2350,2.2,2.6],[3500,2.2,2.5],[5200,1.8,1.5]],
  // Below these revs it only rings, then the expansion chamber comes in and it screams.
  revs:{from:5500,to:8800,gain:[.7,1,2.2,2.4,2.2]}}
};
