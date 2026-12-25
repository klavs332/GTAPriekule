// What the steering wheel does in the hands: the torque of the front tyres, the road and knocks.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// How the ground shakes the wheel: how hard, and its three waves in radians per metre. Asphalt hums, gravel chatters finely
// and grass heaves the car over its lumps. The picture sends the force 60 times a second, so no wave is faster than QUICK.
const ROAD=[[.010,2.9,7.3,1.1],[.045,6.1,9.7,3.3],[.08,.9,2.3,4.1],[.014,2.9,7.3,1.1]],QUICK=125;
export function feel(){
 const phase=[0,1,2];
 let was=null,rate=0,knock=0,side=1,pulse=0,ease=0,swing=0,way=0,since=9;
 return {
  /** After a pause the force comes back slowly. */
  rest(){was=null;rate=knock=ease=swing=way=0;since=9},
  /** Force -1 to 1, positive to the right. `wheel` is where the wheel is, `hit` a bump of this frame, `type` the ground. */
  step(dt,car,wheel,type=0,hit=0){
   if(!(dt>0))dt=1/60;
   if(was===null)was=wheel;
   rate+=((wheel-was)/dt-rate)*(1-Math.exp(-dt/.02));was=wheel;
   ease=Math.min(1,ease+dt/.8);
   // Should the wheel ever start to swing by itself, the force gives way until it is quiet. By itself it turns
   // round every quarter of a second. Hands catching a drift are slower and must keep their force.
   swing=Math.max(0,swing-dt);since+=dt;
   if(Math.abs(rate)>.9&&Math.sign(rate)!==way){if(way&&since<.36&&Math.abs(car.slip||0)<.17)swing=Math.min(3,swing+1);way=Math.sign(rate);since=0}
   const v=Math.abs(car.speed),p=car.phys;let f;
   if(p?.peak&&car.speed>.5&&car.engine){
    // Tyres turn the wheel to where the car goes. Past their grip the wheel goes light, which is the warning.
    // The push arrives some 40 ms late, so it is worked out for where the wheel will be by then.
    const y=(p.af-clamp(rate,-3,3)*.61*.12)/(p.peak*1.4);
    f=2*y/(1+y*y)*clamp(v/11,0,1);
    // Fast, the car itself swings after the wheel. A pull to the middle keeps it from building up.
    f-=clamp(wheel*4+car.turn*.3,-.6,.6)*clamp((v-20)/20,0,1);
   }else f=-clamp(wheel*3,-1,1)*.45*clamp(v/9,0,1);
   // Damping: a heavy wheel when parking, a little of it always.
   f-=clamp(rate*(.2+.16*clamp(1-v/3,0,1)),-.5,.5);
   const road=ROAD[Math.floor(type)]||ROAD[0];let shake=0;
   for(let i=0;i<3;i++){phase[i]=(phase[i]+Math.min(QUICK,road[i+1]*v)*dt)%(2*Math.PI);shake+=Math.sin(phase[i])}
   // Tyres that plough through loose ground sideways grind on top of that.
   const plough=type===1||type===2?1+.35*clamp(Math.abs(car.slip||0)*3,0,1):1;
   f+=road[0]*plough*clamp(v/9,0,1)*shake*.6;
   // ABS at work is a quick light tremble in the rim.
   if(car.abs){pulse+=dt;f+=.05*Math.sin(pulse*88)}
   if(hit>1.4){side=-side;knock=clamp(hit/14,.12,.55)*side}
   f+=knock;knock*=Math.exp(-dt/.07);
   // Few frames a second make the push late as well.
   return clamp(f,-1,1)*ease*clamp(2-dt/.025,.3,1)*(1-.5*clamp(swing-1.2,0,1));
  }
 };
}
